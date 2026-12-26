-- Removes what never ran: the outreach system of September and October 2026
-- (campaigns, country approvals, send gates, lead engine), the n8n command
-- centre, the AI visibility probes that n8n was meant to fill, the enquiry
-- workflow for n8n, the social-media publisher and the PDF job queue.
--
-- Checked on 27 December 2026: every table was empty, except for rules and seeds
-- that stand in the older migrations, 16 test logs, and three old n8n settings.
-- The stop list (email_suppressions) stays and is now the only one.
-- Apply after the code that no longer reads these tables is live.

-- 1. Signing a contract and submitting the onboarding form no longer write a
--    note for n8n. Everything else in the two functions is unchanged.
create or replace function public.consume_onboarding_session(p_token_hash text, p_intake jsonb, p_ip_hash text)
returns jsonb language plpgsql set search_path to 'public' as $function$
DECLARE
  s public.onboarding_sessions%ROWTYPE;
BEGIN
  IF p_token_hash !~ '^[0-9a-f]{64}$' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid');
  END IF;
  SELECT * INTO s FROM public.onboarding_sessions WHERE token_hash = p_token_hash FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'reason', 'invalid'); END IF;
  IF s.revoked_at IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'revoked'); END IF;
  IF s.consumed_at IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'consumed'); END IF;
  IF s.expires_at < now() THEN RETURN jsonb_build_object('ok', false, 'reason', 'expired'); END IF;

  INSERT INTO public.onboarding_submissions (user_id, session_id, client_id, project_id, intake, status, ip_hash, answers_json)
  VALUES (NULL, s.id, s.client_id, s.project_id, p_intake, 'Submitted', p_ip_hash, p_intake);

  UPDATE public.onboarding_sessions SET consumed_at = now() WHERE id = s.id;

  IF s.project_id IS NOT NULL THEN
    UPDATE public.projects SET lifecycle_status = 'onboarding_received' WHERE id = s.project_id;
  END IF;

  RETURN jsonb_build_object('ok', true, 'session_id', s.id, 'client_id', s.client_id, 'project_id', s.project_id);
END $function$;

create or replace function public.record_contract_signature(p_contract uuid, p_sha256 text, p_signatory_name text, p_signatory_email text, p_storage_path text, p_provenance text, p_actor uuid, p_actor_email text, p_request_id text)
returns jsonb language plpgsql set search_path to 'public' as $function$
DECLARE
  rec public.client_contracts%ROWTYPE;
BEGIN
  IF p_sha256 !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Invalid signature hash' USING ERRCODE = '22023';
  END IF;
  IF p_provenance NOT IN ('manual_upload','provider') THEN
    RAISE EXCEPTION 'Invalid provenance' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO rec FROM public.client_contracts WHERE id = p_contract FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_found'); END IF;

  IF rec.status = 'signed' THEN
    -- Idempotent only for the same document hash; a different hash is a conflict.
    IF rec.signed_sha256 = p_sha256 THEN
      RETURN jsonb_build_object('ok', true, 'reason', 'already_signed');
    END IF;
    RETURN jsonb_build_object('ok', false, 'reason', 'already_signed_other_hash');
  END IF;

  UPDATE public.client_contracts
     SET status = 'signed', provenance = p_provenance,
         signatory_name = p_signatory_name, signatory_email = p_signatory_email,
         signed_at = now(), signed_sha256 = p_sha256, signed_storage_path = p_storage_path
   WHERE id = p_contract;

  INSERT INTO public.admin_audit_log
    (actor_user_id, actor_email, actor_role, action, capability, target_type, target_id, outcome, request_id, metadata)
  VALUES
    (p_actor, p_actor_email, NULL, 'contract.record_signature', 'contracts.record_signature',
     'contract', p_contract::text, 'succeeded', p_request_id,
     jsonb_build_object('provenance', p_provenance, 'sha256', p_sha256));

  RETURN jsonb_build_object('ok', true, 'reason', 'signed');
END $function$;

-- 2. Tables. Without "cascade": if anything still depended on one of them, this would stop.
drop trigger if exists trg_sync_email_to_lead_suppression on public.email_suppressions;
drop function if exists public.claim_render_job(), public.recompute_visibility_gaps(jsonb);

drop table if exists
  -- outreach and lead engine
  public.outreach_delivery_events, public.outreach_eligibility_decisions, public.outreach_policy_approvals,
  public.outreach_policy_rules, public.outreach_consent_evidence, public.outreach_sequence_steps,
  public.lead_activity_events, public.outreach_enrollments, public.outreach_campaigns,
  public.lead_outreach_replies, public.lead_outreach_followups, public.lead_outreach_events, public.lead_outreach_messages, public.lead_outreach,
  public.lead_audit_events, public.lead_enrichment_jobs, public.lead_media, public.lead_opportunities, public.lead_scores,
  public.lead_suppressions, public.lead_technical_audits, public.lead_websites, public.lead_contacts,
  public.lead_businesses, public.lead_import_batches, public.lead_sources, public.lead_jurisdictions,
  -- n8n command centre
  public.automation_approval_decisions, public.automation_approval_requests, public.automation_executions_projection,
  public.automation_schedules, public.automation_registry, public.automation_events,
  public.edge_cache_observations, public.edge_invalidation_requests, public.ops_audit_events, public.platform_settings,
  -- enquiry workflow for n8n
  public.customer_enquiry_approvals, public.customer_enquiry_messages, public.customer_enquiry_threads,
  public.enquiry_approvals, public.enquiry_messages, public.enquiry_threads,
  -- AI visibility probes
  public.content_suggestions, public.content_assets, public.visibility_gaps, public.visibility_checks, public.mention_checks,
  public.citation_targets, public.competitors, public.target_queries, public.tracked_entities,
  -- social-media publisher
  public.cms_posts, public.omni_post_variants, public.omni_publish_jobs, public.omni_posts,
  public.omni_channel_credentials, public.omni_engagement_events,
  -- PDF job queue
  public.document_render_jobs;

-- 3. Functions and types that only those tables used.
drop function if exists
  public.sync_email_suppression_to_lead(), public.sync_lead_suppression_to_email(), public.lead_cancel_followups_on_reply(),
  public.lead_enforce_outreach_gates(), public.lead_enforce_outreach_message_gate(), public.lead_outreach_replies_guard(),
  public.outreach_enforce_enrollment_gate(), public.outreach_compute_rule_key(), public.lead_set_updated_at(),
  public.audit_enquiry_approval(), public.touch_customer_enquiry_updated_at();

do $$
declare t text;
begin
  foreach t in array array['contact_type','enrichment_type','job_status','jurisdiction_outreach_status','lead_priority','lead_status','opportunity_type',
    'outreach_channel','outreach_event_type','outreach_followup_status','outreach_message_status','outreach_reply_category','outreach_status','suppression_reason','verification_status'] loop
    begin
      execute format('drop type if exists public.%I', t);
    exception when dependent_objects_still_exist then null; -- used by another table: keep it
    end;
  end loop;
end $$;

-- 4. The service stays in the price catalogue, without the name of the tool.
update public.quotation_services_catalog set title = 'Workflow Automation & Integration Orchestration', updated_at = now()
 where code = 'IN-06' and title like 'n8n %';
