-- Infrastructure hardening: composite indexes, BRIN time-series partitioning-grade
-- indexing on high-append tables, and atomic quota check-and-bump RPC.

-- 1. Composite indexes for hot operational queries ---------------------------------
CREATE INDEX IF NOT EXISTS email_outbox_due_idx
  ON public.email_outbox (status, next_attempt_at)
  WHERE status IN ('pending', 'queued', 'retrying');

CREATE INDEX IF NOT EXISTS payment_orders_email_status_idx
  ON public.payment_orders (lower(customer_email), status, created_at DESC);

CREATE INDEX IF NOT EXISTS automation_events_status_created_idx
  ON public.automation_events (status, created_at DESC);

CREATE INDEX IF NOT EXISTS logic_conversations_user_updated_idx
  ON public.logic_conversations (user_id, updated_at DESC)
  WHERE archived = false;

CREATE INDEX IF NOT EXISTS conversation_messages_thread_created_idx
  ON public.conversation_messages (thread_id, created_at);

-- 2. BRIN time-series indexes on high-append tables --------------------------------
-- BRIN delivers partition-like range scan performance at ~1% of B-tree index size
-- without breaking existing foreign-key references or RLS policies.
CREATE INDEX IF NOT EXISTS quotation_audit_logs_created_brin_idx
  ON public.quotation_audit_logs USING brin (created_at);

CREATE INDEX IF NOT EXISTS email_admin_audit_created_brin_idx
  ON public.email_admin_audit USING brin (created_at);

CREATE INDEX IF NOT EXISTS email_outbox_created_brin_idx
  ON public.email_outbox USING brin (created_at);

CREATE INDEX IF NOT EXISTS automation_events_created_brin_idx
  ON public.automation_events USING brin (created_at);

CREATE INDEX IF NOT EXISTS logic_messages_created_brin_idx
  ON public.logic_messages USING brin (created_at);

-- 3. Atomic Logic quota check-and-increment RPC (prevents concurrent race bypass) --
CREATE OR REPLACE FUNCTION public.logic_check_and_consume_quota(
  p_user uuid,
  p_session_hours integer,
  p_session_limit integer,
  p_week_limit integer,
  p_week_start date,
  p_today date
)
RETURNS TABLE (
  allowed boolean,
  blocked_kind text,
  resets_at timestamptz,
  session_used integer,
  week_used integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_win_start timestamptz;
  v_win_count integer;
  v_week_count integer;
  v_week_reset timestamptz;
  v_now timestamptz := now();
BEGIN
  -- Serialize concurrent quota checks for this user inside the transaction.
  PERFORM pg_advisory_xact_lock(hashtext(p_user::text));

  SELECT COALESCE(SUM(messages), 0)::integer
    INTO v_week_count
    FROM public.logic_usage_daily
   WHERE user_id = p_user AND day >= p_week_start;

  v_week_reset := ((p_week_start + 7)::timestamp AT TIME ZONE 'Asia/Kolkata');

  IF v_week_count >= p_week_limit THEN
    RETURN QUERY SELECT false, 'week'::text, v_week_reset, 0, v_week_count;
    RETURN;
  END IF;

  SELECT window_started_at, window_count
    INTO v_win_start, v_win_count
    FROM public.logic_usage_windows
   WHERE user_id = p_user
   FOR UPDATE;

  IF NOT FOUND OR v_now >= v_win_start + make_interval(hours => p_session_hours) THEN
    v_win_start := v_now;
    v_win_count := 0;
  END IF;

  IF v_win_count >= p_session_limit THEN
    RETURN QUERY SELECT false, 'session'::text, v_win_start + make_interval(hours => p_session_hours), v_win_count, v_week_count;
    RETURN;
  END IF;

  INSERT INTO public.logic_usage_windows (user_id, window_started_at, window_count, updated_at)
  VALUES (p_user, v_win_start, v_win_count + 1, v_now)
  ON CONFLICT (user_id) DO UPDATE SET
    window_started_at = EXCLUDED.window_started_at,
    window_count = EXCLUDED.window_count,
    updated_at = v_now;

  INSERT INTO public.logic_usage_daily (user_id, day, messages, byok_messages, tokens)
  VALUES (p_user, p_today, 1, 0, 0)
  ON CONFLICT (user_id, day) DO UPDATE SET
    messages = public.logic_usage_daily.messages + 1;

  RETURN QUERY SELECT true, NULL::text, v_win_start + make_interval(hours => p_session_hours), v_win_count + 1, v_week_count + 1;
END;
$$;

REVOKE ALL ON FUNCTION public.logic_check_and_consume_quota(uuid, integer, integer, integer, date, date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.logic_check_and_consume_quota(uuid, integer, integer, integer, date, date) TO service_role;
