-- Admin › Leads Sheet: businesses with a fault on their website, what to do
-- next, and every email that was sent to them.
--
-- The rows are loaded from a private folder. No lead ever stands in this
-- repository. Only the Super Admin reads or changes them; the browser talks to
-- these tables directly, so the sheet needs no server time.

create table if not exists public.outreach_leads (
  id text primary key check (char_length(id) between 3 and 160),
  no integer not null,
  page integer,
  priority text not null default 'Write next' check (priority in ('Top twenty', 'Write first', 'Write next', 'Own lead')),
  region text not null,
  country text not null check (country ~ '^[A-Z]{2}$'),
  name text not null check (char_length(name) between 1 and 200),
  trade text,
  town text,
  website text,
  url text,
  phone text,
  phone_source text,
  whatsapp text,
  email text check (email is null or email = lower(email)),
  email_source text,
  route text,
  contact text,
  language text,
  best_time text,
  story text,
  fault text,
  fault_key text,
  seen text,
  see_it text,
  effect text,
  say_en text,
  say_tanglish text,
  subject text,
  message jsonb not null default '[]'::jsonb check (jsonb_typeof(message) = 'array'),
  topic text,
  follow_subject text,
  follow_up jsonb not null default '[]'::jsonb check (jsonb_typeof(follow_up) = 'array'),
  tanglish_subject text,
  tanglish jsonb not null default '[]'::jsonb check (jsonb_typeof(tanglish) = 'array'),
  price_now text,
  work_now text,
  duration text,
  price_all text,
  work_all text,
  shot text,
  checked_on date,
  -- filled in while working
  looked_on date,
  still_there boolean,
  first_on date,
  way text,
  second_on date,
  third_on date,
  answer text check (answer in ('Send it', 'Later', 'Other answer', 'No', 'Came back')),
  answer_on date,
  quote_on date,
  quote_paise bigint check (quote_paise >= 0),
  paid_on date,
  paid_paise bigint check (paid_paise >= 0),
  again_on date,
  notes text check (char_length(notes) <= 4000),
  replied_at timestamptz,
  -- written by the automatic check
  recheck_on date,
  recheck text check (recheck in ('Still there', 'Repaired', 'Not clear', 'Does not open')),
  recheck_note text,
  -- what the automatic check looks for (link, text, page); read only by the server
  probe jsonb,
  archived boolean not null default false,
  -- columns that were changed by hand: a new load of the list leaves them alone
  edited text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index if not exists outreach_leads_email_idx on public.outreach_leads (email) where email is not null;
create index if not exists outreach_leads_no_idx on public.outreach_leads (no);

create table if not exists public.outreach_lead_messages (
  id uuid primary key default gen_random_uuid(),
  lead_id text not null references public.outreach_leads (id) on delete cascade,
  step smallint not null check (step between 1 and 4),
  template text not null,
  to_email text not null,
  subject text not null,
  body_text text not null,
  status text not null default 'sent' check (status in ('sending', 'sent', 'failed')),
  error text,
  outbox_id uuid,
  sent_by uuid,
  created_at timestamptz not null default now()
);
-- Each message (first, second, third, picture with price) leaves at most once, even after a double click.
create unique index if not exists outreach_lead_messages_once on public.outreach_lead_messages (lead_id, step) where status <> 'failed';
create index if not exists outreach_lead_messages_created_idx on public.outreach_lead_messages (created_at desc);

create or replace function public.outreach_leads_touch()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  return new;
end $$;
drop trigger if exists outreach_leads_touch on public.outreach_leads;
create trigger outreach_leads_touch before update on public.outreach_leads
  for each row execute function public.outreach_leads_touch();

alter table public.outreach_leads enable row level security;
alter table public.outreach_lead_messages enable row level security;
revoke all on public.outreach_leads, public.outreach_lead_messages from public, anon, authenticated;
grant select, insert, update on public.outreach_leads to authenticated;
grant select on public.outreach_lead_messages to authenticated;
grant all on public.outreach_leads, public.outreach_lead_messages to service_role;

drop policy if exists outreach_leads_read on public.outreach_leads;
create policy outreach_leads_read on public.outreach_leads for select to authenticated using ((select public.is_super_admin()));
drop policy if exists outreach_leads_add on public.outreach_leads;
create policy outreach_leads_add on public.outreach_leads for insert to authenticated with check ((select public.is_super_admin()));
drop policy if exists outreach_leads_change on public.outreach_leads;
create policy outreach_leads_change on public.outreach_leads for update to authenticated using ((select public.is_super_admin())) with check ((select public.is_super_admin()));
drop policy if exists outreach_lead_messages_read on public.outreach_lead_messages;
create policy outreach_lead_messages_read on public.outreach_lead_messages for select to authenticated using ((select public.is_super_admin()));

-- The automatic check hands in all its results at once.
create or replace function public.record_leads_recheck(results jsonb)
returns integer language sql security invoker set search_path = '' as $$
  with r as (select x.id, x.state, x.note from jsonb_to_recordset(results) as x(id text, state text, note text)),
  u as (
    update public.outreach_leads l
       set recheck = r.state, recheck_on = (now() at time zone 'Asia/Kolkata')::date, recheck_note = nullif(left(r.note, 300), '')
      from r where l.id = r.id
    returning 1)
  select count(*)::integer from u;
$$;
revoke all on function public.record_leads_recheck(jsonb) from public, anon, authenticated;
grant execute on function public.record_leads_recheck(jsonb) to service_role;

-- Pictures of the faults: private. Pictures inside emails: public, under random names.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lead-shots', 'lead-shots', false, 3145728, array['image/jpeg', 'image/png']),
       ('email-media', 'email-media', true, 3145728, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;
drop policy if exists lead_shots_read on storage.objects;
create policy lead_shots_read on storage.objects for select to authenticated using (bucket_id = 'lead-shots' and (select public.is_super_admin()));
drop policy if exists email_media_add on storage.objects;
create policy email_media_add on storage.objects for insert to authenticated with check (bucket_id = 'email-media' and (select public.is_super_admin()));

-- Changes from the automatic check or a second window show up in the open sheet.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'outreach_leads') then
    alter publication supabase_realtime add table public.outreach_leads;
  end if;
end $$;
