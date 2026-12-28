-- A project has exactly nine steps. There was no real project yet, so no row has to be converted.
alter table public.engagement_stages drop constraint if exists engagement_stages_stage_key_check;
alter table public.engagement_stages add constraint engagement_stages_stage_key_check
  check (stage_key in ('checklist', 'proposal', 'sow', 'initial-invoice', 'onboarding', 'development', 'delivery-acceptance', 'final-payment', 'handover'));
alter table public.engagement_stages drop constraint if exists engagement_stages_ordinal_check;
alter table public.engagement_stages add constraint engagement_stages_ordinal_check check (ordinal between 1 and 9);
alter table public.client_engagements alter column project_title set default 'Your project';

create or replace function public.init_engagement_stages()
returns trigger language plpgsql security definer set search_path = 'public', 'pg_temp' as $$
begin
  insert into public.engagement_stages (engagement_id, stage_key, ordinal, title, summary, status, prerequisite_stage_key, prerequisite_description, document_master_ref, unlocked_at) values
    (new.id, 'checklist', 1, 'Requirements', 'What you need, in your own words.', 'available', null, null, null, now()),
    (new.id, 'proposal', 2, 'Quotation', 'The price and everything that is included. You accept it here.', 'locked', 'checklist', 'Opens when we have read your requirements.', null, null),
    (new.id, 'sow', 3, 'Agreement', 'You read the agreement and sign it online.', 'locked', 'proposal', 'Opens when you have accepted the quotation.', 'LIT-01-SOW-Service-Agreement.pdf', null),
    (new.id, 'initial-invoice', 4, 'Advance payment', 'One half before the start.', 'locked', 'sow', 'Opens when the agreement is signed.', null, null),
    (new.id, 'onboarding', 5, 'Onboarding', 'Your texts and pictures, how we get access, and the plan of the work.', 'locked', 'initial-invoice', 'Opens when the advance is paid.', 'LIT-03-Client-Onboarding-Guide.pdf', null),
    (new.id, 'development', 6, 'Development', 'You see the progress and a preview.', 'locked', 'onboarding', 'Opens when the plan is clear.', null, null),
    (new.id, 'delivery-acceptance', 7, 'Delivery and acceptance', 'You check the result and say OK.', 'locked', 'development', 'Opens when the work is ready for you.', 'LIT-05-Delivery-Acceptance-Report.pdf', null),
    (new.id, 'final-payment', 8, 'Final payment', 'The second half.', 'locked', 'delivery-acceptance', 'Opens when you have accepted the result.', null, null),
    (new.id, 'handover', 9, 'Handover and support', 'Everything belongs to you, and we stay at your side.', 'locked', 'final-payment', 'Opens when everything is paid.', 'LIT-07-Maintenance-Support-Agreement.pdf', null)
  on conflict (engagement_id, stage_key) do nothing;
  insert into public.engagement_stage_events (engagement_id, stage_key, action, from_status, to_status, actor_role, reason)
  values (new.id, 'checklist', 'INITIALIZE', null, 'available', 'system', 'Project opened with nine steps.');
  return new;
end $$;

-- Accepting a quotation finishes step 2 and opens step 3. Only these two lines of the function change.
do $$
declare
  def text := pg_get_functiondef('public.accept_quotation_v6(text, text, text, text, text, bigint, text, text, text)'::regprocedure);
begin
  def := replace(def, $a$WHEN current_stage IN ('checklist', 'discovery', 'proposal') THEN 'acceptance'$a$, $b$WHEN current_stage IN ('checklist', 'proposal') THEN 'sow'$b$);
  def := replace(def, $a$stage_key IN ('proposal', 'acceptance')$a$, $b$stage_key = 'proposal'$b$);
  if def like '%''discovery''%' or def like '%THEN ''acceptance''%' then raise exception 'accept_quotation_v6 still knows the old steps'; end if;
  execute def;
end $$;
