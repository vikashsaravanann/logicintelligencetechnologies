-- What the nine steps need beside the steps themselves: files, corrections, the numbers of the two payment steps.
-- Apply after 20261228020000_nine_project_steps.sql.

-- 1. Texts, pictures and documents of a project. Nobody reads this folder directly: our server checks who asks and gives
--    an address for ten minutes. Path: <project id>/<file>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-files', 'project-files', false, 26214400, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'application/zip', 'video/mp4', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'project_files_read') then
    create policy project_files_read on storage.objects for select to authenticated using (bucket_id = 'project-files' and (select public.is_super_admin()));
  end if;
end $$;

-- 2. "Request a correction" is a normal form now: which step, what is wrong, what is right, a file. Row security of the
--    table stays as it is (the client reads the requests of his own project).
alter table public.client_identity_change_requests add column if not exists step text check (char_length(step) <= 30);
alter table public.client_identity_change_requests add column if not exists file text check (char_length(file) <= 80);
alter table public.client_identity_change_requests drop constraint if exists client_identity_change_requests_target_field_check;
alter table public.client_identity_change_requests add constraint client_identity_change_requests_target_field_check
  check (target_field in ('project', 'company_name', 'registered_address', 'gstin', 'pan', 'contact_name', 'contact_email', 'contact_phone', 'billing_address'));

-- 3. The two halves of the price belong to step 4 and step 8. They had the numbers 6 and 11 before.
do $$
declare n integer;
begin
  select count(*) into n from public.engagement_payment_requests where stage_number in (6, 11);
  raise notice 'payment requests that get their new step number: %', n;
end $$;
alter table public.engagement_payment_requests drop constraint if exists engagement_payment_requests_stage_number_check;
update public.engagement_payment_requests
  set stage_number = case stage_number when 6 then 4 else 8 end, milestone_index = case stage_number when 6 then 4 else 8 end
  where stage_number in (6, 11);
alter table public.engagement_payment_requests add constraint engagement_payment_requests_stage_number_check check (stage_number in (4, 8));
alter table public.engagement_payment_requests alter column stage_number set default 4, alter column milestone_index set default 4;

-- One open request for each half of a project, also when two pages ask for it in the same moment.
create unique index if not exists payment_requests_one_open on public.engagement_payment_requests (engagement_id, stage_number)
  where engagement_id is not null and status in ('awaiting_billing_details', 'ready_to_pay', 'payment_reported', 'under_review');

-- 4. The ₹199 of a paid enquiry: which project gets them back.
create index if not exists payment_orders_enquiry_idx on public.payment_orders (lower(customer_email)) where purpose = 'project_enquiry' and status = 'paid';
