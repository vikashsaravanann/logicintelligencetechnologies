-- The website repair from the first question to the last step: what the customer tells us before the price, his consent,
-- the access to his website (never a password), a new price if the work is bigger, the report, and the end of the access.

alter table public.contact_leads add column if not exists intake jsonb check (intake is null or jsonb_typeof(intake) = 'object');
alter table public.outreach_leads add column if not exists intake jsonb check (intake is null or jsonb_typeof(intake) = 'object');
alter table public.service_orders
  add column if not exists intake jsonb not null default '{}'::jsonb check (jsonb_typeof(intake) = 'object'),
  -- planned hours: the clock starts when we have full access
  add column if not exists hours smallint check (hours between 1 and 40),
  add column if not exists consent_at timestamptz,
  add column if not exists consent_text text check (char_length(consent_text) <= 500),
  add column if not exists access jsonb not null default '{}'::jsonb check (jsonb_typeof(access) = 'object'),
  add column if not exists access_at timestamptz,
  add column if not exists access_removed_at timestamptz,
  -- the work is bigger than planned: new price, new time, why, and the answer of the customer
  add column if not exists change jsonb check (change is null or jsonb_typeof(change) = 'object'),
  -- where the copy of the old state lies, what was wrong, what we changed
  add column if not exists report jsonb not null default '{}'::jsonb check (jsonb_typeof(report) = 'object');

-- Pictures and short recordings of a fault. The browser sends them straight to this private folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('intake-files', 'intake-files', false, 26214400, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do nothing;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'intake_files_read') then
    create policy intake_files_read on storage.objects for select to authenticated using (bucket_id = 'intake-files' and (select public.is_super_admin()));
  end if;
end $$;

-- The answers of a repair enquiry go into the row of the Leads Sheet, with the price from our list as a suggestion.
create or replace function public.leads_sheet_intake(p_email text, p_phone text, p_intake jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  digits text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10);
  mail text := nullif(lower(trim(coalesce(p_email, ''))), '');
  site text := nullif(regexp_replace(lower(coalesce(p_intake ->> 'url', '')), '^https?://(www\.)?|[/?#].*$', '', 'g'), '');
begin
  if p_intake is null then return; end if;
  -- What the founder has written himself is never replaced.
  update public.outreach_leads set
    intake = p_intake, website = coalesce(website, left(site, 200)), url = coalesce(url, left(p_intake ->> 'url', 500)),
    fault = coalesce(fault, left(p_intake ->> 'what', 300)), seen = coalesce(seen, left(p_intake ->> 'steps', 600)),
    price_now = coalesce(price_now, p_intake #>> '{offer,price}'), work_now = coalesce(work_now, p_intake #>> '{offer,work}'), duration = coalesce(duration, p_intake #>> '{offer,time}'),
    -- Only for a business that came to us with this form: the country decides about the currency.
    country = case when id like 'web-%' and p_intake ->> 'country' ~ '^[A-Z]{2}$' then p_intake ->> 'country' else country end
  where id = (
    select l.id from public.outreach_leads l
     where (mail is not null and l.email = mail)
        or (char_length(digits) = 10 and digits in (right(regexp_replace(coalesce(l.whatsapp, ''), '\D', '', 'g'), 10), right(regexp_replace(coalesce(l.phone, ''), '\D', '', 'g'), 10)))
     order by l.no limit 1);
end $$;
revoke all on function public.leads_sheet_intake(text, text, jsonb) from public, anon, authenticated;

create or replace function public.leads_sheet_from_website()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'contact_leads' then
    -- Applications for jobs are not leads; chats come into the sheet by themselves.
    if coalesce(new.source, '') = 'careers' or coalesce(new.source, '') like '%-chat' then return new; end if;
    perform public.leads_sheet_take('web-' || new.id, coalesce(new.company, nullif(regexp_replace(lower(coalesce(new.intake ->> 'url', '')), '^https?://(www\.)?|[/?#].*$', '', 'g'), '')), new.name, new.email, new.phone, coalesce(new.project_type, new.service_interest, 'Enquiry'), 'website form: “' || coalesce(new.message, '') || '”');
    perform public.leads_sheet_intake(new.email, new.phone, new.intake);
  elsif new.status in ('Pending', 'Scheduled') and (tg_op = 'INSERT' or old.status is distinct from new.status) and (tg_op = 'INSERT' or old.status not in ('Pending', 'Scheduled', 'Rescheduled')) then
    perform public.leads_sheet_take('meeting-' || new.id, new.company, new.name, new.email, new.phone, coalesce(new.consultation_type, 'Meeting'),
      'meeting booked for ' || to_char(new.slot_time at time zone 'Asia/Kolkata', 'DD Mon YYYY HH24:MI') || coalesce(': “' || nullif(new.notes, '') || '”', ''));
  end if;
  return new;
exception when others then
  -- The enquiry itself is never lost because of the sheet.
  insert into public.app_errors (area, message) values ('leads sheet: website form', left(sqlerrm, 500));
  return new;
end $$;
revoke all on function public.leads_sheet_from_website() from public, anon, authenticated;

-- One client for one email address, also when two people create him at the same moment.
create unique index if not exists clients_contact_email_once on public.clients (lower(contact_email)) where contact_email is not null and is_fixture is not true;
