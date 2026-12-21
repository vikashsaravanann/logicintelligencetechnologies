-- Logic Console prepaid wallet: Cashfree top-ups credit the wallet exactly once.

-- 1. Allow wallet top-up orders --------------------------------------------
ALTER TABLE public.payment_orders DROP CONSTRAINT IF EXISTS payment_orders_purpose_check;
ALTER TABLE public.payment_orders ADD CONSTRAINT payment_orders_purpose_check CHECK (purpose IN (
  'consultation', 'service_starter', 'maintenance', 'agent_plan',
  'voice_plan', 'chatbot_channel', 'healthcare_plan', 'quotation_milestone',
  'project_enquiry', 'logic_plan', 'wallet_topup'));

-- 2. Credit a paid top-up (idempotent on p_idempotency_key) -----------------
CREATE OR REPLACE FUNCTION public.credit_wallet_topup(
  p_user_id uuid,
  p_amount_paise bigint,
  p_idempotency_key text,
  p_description text DEFAULT 'Wallet top-up',
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS TABLE (ok boolean, credited boolean, balance_paise bigint, error_code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet public.credit_wallets%ROWTYPE;
  v_new_total bigint;
BEGIN
  IF p_amount_paise IS NULL OR p_amount_paise <= 0 THEN
    RETURN QUERY SELECT false, false, 0::bigint, 'INVALID_AMOUNT'::text;
    RETURN;
  END IF;

  INSERT INTO public.credit_wallets (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO v_wallet FROM public.credit_wallets WHERE user_id = p_user_id FOR UPDATE;

  -- Already credited for this payment: report the balance, change nothing.
  IF EXISTS (SELECT 1 FROM public.credit_ledger_entries WHERE idempotency_key = p_idempotency_key) THEN
    RETURN QUERY SELECT true, false,
      (v_wallet.prepaid_balance_paise + v_wallet.promo_balance_paise - v_wallet.reserved_paise), NULL::text;
    RETURN;
  END IF;

  UPDATE public.credit_wallets
     SET prepaid_balance_paise = prepaid_balance_paise + p_amount_paise,
         updated_at = now()
   WHERE user_id = p_user_id
  RETURNING (prepaid_balance_paise + promo_balance_paise - reserved_paise) INTO v_new_total;

  INSERT INTO public.credit_ledger_entries
    (user_id, idempotency_key, entry_type, bucket, amount_paise, balance_after_paise, description, metadata)
  VALUES
    (p_user_id, p_idempotency_key, 'topup', 'prepaid', p_amount_paise, GREATEST(v_new_total, 0), p_description, COALESCE(p_metadata, '{}'::jsonb));

  RETURN QUERY SELECT true, true, v_new_total, NULL::text;
END;
$$;

-- 3. Money functions are server-only (service role). By default PUBLIC could
--    execute these SECURITY DEFINER functions with any user id.
REVOKE ALL ON FUNCTION public.credit_wallet_topup(uuid, bigint, text, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.credit_wallet_topup(uuid, bigint, text, text, jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.reserve_credits(uuid, text, bigint, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_credits(uuid, text, bigint, text) TO service_role;

REVOKE ALL ON FUNCTION public.settle_or_release_reservation(uuid, bigint, boolean, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_or_release_reservation(uuid, bigint, boolean, text) TO service_role;

-- 4. Release holds left behind by API calls that crashed (past expires_at) ---
CREATE OR REPLACE FUNCTION public.expire_stale_credit_reservations()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_res record;
  v_count integer := 0;
BEGIN
  FOR v_res IN
    SELECT id, user_id, reserved_paise FROM public.credit_reservations
     WHERE status = 'reserved' AND expires_at < now()
     ORDER BY expires_at
     LIMIT 500
     FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.credit_wallets
       SET reserved_paise = GREATEST(0, reserved_paise - v_res.reserved_paise), updated_at = now()
     WHERE user_id = v_res.user_id;
    UPDATE public.credit_reservations SET status = 'expired', updated_at = now() WHERE id = v_res.id;
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.expire_stale_credit_reservations() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_stale_credit_reservations() TO service_role;
