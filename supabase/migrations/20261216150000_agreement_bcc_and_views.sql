-- Hidden copy recipients and link-open tracking for digital agreements.
alter table public.digital_agreements
  add column if not exists bcc_emails text[] not null default '{}',
  add column if not exists view_count integer not null default 0,
  add column if not exists first_viewed_at timestamptz,
  add column if not exists last_viewed_at timestamptz,
  add column if not exists last_viewed_user_agent text;

comment on column public.digital_agreements.bcc_emails is
  'Addresses that receive a hidden copy of the invitation and the signed confirmation.';
comment on column public.digital_agreements.view_count is
  'Times the secure agreement link was opened by a person (known link scanners excluded).';
