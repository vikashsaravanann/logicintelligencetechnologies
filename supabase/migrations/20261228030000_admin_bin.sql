-- Admin › Bin. "Delete" puts a thing and everything that hangs on it into the bin for 30 days, in one step.
-- Paid things, issued invoices and signed agreements must be kept by law: they are only cancelled.
-- Needs 20261228021000_chat_project.sql before it (channel_chats.project_id).

create table if not exists public.admin_bin (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('quotation', 'order', 'project', 'client', 'enquiry', 'chat_enquiry', 'checklist_form', 'lead', 'booking', 'proposal', 'checklist', 'payment_order', 'invoice')),
  ref text not null,
  title text not null,
  -- { root, rows: { table: [row] }, links: [{ t, pk, col, val }] }
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  deleted_by text not null,
  deleted_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);
create index if not exists admin_bin_expires_idx on public.admin_bin (expires_at);
alter table public.admin_bin enable row level security;
revoke all on public.admin_bin from public, anon, authenticated;
grant select on public.admin_bin to authenticated;
grant all on public.admin_bin to service_role;
drop policy if exists admin_bin_read on public.admin_bin;
create policy admin_bin_read on public.admin_bin for select to authenticated using ((select public.is_super_admin()));

-- "Cancelled" was missing in two lists.
alter table public.proposals drop constraint if exists proposals_status_check;
alter table public.proposals add constraint proposals_status_check check (status in ('Draft', 'Sent', 'Viewed', 'Approved', 'Expired', 'Declined', 'Cancelled'));
alter table public.payment_orders drop constraint if exists payment_orders_status_check;
alter table public.payment_orders add constraint payment_orders_status_check check (status in ('created', 'active', 'paid', 'failed', 'expired', 'review', 'cancelled'));

create or replace function public.bin_root(p_kind text)
returns text language sql immutable set search_path = '' as $$
  select case p_kind
    when 'quotation' then 'quotations'
    when 'order' then 'service_orders'
    when 'project' then 'client_engagements'
    when 'client' then 'clients'
    when 'enquiry' then 'contact_leads'
    when 'chat_enquiry' then 'ai_captured_leads'
    when 'checklist_form' then 'checklist_leads'
    when 'lead' then 'outreach_leads'
    when 'booking' then 'bookings'
    when 'proposal' then 'proposals'
    when 'checklist' then 'enterprise_checklist_invitations'
    when 'payment_order' then 'payment_orders'
    when 'invoice' then 'invoices'
  end
$$;

-- What hangs on what. take: goes into the bin too (in this order it comes back). before: the same, but it comes back before
-- the thing itself. free: stays, only the connection is cut and remembered. on_col (child) = parent_col (parent).
create or replace function public.bin_parts(p_kind text)
returns table (n int, child text, how text, on_col text, parent text, parent_col text)
language sql immutable set search_path = '' as $$
  select v.n, v.child, v.how, v.on_col, v.parent, v.parent_col from (values
    ('quotation', 1, 'quotation_versions', 'take', 'quotation_id', 'quotations', 'id'),
    ('quotation', 2, 'quotation_line_items', 'take', 'quotation_id', 'quotations', 'id'),
    ('quotation', 3, 'quotation_commercial_versions', 'take', 'quotation_id', 'quotations', 'id'),
    ('quotation', 4, 'quotation_acceptances', 'take', 'quotation_id', 'quotations', 'id'),
    ('quotation', 5, 'quotation_coupon_redemptions', 'take', 'quotation_id', 'quotations', 'id'),
    ('quotation', 6, 'quotation_revision_requests', 'take', 'quotation_id', 'quotations', 'id'),
    ('quotation', 7, 'quotation_audit_logs', 'take', 'quotation_id', 'quotations', 'id'),
    ('quotation', 8, 'service_orders', 'take', 'quotation_id', 'quotations', 'id'),
    ('quotation', 9, 'payment_orders', 'take', 'quotation_id', 'quotations', 'id'),
    ('quotation', 20, 'quotation_technical_drafts', 'free', 'quotation_id', 'quotations', 'id'),
    ('quotation', 21, 'invoice_preparation_requests', 'free', 'quotation_id', 'quotations', 'id'),
    ('quotation', 22, 'channel_chats', 'free', 'quotation_id', 'quotations', 'id'),

    ('order', 1, 'payment_orders', 'take', 'item_options->>serviceOrderId', 'service_orders', 'id'),

    ('project', 1, 'engagement_stages', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 2, 'engagement_stage_events', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 3, 'engagement_document_links', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 4, 'engagement_invites', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 5, 'engagement_payment_requests', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 6, 'payment_orders', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 7, 'payment_orders', 'take', 'payment_request_id', 'engagement_payment_requests', 'id'),
    ('project', 8, 'client_correction_requests', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 9, 'client_identity_change_requests', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 10, 'invoice_preparation_requests', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 11, 'maintenance_subscriptions', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 12, 'maintenance_orders', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 13, 'maintenance_enhancement_ledger', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 14, 'project_staff_invitations', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 15, 'project_triage_queue', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 16, 'quotation_technical_drafts', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 17, 'staff_client_assignments', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 18, 'staff_escalations', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 19, 'staff_support_notes', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 20, 'staff_support_access_events', 'take', 'engagement_id', 'client_engagements', 'id'),
    ('project', 21, 'client_action_items', 'take', 'engagement_ref', 'client_engagements', 'engagement_ref'),
    ('project', 22, 'client_change_requests', 'take', 'engagement_ref', 'client_engagements', 'engagement_ref'),
    ('project', 23, 'client_project_blockers', 'take', 'engagement_ref', 'client_engagements', 'engagement_ref'),
    ('project', 24, 'client_qa_criteria', 'take', 'engagement_ref', 'client_engagements', 'engagement_ref'),
    ('project', 25, 'client_shared_decisions', 'take', 'engagement_ref', 'client_engagements', 'engagement_ref'),
    ('project', 26, 'client_notifications', 'take', 'engagement_ref', 'client_engagements', 'engagement_ref'),
    ('project', 27, 'conversation_threads', 'take', 'engagement_ref', 'client_engagements', 'engagement_ref'),
    ('project', 28, 'conversation_messages', 'take', 'thread_id', 'conversation_threads', 'thread_id'),
    ('project', 40, 'quotations', 'free', 'engagement_id', 'client_engagements', 'id'),
    ('project', 41, 'projects', 'free', 'engagement_id', 'client_engagements', 'id'),
    ('project', 42, 'support_tickets', 'free', 'engagement_id', 'client_engagements', 'id'),
    ('project', 43, 'staff_tasks', 'free', 'engagement_id', 'client_engagements', 'id'),
    ('project', 44, 'commercial_approval_events', 'free', 'engagement_id', 'client_engagements', 'id'),
    ('project', 45, 'quotation_commercial_versions', 'free', 'technical_draft_id', 'quotation_technical_drafts', 'id'),
    ('project', 46, 'staff_assignment_events', 'free', 'assignment_id', 'staff_client_assignments', 'id'),
    ('project', 47, 'staff_escalations', 'free', 'assignment_id', 'staff_client_assignments', 'id'),
    ('project', 48, 'staff_support_notes', 'free', 'assignment_id', 'staff_client_assignments', 'id'),
    ('project', 49, 'staff_support_access_events', 'free', 'assignment_id', 'staff_client_assignments', 'id'),
    ('project', 50, 'channel_chats', 'free', 'project_id', 'client_engagements', 'id'),

    ('client', 1, 'staff_client_assignments', 'take', 'client_id', 'clients', 'id'),
    ('client', 2, 'staff_escalations', 'take', 'client_id', 'clients', 'id'),
    ('client', 3, 'staff_support_notes', 'take', 'client_id', 'clients', 'id'),
    ('client', 4, 'staff_support_access_events', 'take', 'client_id', 'clients', 'id'),
    ('client', 20, 'client_engagements', 'free', 'client_id', 'clients', 'id'),
    ('client', 21, 'quotations', 'free', 'client_id', 'clients', 'id'),
    ('client', 22, 'payment_orders', 'free', 'client_id', 'clients', 'id'),
    ('client', 23, 'engagement_payment_requests', 'free', 'client_id', 'clients', 'id'),
    ('client', 24, 'client_payment_requests', 'free', 'client_id', 'clients', 'id'),
    ('client', 25, 'client_identity_change_requests', 'free', 'client_id', 'clients', 'id'),
    ('client', 26, 'enterprise_checklist_invitations', 'free', 'client_id', 'clients', 'id'),
    ('client', 27, 'invoice_preparation_requests', 'free', 'client_id', 'clients', 'id'),
    ('client', 28, 'quotation_coupon_redemptions', 'free', 'client_id', 'clients', 'id'),
    ('client', 29, 'quotation_technical_drafts', 'free', 'client_id', 'clients', 'id'),
    ('client', 30, 'support_tickets', 'free', 'client_id', 'clients', 'id'),
    ('client', 31, 'staff_assignment_events', 'free', 'assignment_id', 'staff_client_assignments', 'id'),
    ('client', 32, 'staff_escalations', 'free', 'assignment_id', 'staff_client_assignments', 'id'),
    ('client', 33, 'staff_support_notes', 'free', 'assignment_id', 'staff_client_assignments', 'id'),
    ('client', 34, 'staff_support_access_events', 'free', 'assignment_id', 'staff_client_assignments', 'id'),

    ('enquiry', 1, 'payment_orders', 'before', 'id', 'contact_leads', 'payment_order_id'),
    ('enquiry', 2, 'payment_orders', 'before', 'item_options->>leadId', 'contact_leads', 'id'),
    ('enquiry', 20, 'bookings', 'free', 'lead_id', 'contact_leads', 'id'),

    ('lead', 1, 'outreach_lead_messages', 'take', 'lead_id', 'outreach_leads', 'id'),
    ('lead', 2, 'service_orders', 'take', 'lead_id', 'outreach_leads', 'id'),
    ('lead', 3, 'payment_orders', 'take', 'item_options->>serviceOrderId', 'service_orders', 'id'),

    ('booking', 1, 'service_orders', 'take', 'booking_id', 'bookings', 'id'),
    ('booking', 2, 'payment_orders', 'take', 'booking_id', 'bookings', 'id'),
    ('booking', 3, 'payment_orders', 'take', 'item_options->>serviceOrderId', 'service_orders', 'id'),

    ('proposal', 20, 'client_engagements', 'free', 'proposal_id', 'proposals', 'id'),
    ('proposal', 21, 'channel_chats', 'free', 'proposal_id', 'proposals', 'id'),
    ('proposal', 22, 'client_payment_requests', 'free', 'proposal_id', 'proposals', 'id'),
    ('proposal', 23, 'engagement_payment_requests', 'free', 'proposal_id', 'proposals', 'id'),
    ('proposal', 24, 'enterprise_checklist_invitations', 'free', 'proposal_id', 'proposals', 'id'),

    ('checklist', 1, 'enterprise_checklist_responses', 'take', 'invitation_id', 'enterprise_checklist_invitations', 'id'),
    ('checklist', 2, 'enterprise_checklist_response_items', 'take', 'response_id', 'enterprise_checklist_responses', 'id'),
    ('checklist', 3, 'enterprise_checklist_reviews', 'take', 'response_id', 'enterprise_checklist_responses', 'id'),
    ('checklist', 20, 'client_engagements', 'free', 'checklist_invitation_id', 'enterprise_checklist_invitations', 'id'),

    ('payment_order', 20, 'contact_leads', 'free', 'payment_order_id', 'payment_orders', 'id'),
    ('payment_order', 21, 'logic_plan_subscriptions', 'free', 'last_order_id', 'payment_orders', 'id'),

    ('invoice', 20, 'invoice_preparation_requests', 'free', 'issued_invoice_id', 'invoices', 'id')
  ) as v(kind, n, child, how, on_col, parent, parent_col)
  where v.kind = p_kind
  order by v.n
$$;

-- "a->>b" is a value inside a JSON column; everything else is a column. Both are quoted here, nothing comes from outside.
create or replace function public.bin_col(p_col text)
returns text language sql immutable set search_path = '' as $$
  select case when p_col like '%->>%' then format('t.%I ->> %L', split_part(p_col, '->>', 1), split_part(p_col, '->>', 2)) else format('t.%I::text', p_col) end
$$;

-- Reads the thing and everything on the list above, and locks it.
create or replace function public.bin_collect(p_kind text, p_id text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  root text := public.bin_root(p_kind);
  rows jsonb; links jsonb := '[]'::jsonb; found_rows jsonb; keys text[]; part record; pk text;
begin
  if root is null then raise exception 'This kind of thing cannot be deleted.'; end if;
  execute format('select jsonb_agg(to_jsonb(x)) from (select t.* from public.%I t where t.id::text = $1 for update) x', root) into found_rows using p_id;
  if found_rows is null then raise exception 'This is not there any more. Please load the page again.'; end if;
  rows := jsonb_build_object(root, found_rows);
  for part in select * from public.bin_parts(p_kind) loop
    select array_agg(distinct r ->> part.parent_col) into keys from jsonb_array_elements(coalesce(rows -> part.parent, '[]'::jsonb)) r where r ->> part.parent_col is not null;
    if keys is null then continue; end if;
    if part.how = 'free' then
      select string_agg(format('%L, t.%I', a.attname, a.attname), ', ') into pk
        from pg_catalog.pg_index i join pg_catalog.pg_attribute a on a.attrelid = i.indrelid and a.attnum = any (i.indkey)
       where i.indrelid = format('public.%I', part.child)::regclass and i.indisprimary;
      execute format('select jsonb_agg(jsonb_build_object(''t'', %L, ''pk'', jsonb_build_object(%s), ''col'', %L, ''val'', t.%I)) from (select t.* from public.%I t where %s = any ($1) and not ($2 @> jsonb_build_array(to_jsonb(t))) for update) t',
        part.child, pk, part.on_col, part.on_col, part.child, public.bin_col(part.on_col))
        into found_rows using keys, coalesce(rows -> part.child, '[]'::jsonb);
      links := links || coalesce(found_rows, '[]'::jsonb);
    else
      execute format('select jsonb_agg(to_jsonb(x)) from (select t.* from public.%I t where %s = any ($1) and not ($2 @> jsonb_build_array(to_jsonb(t))) for update) x', part.child, public.bin_col(part.on_col))
        into found_rows using keys, coalesce(rows -> part.child, '[]'::jsonb);
      if found_rows is not null then rows := jsonb_set(rows, array[part.child], coalesce(rows -> part.child, '[]'::jsonb) || found_rows); end if;
    end if;
  end loop;
  return jsonb_build_object('root', root, 'rows', rows, 'links', links);
end $$;

-- Why it has to stay: 'paid', 'invoice', 'signed', 'open' (somebody is paying right now), or null.
create or replace function public.bin_keep(p_kind text, p_data jsonb)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  rows jsonb := p_data -> 'rows';
  me jsonb := rows -> (p_data ->> 'root') -> 0;
  mail text; one record; why text;
begin
  if exists (select 1 from jsonb_array_elements(coalesce(rows -> 'payment_orders', '[]')) r where r ->> 'status' in ('paid', 'review') or r ->> 'paid_at' is not null)
    or exists (select 1 from jsonb_array_elements(coalesce(rows -> 'service_orders', '[]')) r where r ->> 'status' = 'paid' or r ->> 'first_paid_at' is not null or r ->> 'paid_at' is not null)
    or exists (select 1 from jsonb_array_elements(coalesce(rows -> 'engagement_payment_requests', '[]')) r where r ->> 'status' in ('approved', 'payment_reported', 'under_review'))
    or exists (select 1 from jsonb_array_elements(coalesce(rows -> 'maintenance_orders', '[]')) r where r ->> 'status' in ('verification_pending', 'verified', 'refund_pending', 'refunded'))
    or exists (select 1 from jsonb_array_elements(coalesce(rows -> 'engagement_stages', '[]')) r where r ->> 'stage_key' in ('initial-invoice', 'final-payment')
         and r ->> 'status' in ('customer_claimed_paid', 'verification_pending', 'partially_verified', 'verified', 'paid', 'approved', 'completed'))
  then return 'paid'; end if;

  if exists (select 1 from public.financial_documents d where d.payment_order_id::text in (select r ->> 'id' from jsonb_array_elements(coalesce(rows -> 'payment_orders', '[]')) r)
       or d.payment_request_id::text in (select r ->> 'id' from jsonb_array_elements(coalesce(rows -> 'engagement_payment_requests', '[]')) r))
    or exists (select 1 from jsonb_array_elements(coalesce(rows -> 'invoice_preparation_requests', '[]')) r where r ->> 'status' = 'approved_and_issued' or r ->> 'issued_invoice_id' is not null)
  then return 'invoice'; end if;

  if exists (select 1 from jsonb_array_elements(coalesce(rows -> 'engagement_stages', '[]')) r where r ->> 'stage_key' = 'sow' and r ->> 'status' in ('signed', 'accepted', 'approved', 'verified', 'completed'))
    or exists (select 1 from jsonb_array_elements(coalesce(rows -> 'engagement_document_links', '[]')) r where r ->> 'signature_status' = 'signed')
  then return 'signed'; end if;

  if p_kind = 'quotation' and me ->> 'engagement_id' is not null and exists (select 1 from public.client_engagements e where e.id::text = me ->> 'engagement_id') then
    why := public.bin_keep('project', public.bin_collect('project', me ->> 'engagement_id'));
    if why is not null then return why; end if;
  elsif p_kind = 'client' then
    mail := lower(nullif(trim(me ->> 'contact_email'), ''));
    if exists (select 1 from public.payment_orders o where (o.client_id::text = me ->> 'id' or (o.client_id is null and lower(o.customer_email) = mail)) and (o.status in ('paid', 'review') or o.paid_at is not null))
      or exists (select 1 from public.client_payment_requests q where q.client_id::text = me ->> 'id' and q.status in ('approved', 'payment_reported', 'under_review'))
      or exists (select 1 from public.engagement_payment_requests q where q.client_id::text = me ->> 'id' and q.status in ('approved', 'payment_reported', 'under_review'))
      or exists (select 1 from public.invoices i where lower(i.client_email) = mail and (i.status = 'Paid' or i.paid_at is not null))
    then return 'paid'; end if;
    if exists (select 1 from public.financial_documents d where d.client_id::text = me ->> 'id') then return 'invoice'; end if;
    if exists (select 1 from public.client_contracts c where c.client_id::text = me ->> 'id' and c.status = 'signed')
      or exists (select 1 from public.digital_agreements a where lower(a.recipient_email) = mail and a.status = 'signed')
    then return 'signed'; end if;
    for one in select e.id::text as id from public.client_engagements e where e.client_id::text = me ->> 'id' loop
      why := public.bin_keep('project', public.bin_collect('project', one.id));
      if why is not null then return why; end if;
    end loop;
  elsif p_kind = 'enquiry' then
    if me ->> 'payment_status' = 'paid' then return 'paid'; end if;
    if exists (select 1 from public.digital_agreements a where a.source_lead_id = me ->> 'id' and a.status = 'signed') then return 'signed'; end if;
  elsif p_kind = 'lead' then
    if coalesce((me ->> 'paid_paise')::bigint, 0) > 0 or me ->> 'paid_on' is not null then return 'paid'; end if;
  elsif p_kind = 'invoice' then
    if me ->> 'status' = 'Paid' or me ->> 'paid_at' is not null then return 'paid'; end if;
  elsif p_kind = 'proposal' then
    if exists (select 1 from public.engagement_payment_requests q where q.proposal_id::text = me ->> 'id' and q.status in ('approved', 'payment_reported', 'under_review'))
      or exists (select 1 from public.client_payment_requests q where q.proposal_id::text = me ->> 'id' and q.status in ('approved', 'payment_reported', 'under_review'))
    then return 'paid'; end if;
    if exists (select 1 from public.financial_documents d where d.proposal_id::text = me ->> 'id') then return 'invoice'; end if;
    if me ->> 'status' = 'Approved' or me ->> 'approved_at' is not null then return 'signed'; end if;
  end if;

  -- A payment window stays open for one hour. Money that arrives needs its order.
  if exists (select 1 from jsonb_array_elements(coalesce(rows -> 'payment_orders', '[]')) r where r ->> 'status' = 'active' and (r ->> 'updated_at')::timestamptz > now() - interval '65 minutes') then return 'open'; end if;
  return null;
end $$;

create or replace function public.bin_keep_text(p_why text)
returns text language sql immutable set search_path = '' as $$
  select case p_why
    when 'paid' then 'Money was paid for this. It must be kept by law, so it can only be cancelled.'
    when 'invoice' then 'There is an invoice or a receipt for this. It must be kept by law, so it can only be cancelled.'
    when 'signed' then 'There is a signed agreement for this. It must be kept by law, so it can only be cancelled.'
    when 'open' then 'The payment page for this is open right now. Please try again in one hour, or cancel it.'
  end
$$;

-- The number and the name for the list in Admin › Bin.
create or replace function public.bin_name(p_kind text, p_row jsonb, out ref text, out title text)
language plpgsql immutable set search_path = '' as $$
begin
  ref := left(coalesce(p_row ->> 'quotation_ref', p_row ->> 'number', p_row ->> 'engagement_ref', p_row ->> 'client_code', p_row ->> 'order_reference', p_row ->> 'invoice_code', p_row ->> 'reference',
    case when p_kind = 'lead' then 'Row ' || (p_row ->> 'no') else upper(left(p_row ->> 'id', 8)) end), 120);
  title := left(coalesce(case p_kind
    when 'quotation' then concat_ws(', ', p_row ->> 'company_name', p_row ->> 'project_title')
    when 'order' then p_row ->> 'title'
    when 'project' then concat_ws(', ', p_row ->> 'company_name', p_row ->> 'project_title')
    when 'client' then coalesce(p_row ->> 'display_name', p_row ->> 'legal_name')
    when 'proposal' then concat_ws(', ', p_row ->> 'client_name', p_row ->> 'title')
    when 'checklist' then coalesce(p_row ->> 'recipient_company', p_row ->> 'recipient_name')
    when 'payment_order' then concat_ws(', ', p_row ->> 'customer_name', p_row ->> 'item_name')
    when 'invoice' then p_row ->> 'client_name'
    else p_row ->> 'name' end, 'No name'), 300);
  if title = '' then title := 'No name'; end if;
end $$;

-- What the question on the screen needs to know. Changes nothing.
create or replace function public.bin_check(p_kind text, p_id text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  data jsonb := public.bin_collect(p_kind, p_id);
  me jsonb := data -> 'rows' -> (data ->> 'root') -> 0;
  why text := public.bin_keep(p_kind, data);
  called record;
begin
  select * into called from public.bin_name(p_kind, me);
  return jsonb_build_object('ref', called.ref, 'title', called.title, 'keep', why, 'text', public.bin_keep_text(why),
    -- Where the table has a mark for tests, the mark decides. And whatever the mark says, something
    -- that is paid, invoiced or signed is never a test: those are the records we must keep by law,
    -- so they can only be cancelled.
    'test', (case when me ? 'is_fixture' then coalesce((me ->> 'is_fixture')::boolean, false) else true end) and why is null);
end $$;

-- Takes the rows out of their tables: first the connections, then the children, then the thing itself.
create or replace function public.bin_remove(p_kind text, p_data jsonb)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  link jsonb; tab text; gone bigint;
begin
  for link in select * from jsonb_array_elements(p_data -> 'links') loop
    execute format('update public.%I t set %I = null where to_jsonb(t) @> $1', link ->> 't', link ->> 'col') using link -> 'pk';
  end loop;
  for tab in
    select x.child from (
      select p.child, min(case p.how when 'before' then -1 else p.n end) as n from public.bin_parts(p_kind) p where p.how <> 'free' group by p.child
      union all select public.bin_root(p_kind), 0) x
    where p_data -> 'rows' ? x.child order by x.n desc
  loop
    execute format('delete from public.%I t using jsonb_populate_recordset(null::public.%I, $1) r where %s', tab, tab, (
      select string_agg(format('t.%I = r.%I', a.attname, a.attname), ' and ') from pg_catalog.pg_index i join pg_catalog.pg_attribute a on a.attrelid = i.indrelid and a.attnum = any (i.indkey)
       where i.indrelid = format('public.%I', tab)::regclass and i.indisprimary)) using p_data -> 'rows' -> tab;
    get diagnostics gone = row_count;
    if gone <> jsonb_array_length(p_data -> 'rows' -> tab) then raise exception 'Something changed at the same moment. Nothing was deleted. Please try again.'; end if;
  end loop;
end $$;

create or replace function public.bin_put(p_kind text, p_id text, p_by text)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare
  data jsonb := public.bin_collect(p_kind, p_id);
  why text := public.bin_keep(p_kind, data);
  called record; bin uuid;
begin
  if why is not null then raise exception '%', public.bin_keep_text(why); end if;
  select * into called from public.bin_name(p_kind, data -> 'rows' -> (data ->> 'root') -> 0);
  insert into public.admin_bin (kind, ref, title, data, deleted_by) values (p_kind, called.ref, called.title, data, coalesce(nullif(p_by, ''), 'Admin')) returning id into bin;
  perform public.bin_remove(p_kind, data);
  return bin;
end $$;

create or replace function public.bin_restore(p_id uuid)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  b public.admin_bin; tab text; back jsonb; fk record; cols text; link jsonb;
begin
  select * into b from public.admin_bin where id = p_id for update;
  if not found then raise exception 'This is not in the bin any more. Please load the page again.'; end if;
  -- An enquiry that comes back is not a new enquiry for the Leads Sheet.
  perform set_config('lit.bin_restore', 'on', true);
  for tab in
    select x.child from (
      select p.child, min(case p.how when 'before' then -1 else p.n end) as n from public.bin_parts(b.kind) p where p.how <> 'free' group by p.child
      union all select b.data ->> 'root', 0) x
    where b.data -> 'rows' ? x.child order by x.n
  loop
    back := b.data -> 'rows' -> tab;
    -- What it was connected to may be gone since then: the connection is left empty. A line that cannot stand alone stays away.
    for fk in
      select a.attname as col, pa.attname as pcol, c.confrelid::regclass::text as parent, a.attnotnull as needed
        from pg_catalog.pg_constraint c join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1] join pg_catalog.pg_attribute pa on pa.attrelid = c.confrelid and pa.attnum = c.confkey[1]
       where c.contype = 'f' and c.conrelid = format('public.%I', tab)::regclass and cardinality(c.conkey) = 1
    loop
      execute format('select coalesce(jsonb_agg(case when g.gone then jsonb_set(g.r, array[%L], ''null'') else g.r end), ''[]'') from (select r, r ->> %L is not null and not exists (select 1 from %s p where p.%I::text = r ->> %L) as gone from jsonb_array_elements($1) r) g where not (g.gone and %L::boolean)',
        fk.col, fk.col, fk.parent, fk.pcol, fk.col, fk.needed) into back using back;
    end loop;
    if tab = b.data ->> 'root' and jsonb_array_length(back) = 0 then raise exception 'This cannot come back, because something it needs is gone.'; end if;
    if jsonb_array_length(back) = 0 then continue; end if;
    select string_agg(format('%I', a.attname), ', ' order by a.attnum) into cols from pg_catalog.pg_attribute a
     where a.attrelid = format('public.%I', tab)::regclass and a.attnum > 0 and not a.attisdropped and a.attgenerated = '' and back -> 0 ? a.attname::text;
    execute format('insert into public.%I (%s) select %s from jsonb_populate_recordset(null::public.%I, $1)', tab, cols, cols, tab) using back;
    -- A new project gets fresh steps by itself. The old ones come back instead.
    if tab = 'client_engagements' then
      delete from public.engagement_stages where engagement_id in (select (r ->> 'id')::uuid from jsonb_array_elements(back) r);
      delete from public.engagement_stage_events where engagement_id in (select (r ->> 'id')::uuid from jsonb_array_elements(back) r);
    end if;
  end loop;
  for link in select * from jsonb_array_elements(b.data -> 'links') loop
    execute format('update public.%I t set %I = r.%I from jsonb_populate_record(null::public.%I, $2) r where to_jsonb(t) @> $1 and t.%I is null', link ->> 't', link ->> 'col', link ->> 'col', link ->> 't', link ->> 'col')
      using link -> 'pk', jsonb_build_object(link ->> 'col', link ->> 'val');
  end loop;
  delete from public.admin_bin where id = b.id;
  perform set_config('lit.bin_restore', '', true);
  return b.title;
exception
  when unique_violation then
    raise exception 'There is something with the same number, link or email address again. Delete that first, then restore this one.';
end $$;

-- Finds the rows first, locks them, and changes exactly these. The texts come only from the function below.
create or replace function public.bin_set(p_table text, p_set text, p_where text, p_ids text[])
returns void language plpgsql volatile security definer set search_path = '' as $$
declare hits text[];
begin
  execute format('select array_agg(x.id::text) from (select t.id from public.%I t where %s for update) x', p_table, p_where) into hits using p_ids;
  if hits is null then return; end if;
  execute format('update public.%I t set %s where t.id::text = any ($1)', p_table, p_set) using hits;
end $$;

create or replace function public.bin_ids(p_data jsonb, p_table text)
returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(r ->> 'id'), '{}') from jsonb_array_elements(coalesce(p_data -> 'rows' -> p_table, '[]'::jsonb)) r
$$;

-- "Cancel": the row stays, nobody can accept or pay it any more, nobody gets a reminder. It never moves money.
create or replace function public.bin_cancel(p_kind text, p_id text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  data jsonb := public.bin_collect(p_kind, p_id);
  me jsonb := data -> 'rows' -> (data ->> 'root') -> 0;
  why text := public.bin_keep(p_kind, data);
  ids text[] := array[p_id];
  called record; one record;
  stop_pay constant text := $q$status = 'cancelled', failure_reason = 'Cancelled in Admin'$q$;
  unpaid constant text := $q$ and t.status not in ('paid', 'review', 'cancelled')$q$;
  not_approved constant text := $q$ and t.status not in ('approved', 'cancelled')$q$;
  me_only constant text := 't.id::text = any ($1)';
begin
  if p_kind in ('chat_enquiry', 'checklist_form') then raise exception 'There is nothing to cancel here. You can delete it.'; end if;
  select * into called from public.bin_name(p_kind, me);
  -- The payment that is cancelled itself is changed below, also when it is paid.
  perform public.bin_set('payment_orders', stop_pay, me_only || unpaid, public.bin_ids(data, 'payment_orders'));
  perform public.bin_set('service_orders', $q$status = 'stopped'$q$, me_only || $q$ and t.status not in ('paid', 'stopped')$q$, public.bin_ids(data, 'service_orders'));
  perform public.bin_set('engagement_payment_requests', $q$status = 'cancelled'$q$, me_only || not_approved, public.bin_ids(data, 'engagement_payment_requests'));

  case p_kind
    when 'quotation' then
      perform public.bin_set('quotations', $q$status = 'revoked', revoked_at = now()$q$, me_only, ids);
      perform public.bin_set('engagement_payment_requests', $q$status = 'cancelled'$q$, 't.engagement_id::text = any ($1)' || not_approved, array[me ->> 'engagement_id']);
    when 'order' then
      perform public.bin_set('service_orders', $q$status = 'stopped', paid_at = case when t.status = 'paid' then coalesce(t.paid_at, t.updated_at) else t.paid_at end$q$, me_only, ids);
    when 'project' then
      perform public.bin_set('client_engagements', $q$status = 'cancelled', updated_at = now()$q$, me_only, ids);
      perform public.bin_set('maintenance_orders', $q$status = 'cancelled'$q$, $q$t.engagement_id::text = any ($1) and t.status in ('draft', 'pending_payment')$q$, ids);
      perform public.bin_set('maintenance_subscriptions', $q$status = 'cancelled'$q$, $q$t.engagement_id::text = any ($1) and t.status in ('pending_verification', 'active', 'grace_period')$q$, ids);
      perform public.bin_set('service_orders', $q$status = 'stopped'$q$, $q$t.quotation_id in (select q.id from public.quotations q where q.engagement_id::text = any ($1)) and t.status not in ('paid', 'stopped')$q$, ids);
      perform public.bin_set('quotations', $q$status = 'revoked', revoked_at = now()$q$, $q$t.engagement_id::text = any ($1) and t.status not in ('accepted', 'revoked', 'archived')$q$, ids);
    when 'client' then
      perform public.bin_set('clients', $q$status = 'closed'$q$, me_only, ids);
      perform public.bin_set('payment_orders', stop_pay, 't.client_id::text = any ($1)' || unpaid, ids);
      for one in select e.id::text as id from public.client_engagements e where e.client_id::text = p_id and e.status in ('active', 'paused') loop perform public.bin_cancel('project', one.id); end loop;
    when 'enquiry' then
      perform public.bin_set('contact_leads', $q$pipeline_stage = 'cancelled', next_follow_up_at = null, updated_at = now()$q$, me_only, ids);
    when 'lead' then
      perform public.bin_set('outreach_leads', 'archived = true', me_only, ids);
    when 'booking' then
      perform public.bin_set('bookings', $q$status = 'Cancelled', updated_at = now()$q$, me_only, ids);
    when 'proposal' then
      perform public.bin_set('proposals', $q$status = 'Cancelled', approved_at = case when t.status = 'Approved' then coalesce(t.approved_at, t.updated_at) else t.approved_at end, updated_at = now()$q$, me_only, ids);
      perform public.bin_set('engagement_payment_requests', $q$status = 'cancelled'$q$, 't.proposal_id::text = any ($1)' || not_approved, ids);
      perform public.bin_set('client_payment_requests', $q$status = 'cancelled'$q$, 't.proposal_id::text = any ($1)' || not_approved, ids);
    when 'checklist' then
      perform public.bin_set('enterprise_checklist_invitations', $q$status = 'revoked', revoked_at = now(), updated_at = now()$q$, me_only, ids);
    when 'payment_order' then
      -- paid_at stays, so that everybody sees that the money has to go back, and that it can never be deleted later.
      perform public.bin_set('payment_orders', stop_pay || $q$, paid_at = case when t.status in ('paid', 'review') then coalesce(t.paid_at, t.updated_at) else t.paid_at end$q$, me_only, ids);
    when 'invoice' then
      perform public.bin_set('invoices', $q$status = 'Cancelled', paid_at = case when t.status = 'Paid' then coalesce(t.paid_at, t.updated_at, now()) else t.paid_at end$q$, me_only, ids);
  end case;
  return jsonb_build_object('ref', called.ref, 'title', called.title, 'money', coalesce(why = 'paid', false));
end $$;

-- Only for tests: everything goes at once, with invoices and receipts, and nothing goes into the bin.
-- Returns the files of the invoices and the numbers of the projects, so that the server can remove their files too.
create or replace function public.bin_erase_test(p_kind text, p_id text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  data jsonb; me jsonb; one record; more jsonb; called record;
  files jsonb := '[]'::jsonb; projects jsonb := case when p_kind = 'project' then jsonb_build_array(p_id) else '[]'::jsonb end; found_files jsonb; orders text[]; requests text[]; issued text[]; papers uuid[];
begin
  data := public.bin_collect(p_kind, p_id);
  me := data -> 'rows' -> (data ->> 'root') -> 0;
  if me ? 'is_fixture' and not coalesce((me ->> 'is_fixture')::boolean, false) then raise exception 'This is not marked as a test, so it cannot be deleted completely.'; end if;
  -- The same wall as on the screen, in case anything calls this function directly: a paid, invoiced
  -- or signed record is never erased, whatever it is marked as. It can only be cancelled.
  if public.bin_keep(p_kind, data) is not null then
    raise exception 'This is paid, invoiced or signed, so it cannot be deleted completely. Cancel it instead.';
  end if;
  select * into called from public.bin_name(p_kind, me);
  if p_kind = 'client' then
    for one in select e.id::text as id from public.client_engagements e where e.client_id::text = p_id loop
      more := public.bin_erase_test('project', one.id);
      projects := projects || (more -> 'projects');
      files := files || (more -> 'files');
    end loop;
    for one in select o.id::text as id from public.payment_orders o where o.client_id::text = p_id loop
      more := public.bin_erase_test('payment_order', one.id);
      files := files || (more -> 'files');
    end loop;
    data := public.bin_collect(p_kind, p_id);
  end if;
  orders := public.bin_ids(data, 'payment_orders');
  requests := public.bin_ids(data, 'engagement_payment_requests');
  select array_agg(r ->> 'issued_invoice_id') into issued from jsonb_array_elements(coalesce(data -> 'rows' -> 'invoice_preparation_requests', '[]')) r where r ->> 'issued_invoice_id' is not null;
  -- First look, then delete exactly these.
  select array_agg(x.id), jsonb_agg(x.storage_path) filter (where x.storage_path is not null) into papers, found_files from (
    select d.id, d.storage_path from public.financial_documents d
     where d.payment_order_id::text = any (orders) or d.payment_request_id::text = any (requests)
        or (p_kind = 'client' and d.client_id::text = p_id) or (p_kind = 'proposal' and d.proposal_id::text = p_id) for update) x;
  delete from public.financial_documents d where d.id = any (papers);
  files := files || coalesce(found_files, '[]'::jsonb);
  -- The lines above may have changed a row that is collected already.
  data := public.bin_collect(p_kind, p_id);
  perform public.bin_remove(p_kind, data);
  delete from public.invoices i where i.id::text = any (issued);
  return jsonb_build_object('ref', called.ref, 'title', called.title, 'files', files, 'projects', projects);
end $$;

-- The Leads Sheet does not take an enquiry or a meeting a second time when it comes back from the bin.
create or replace function public.leads_sheet_from_website()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if current_setting('lit.bin_restore', true) = 'on' then return new; end if;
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

-- The browser can call none of them. The server calls only the last five.
do $$
declare f regprocedure;
begin
  foreach f in array array['public.bin_root(text)', 'public.bin_parts(text)', 'public.bin_col(text)', 'public.bin_collect(text, text)', 'public.bin_keep(text, jsonb)', 'public.bin_keep_text(text)', 'public.bin_name(text, jsonb)', 'public.bin_remove(text, jsonb)', 'public.bin_set(text, text, text, text[])', 'public.bin_ids(jsonb, text)',
    'public.bin_check(text, text)', 'public.bin_put(text, text, text)', 'public.bin_restore(uuid)', 'public.bin_cancel(text, text)', 'public.bin_erase_test(text, text)']::regprocedure[] loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
  end loop;
  foreach f in array array['public.bin_check(text, text)', 'public.bin_put(text, text, text)', 'public.bin_restore(uuid)', 'public.bin_cancel(text, text)', 'public.bin_erase_test(text, text)']::regprocedure[] loop
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

-- The list above must know every foreign key of the live database. If one is missing, nothing of this file is applied.
-- financial_documents: an invoice always stops the deletion. payment_orders: behind an unpaid payment there is nothing.
do $$
declare missing text;
begin
  select string_agg(distinct format('%s: %s.%s', k.kind, c.conrelid::regclass, a.attname), '; ') into missing
    from unnest(array['quotation', 'order', 'project', 'client', 'enquiry', 'chat_enquiry', 'checklist_form', 'lead', 'booking', 'proposal', 'checklist', 'payment_order', 'invoice']) k(kind)
    join pg_catalog.pg_constraint c on c.contype = 'f'
    join pg_catalog.pg_class child on child.oid = c.conrelid
    join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
   where c.confrelid in (select format('public.%I', x.t)::regclass from (select public.bin_root(k.kind) as t union select p.child from public.bin_parts(k.kind) p where p.how <> 'free' and p.child <> 'payment_orders') x)
     and child.relname <> 'financial_documents'
     and child.relname not in (select p.child from public.bin_parts(k.kind) p union select public.bin_root(k.kind));
  if missing is not null then raise exception 'The bin does not know these connections yet: %', missing; end if;
end $$;
