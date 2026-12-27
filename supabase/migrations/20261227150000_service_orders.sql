-- One link for one order: a website repair, a meeting, a payment that the founder asks for, or a project quotation.
-- The page /order/<token> shows all details and the button to pay. Written only by the server.

create sequence if not exists public.service_order_number start 1001;

create table if not exists public.service_orders (
  id uuid primary key default gen_random_uuid(),
  token text not null unique check (char_length(token) >= 32),
  number text not null unique default ('LIT-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY') || '-' || nextval('public.service_order_number')),
  kind text not null check (kind in ('repair', 'meeting', 'payment', 'project')),
  -- ask: waits for the founder. held: goes out at send_at unless he stops it.
  status text not null default 'held' check (status in ('ask', 'held', 'sent', 'accepted', 'repaired', 'paid', 'stopped')),
  channel text not null check (channel in ('email', 'whatsapp', 'instagram', 'telegram', 'admin')),
  chat_id text,
  lead_id text references public.outreach_leads (id) on delete set null,
  booking_id uuid references public.bookings (id) on delete set null,
  quotation_id uuid references public.quotations (id) on delete set null,
  customer_name text not null check (char_length(customer_name) between 1 and 200),
  company_name text,
  customer_email text check (customer_email is null or customer_email = lower(customer_email)),
  customer_phone text,
  billing jsonb not null default '{}'::jsonb check (jsonb_typeof(billing) = 'object'),
  country text not null default 'IN' check (country ~ '^[A-Z]{2}$'),
  title text not null,
  facts jsonb not null default '[]'::jsonb check (jsonb_typeof(facts) = 'array'),
  work text not null,
  -- what we do, one step after the other
  steps jsonb not null default '[]'::jsonb check (jsonb_typeof(steps) = 'array'),
  duration text,
  picture text,
  total_paise integer not null check (total_paise between 100 and 100000000),
  first_paise integer not null default 0 check (first_paise >= 0 and first_paise <= total_paise),
  -- the price in the currency of the customer, for example $25
  price_text text,
  -- why this price: for the founder
  why text,
  send_at timestamptz,
  sent_at timestamptz,
  opened_at timestamptz,
  accepted_at timestamptz,
  first_paid_at timestamptz,
  repaired_at timestamptz,
  paid_at timestamptz,
  reminders smallint not null default 0,
  reminded_at timestamptz,
  stars smallint check (stars between 1 and 5),
  feedback text check (char_length(feedback) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- A second "yes" from the same business never makes a second quotation.
create unique index if not exists service_orders_one_open on public.service_orders (lead_id) where lead_id is not null and kind = 'repair' and status not in ('paid', 'stopped');
create unique index if not exists service_orders_one_project on public.service_orders (quotation_id) where quotation_id is not null;
create index if not exists service_orders_lead_idx on public.service_orders (lead_id);
create index if not exists service_orders_booking_idx on public.service_orders (booking_id);
create index if not exists service_orders_open_idx on public.service_orders (status, send_at) where status in ('ask', 'held', 'sent', 'accepted', 'repaired');

create or replace function public.service_orders_touch()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists service_orders_touch on public.service_orders;
create trigger service_orders_touch before update on public.service_orders for each row execute function public.service_orders_touch();

alter table public.service_orders enable row level security;
revoke all on public.service_orders from public, anon, authenticated;
grant select on public.service_orders to authenticated;
grant all on public.service_orders to service_role;
grant usage, select on sequence public.service_order_number to service_role;
drop policy if exists service_orders_read on public.service_orders;
create policy service_orders_read on public.service_orders for select to authenticated using ((select public.is_super_admin()));

-- The chat with a business is shown in the Leads Sheet: the Super Admin may read it directly.
grant select on public.channel_messages, public.channel_chats to authenticated;
drop policy if exists channel_messages_read on public.channel_messages;
create policy channel_messages_read on public.channel_messages for select to authenticated using ((select public.is_super_admin()));
drop policy if exists channel_chats_read on public.channel_chats;
create policy channel_chats_read on public.channel_chats for select to authenticated using ((select public.is_super_admin()));
-- What the chat is waiting for: the details of a meeting, or a "yes" of the founder.
alter table public.channel_chats add column if not exists pending jsonb;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'service_orders') then
    alter publication supabase_realtime add table public.service_orders;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'channel_messages') then
    alter publication supabase_realtime add table public.channel_messages;
  end if;
end $$;

alter table public.payment_orders drop constraint if exists payment_orders_purpose_check;
alter table public.payment_orders add constraint payment_orders_purpose_check check (purpose in (
  'consultation', 'service_starter', 'maintenance', 'agent_plan', 'voice_plan', 'chatbot_channel', 'healthcare_plan',
  'quotation_milestone', 'project_enquiry', 'logic_plan', 'wallet_topup', 'website_repair', 'custom_payment'));

-- An enquiry on the website and a booked meeting become a row in the Leads Sheet, so that there is one list for everything.
create or replace function public.leads_sheet_take(p_id text, p_name text, p_contact text, p_email text, p_phone text, p_about text, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  digits text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10);
  mail text := nullif(lower(trim(coalesce(p_email, ''))), '');
  day date := (now() at time zone 'Asia/Kolkata')::date;
  line text := to_char(now() at time zone 'Asia/Kolkata', 'DD Mon YYYY') || ', ' || left(regexp_replace(coalesce(p_note, ''), '\s+', ' ', 'g'), 600);
  found text;
begin
  if mail like '%.invalid' then mail := null; end if;
  select l.id into found from public.outreach_leads l
   where (mail is not null and l.email = mail)
      or (char_length(digits) = 10 and digits in (right(regexp_replace(coalesce(l.whatsapp, ''), '\D', '', 'g'), 10), right(regexp_replace(coalesce(l.phone, ''), '\D', '', 'g'), 10)))
   order by l.no limit 1;
  if found is not null then
    update public.outreach_leads set notes = left(line || coalesce(E'\n' || notes, ''), 4000), answer = coalesce(answer, 'Other answer'), answer_on = coalesce(answer_on, day), replied_at = now() where id = found;
    return;
  end if;
  insert into public.outreach_leads (id, no, priority, region, country, name, contact, email, email_source, phone, phone_source, whatsapp, trade, looked_on, still_there, first_on, way, answer, answer_on, replied_at, notes)
  values (left(p_id, 160), (select coalesce(max(no), 0) + 1 from public.outreach_leads), 'Own lead', 'Came to us', 'IN', left(coalesce(nullif(trim(p_name), ''), nullif(trim(p_contact), ''), 'New enquiry'), 200),
    nullif(trim(p_contact), ''), mail, case when mail is null then null else 'our website' end, nullif(trim(p_phone), ''), case when p_phone is null then null else 'our website' end,
    case when digits ~ '^[6-9]' then '+91' || digits end, left(p_about, 120), day, true, day, 'Form', 'Other answer', day, now(), line)
  on conflict (id) do nothing;
end $$;
revoke all on function public.leads_sheet_take(text, text, text, text, text, text, text) from public, anon, authenticated;

create or replace function public.leads_sheet_from_website()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'contact_leads' then
    -- Applications for jobs are not leads; chats come into the sheet by themselves.
    if coalesce(new.source, '') = 'careers' or coalesce(new.source, '') like '%-chat' then return new; end if;
    perform public.leads_sheet_take('web-' || new.id, new.company, new.name, new.email, new.phone, coalesce(new.project_type, new.service_interest, 'Enquiry'), 'website form: “' || coalesce(new.message, '') || '”');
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
drop trigger if exists leads_sheet_from_enquiry on public.contact_leads;
create trigger leads_sheet_from_enquiry after insert on public.contact_leads for each row execute function public.leads_sheet_from_website();
drop trigger if exists leads_sheet_from_booking on public.bookings;
create trigger leads_sheet_from_booking after insert or update of status on public.bookings for each row execute function public.leads_sheet_from_website();

-- The number of our message at Meta: "delivered", "read" and "failed" come back with it.
alter table public.channel_messages add column if not exists provider_id text;
create index if not exists channel_messages_provider_idx on public.channel_messages (provider_id) where provider_id is not null;
