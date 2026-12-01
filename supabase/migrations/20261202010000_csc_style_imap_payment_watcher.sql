-- Migration: CSC Circle 24/7 iCloud IMAP + Axis Bank DKIM Payment Watcher Architecture for LIT
-- Security-hardened: all lease & worker RPCs restricted exclusively to service_role.

begin;

-- 1. Payment worker cursor & distributed lease state (singleton 'primary')
create table if not exists public.payment_worker_state (
  id text primary key default 'primary' check (id = 'primary'),
  lease_holder text,
  lease_expires_at timestamptz,
  last_sync_started_at timestamptz,
  last_sync_completed_at timestamptz,
  last_sync_message_count integer not null default 0,
  last_sync_matched_count integer not null default 0,
  last_sync_status text not null default 'idle' check (last_sync_status in ('idle', 'running', 'success', 'error')),
  last_error text,
  last_uid bigint not null default 0,
  mailbox_name text not null default 'INBOX',
  uid_validity bigint not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.payment_worker_state (id) values ('primary')
on conflict (id) do nothing;

-- 2. Immutable Bank Alert Evidence table (from iCloud IMAP alerts@axis.bank.in)
create table if not exists public.payment_evidence (
  id uuid primary key default gen_random_uuid(),
  bank text not null default 'AXIS_BANK' check (bank in ('AXIS_BANK', 'OTHER')),
  direction text not null default 'CREDIT' check (direction in ('CREDIT', 'DEBIT')),
  currency text not null default 'INR' check (currency = 'INR'),
  amount_paise bigint not null check (amount_paise > 0),
  receiving_account_suffix text not null check (length(receiving_account_suffix) <= 10),
  utr text not null unique check (length(trim(utr)) >= 6),
  transaction_time timestamptz not null,
  transaction_info_raw text not null,
  payer_name text,
  sender_email text not null,
  message_id text not null unique,
  subject text not null,
  auth_status text not null default 'needs_review' check (auth_status in ('authenticated', 'needs_review', 'untrusted', 'forged')),
  auth_details jsonb not null default '{}'::jsonb,
  reconciliation_state text not null default 'unmatched' check (reconciliation_state in ('unmatched', 'matched', 'ambiguous', 'underpaid', 'ignored')),
  matched_target_type text check (matched_target_type in ('payment_request', 'maintenance_order', 'engagement_stage')),
  matched_target_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_evidence_utr on public.payment_evidence(utr);
create index if not exists idx_payment_evidence_amount on public.payment_evidence(amount_paise, receiving_account_suffix);
create index if not exists idx_payment_evidence_state on public.payment_evidence(reconciliation_state, auth_status);

-- 3. Idempotent IMAP UID message log
create table if not exists public.payment_worker_messages (
  id uuid primary key default gen_random_uuid(),
  mailbox_name text not null,
  uid_validity bigint not null,
  imap_uid bigint not null,
  message_id text,
  status text not null default 'parsing' check (status in ('parsing', 'processed', 'skipped', 'duplicate', 'failed')),
  evidence_id uuid references public.payment_evidence(id) on delete set null,
  last_error text,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payment_worker_messages_uid_unique unique (mailbox_name, uid_validity, imap_uid)
);

-- 4. Cryptographic attribution & settlement audit log
create table if not exists public.payment_attributions (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('payment_request', 'maintenance_order', 'engagement_stage')),
  target_id uuid not null,
  evidence_id uuid not null references public.payment_evidence(id) on delete restrict,
  attribution_method text not null check (attribution_method in ('bank_order_reference', 'utr_exact_match', 'admin_bank_record_review')),
  verification_source text not null,
  policy_version text not null,
  supporting_evidence jsonb not null default '{}'::jsonb,
  eligible_for_settlement boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payment_attributions_target_unique unique (target_type, target_id)
);

-- 5. Add server-anchored 5-minute countdown column to payment requests & maintenance orders
alter table if exists public.engagement_payment_requests
  add column if not exists verification_started_at timestamptz;

alter table if exists public.maintenance_orders
  add column if not exists verification_started_at timestamptz;

-- 6. RLS enabled cleanly (service_role bypasses; admin read access only)
alter table public.payment_worker_state enable row level security;
alter table public.payment_evidence enable row level security;
alter table public.payment_worker_messages enable row level security;
alter table public.payment_attributions enable row level security;

drop policy if exists payment_evidence_admin_read on public.payment_evidence;
create policy payment_evidence_admin_read on public.payment_evidence
  for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role in ('admin', 'super_admin')
    )
  );

drop policy if exists payment_attributions_admin_read on public.payment_attributions;
create policy payment_attributions_admin_read on public.payment_attributions
  for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role in ('admin', 'super_admin')
    )
  );

-- 7. Lease Acquisition & Release RPCs (service_role ONLY)
create or replace function public.lit_acquire_payment_worker_lease(
  p_lease_holder text,
  p_duration_seconds integer default 60
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_expires timestamptz := now() + make_interval(secs => greatest(15, least(p_duration_seconds, 300)));
  v_updated integer := 0;
begin
  update public.payment_worker_state
  set
    lease_holder = p_lease_holder,
    lease_expires_at = v_expires,
    last_sync_started_at = v_now,
    last_sync_status = 'running',
    updated_at = v_now
  where id = 'primary'
    and (lease_holder is null or lease_expires_at is null or lease_expires_at < v_now);

  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;

create or replace function public.lit_release_payment_worker_lease(
  p_lease_holder text,
  p_status text,
  p_message_count integer default 0,
  p_matched_count integer default 0,
  p_last_uid bigint default null,
  p_error text default null,
  p_uid_validity bigint default null,
  p_mailbox_name text default 'INBOX'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
begin
  update public.payment_worker_state
  set
    lease_holder = null,
    lease_expires_at = null,
    last_sync_completed_at = v_now,
    last_sync_status = case when p_status in ('success', 'error', 'idle') then p_status else 'idle' end,
    last_sync_message_count = greatest(0, coalesce(p_message_count, 0)),
    last_sync_matched_count = greatest(0, coalesce(p_matched_count, 0)),
    last_uid = case when p_last_uid is not null and p_last_uid >= 0 then p_last_uid else last_uid end,
    uid_validity = case when p_uid_validity is not null and p_uid_validity > 0 then p_uid_validity else uid_validity end,
    mailbox_name = coalesce(nullif(trim(p_mailbox_name), ''), mailbox_name),
    last_error = p_error,
    updated_at = v_now
  where id = 'primary'
    and (lease_holder = p_lease_holder or lease_holder is null);
end;
$$;

revoke all on function public.lit_acquire_payment_worker_lease(text, integer) from public, anon, authenticated;
grant execute on function public.lit_acquire_payment_worker_lease(text, integer) to service_role;

revoke all on function public.lit_release_payment_worker_lease(text, text, integer, integer, bigint, text, bigint, text) from public, anon, authenticated;
grant execute on function public.lit_release_payment_worker_lease(text, text, integer, integer, bigint, text, bigint, text) to service_role;

commit;
