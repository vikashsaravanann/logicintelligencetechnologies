-- ============================================================================
-- LIT API Gateway: Rate Cards, Prepaid Credit Wallets & Atomic Ledger RPCs
-- Strictly additive, integer minor units (paise / micro-USD), fail-closed RLS.
-- Reconciles cleanly with existing logic_api_keys & subscription quotas.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.api_rate_cards (
  id text PRIMARY KEY,
  api_id text NOT NULL UNIQUE,
  display_name text NOT NULL,
  upstream_groq_model text NOT NULL,
  context_window integer NOT NULL DEFAULT 131072,
  groq_base_input_micro_usd_1m bigint NOT NULL CHECK (groq_base_input_micro_usd_1m >= 0),
  groq_base_cached_micro_usd_1m bigint NOT NULL CHECK (groq_base_cached_micro_usd_1m >= 0),
  groq_base_output_micro_usd_1m bigint NOT NULL CHECK (groq_base_output_micro_usd_1m >= 0),
  retail_input_micro_usd_1m bigint NOT NULL CHECK (retail_input_micro_usd_1m >= 0),
  retail_cached_micro_usd_1m bigint NOT NULL CHECK (retail_cached_micro_usd_1m >= 0),
  retail_output_micro_usd_1m bigint NOT NULL CHECK (retail_output_micro_usd_1m >= 0),
  retail_input_paise_1m bigint NOT NULL CHECK (retail_input_paise_1m >= 0),
  retail_cached_paise_1m bigint NOT NULL CHECK (retail_cached_paise_1m >= 0),
  retail_output_paise_1m bigint NOT NULL CHECK (retail_output_paise_1m >= 0),
  batch_discount_bps integer NOT NULL DEFAULT 4000 CHECK (batch_discount_bps BETWEEN 0 AND 9000),
  fx_paise_per_usd integer NOT NULL DEFAULT 9239 CHECK (fx_paise_per_usd > 0),
  version integer NOT NULL DEFAULT 1,
  active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.api_rate_cards (
  id, api_id, display_name, upstream_groq_model, context_window,
  groq_base_input_micro_usd_1m, groq_base_cached_micro_usd_1m, groq_base_output_micro_usd_1m,
  retail_input_micro_usd_1m, retail_cached_micro_usd_1m, retail_output_micro_usd_1m,
  retail_input_paise_1m, retail_cached_paise_1m, retail_output_paise_1m,
  batch_discount_bps, fx_paise_per_usd, version, active
)
VALUES
  ('opus', 'logic-opus-0.1', 'Logic Opus 0.1', 'openai/gpt-oss-20b', 131072,
   170000, 85000, 360000, 450000, 220000, 950000, 4200, 2000, 8800, 4000, 9239, 1, true),
  ('cadence', 'logic-cadence-0.1', 'Logic Cadence 0.1', 'openai/gpt-oss-120b', 131072,
   330000, 165000, 710000, 850000, 420000, 2100000, 7900, 3900, 19400, 4000, 9239, 1, true),
  ('symphony', 'logic-symphony-0.1', 'Logic Symphony 0.1', 'openai/gpt-oss-120b', 131072,
   330000, 165000, 710000, 1200000, 600000, 3200000, 11100, 5500, 29600, 4000, 9239, 1, true)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.credit_wallets (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  prepaid_balance_paise bigint NOT NULL DEFAULT 0 CHECK (prepaid_balance_paise >= 0),
  promo_balance_paise bigint NOT NULL DEFAULT 0 CHECK (promo_balance_paise >= 0),
  reserved_paise bigint NOT NULL DEFAULT 0 CHECK (reserved_paise >= 0),
  advisory_alert_paise bigint,
  hard_monthly_limit_paise bigint,
  auto_reload_enabled boolean NOT NULL DEFAULT false,
  auto_reload_threshold_paise bigint,
  auto_reload_amount_paise bigint,
  auto_reload_monthly_cap_paise bigint,
  currency text NOT NULL DEFAULT 'INR' CHECK (currency IN ('INR', 'USD')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.credit_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  idempotency_key text NOT NULL UNIQUE,
  model_id text,
  reserved_paise bigint NOT NULL CHECK (reserved_paise >= 0),
  settled_paise bigint CHECK (settled_paise IS NULL OR settled_paise >= 0),
  status text NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'settled', 'released', 'expired')),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '15 minutes'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_credit_reservations_user_status
  ON public.credit_reservations (user_id, status, expires_at);

CREATE TABLE IF NOT EXISTS public.credit_ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reservation_id uuid REFERENCES public.credit_reservations(id) ON DELETE SET NULL,
  idempotency_key text NOT NULL UNIQUE,
  entry_type text NOT NULL CHECK (entry_type IN ('topup', 'promo_grant', 'usage_debit', 'refund', 'adjustment')),
  bucket text NOT NULL CHECK (bucket IN ('prepaid', 'promo')),
  amount_paise bigint NOT NULL,
  balance_after_paise bigint NOT NULL CHECK (balance_after_paise >= 0),
  description text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_credit_ledger_entries_user_created
  ON public.credit_ledger_entries (user_id, created_at DESC);

ALTER TABLE public.api_rate_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_ledger_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "api_rate_cards_read_active" ON public.api_rate_cards;
CREATE POLICY "api_rate_cards_read_active" ON public.api_rate_cards
  FOR SELECT USING (active = true);

DROP POLICY IF EXISTS "credit_wallets_owner_read" ON public.credit_wallets;
CREATE POLICY "credit_wallets_owner_read" ON public.credit_wallets
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "credit_reservations_owner_read" ON public.credit_reservations;
CREATE POLICY "credit_reservations_owner_read" ON public.credit_reservations
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "credit_ledger_entries_owner_read" ON public.credit_ledger_entries;
CREATE POLICY "credit_ledger_entries_owner_read" ON public.credit_ledger_entries
  FOR SELECT USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.reserve_credits(
  p_user_id uuid,
  p_idempotency_key text,
  p_amount_paise bigint,
  p_model_id text DEFAULT NULL
)
RETURNS TABLE (
  ok boolean,
  reservation_id uuid,
  available_paise bigint,
  error_code text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.credit_reservations%ROWTYPE;
  v_wallet public.credit_wallets%ROWTYPE;
  v_available bigint;
  v_new_id uuid;
BEGIN
  IF p_amount_paise < 0 THEN
    RETURN QUERY SELECT false, NULL::uuid, 0::bigint, 'INVALID_AMOUNT'::text;
    RETURN;
  END IF;

  SELECT * INTO v_existing
  FROM public.credit_reservations
  WHERE idempotency_key = p_idempotency_key;

  IF FOUND THEN
    SELECT * INTO v_wallet FROM public.credit_wallets WHERE user_id = p_user_id;
    v_available := COALESCE(v_wallet.prepaid_balance_paise + v_wallet.promo_balance_paise - v_wallet.reserved_paise, 0);
    RETURN QUERY SELECT true, v_existing.id, v_available, NULL::text;
    RETURN;
  END IF;

  INSERT INTO public.credit_wallets (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_wallet
  FROM public.credit_wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  v_available := (v_wallet.prepaid_balance_paise + v_wallet.promo_balance_paise) - v_wallet.reserved_paise;
  IF v_available < p_amount_paise THEN
    RETURN QUERY SELECT false, NULL::uuid, v_available, 'INSUFFICIENT_CREDITS'::text;
    RETURN;
  END IF;

  UPDATE public.credit_wallets
  SET reserved_paise = reserved_paise + p_amount_paise,
      updated_at = now()
  WHERE user_id = p_user_id;

  INSERT INTO public.credit_reservations (user_id, idempotency_key, model_id, reserved_paise, status)
  VALUES (p_user_id, p_idempotency_key, p_model_id, p_amount_paise, 'reserved')
  RETURNING id INTO v_new_id;

  RETURN QUERY SELECT true, v_new_id, (v_available - p_amount_paise), NULL::text;
END;
$$;

CREATE OR REPLACE FUNCTION public.settle_or_release_reservation(
  p_reservation_id uuid,
  p_actual_paise bigint,
  p_release_only boolean DEFAULT false,
  p_description text DEFAULT 'API usage settlement'
)
RETURNS TABLE (
  ok boolean,
  settled_paise bigint,
  remaining_paise bigint,
  error_code text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_res public.credit_reservations%ROWTYPE;
  v_wallet public.credit_wallets%ROWTYPE;
  v_debit bigint;
  v_promo_debit bigint;
  v_prepaid_debit bigint;
  v_new_total bigint;
BEGIN
  IF p_actual_paise < 0 THEN
    RETURN QUERY SELECT false, 0::bigint, 0::bigint, 'INVALID_AMOUNT'::text;
    RETURN;
  END IF;

  SELECT * INTO v_res
  FROM public.credit_reservations
  WHERE id = p_reservation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0::bigint, 0::bigint, 'NOT_FOUND'::text;
    RETURN;
  END IF;

  SELECT * INTO v_wallet
  FROM public.credit_wallets
  WHERE user_id = v_res.user_id
  FOR UPDATE;

  IF v_res.status <> 'reserved' THEN
    v_new_total := (v_wallet.prepaid_balance_paise + v_wallet.promo_balance_paise) - v_wallet.reserved_paise;
    RETURN QUERY SELECT true, COALESCE(v_res.settled_paise, 0), v_new_total, NULL::text;
    RETURN;
  END IF;

  IF p_release_only OR p_actual_paise = 0 THEN
    UPDATE public.credit_wallets
    SET reserved_paise = GREATEST(0, reserved_paise - v_res.reserved_paise),
        updated_at = now()
    WHERE user_id = v_res.user_id;

    UPDATE public.credit_reservations
    SET status = 'released', settled_paise = 0, updated_at = now()
    WHERE id = v_res.id;

    v_new_total := (v_wallet.prepaid_balance_paise + v_wallet.promo_balance_paise) - GREATEST(0, v_wallet.reserved_paise - v_res.reserved_paise);
    RETURN QUERY SELECT true, 0::bigint, v_new_total, NULL::text;
    RETURN;
  END IF;

  v_debit := LEAST(p_actual_paise, v_wallet.prepaid_balance_paise + v_wallet.promo_balance_paise);
  v_promo_debit := LEAST(v_wallet.promo_balance_paise, v_debit);
  v_prepaid_debit := v_debit - v_promo_debit;

  UPDATE public.credit_wallets
  SET promo_balance_paise = promo_balance_paise - v_promo_debit,
      prepaid_balance_paise = prepaid_balance_paise - v_prepaid_debit,
      reserved_paise = GREATEST(0, reserved_paise - v_res.reserved_paise),
      updated_at = now()
  WHERE user_id = v_res.user_id
  RETURNING (prepaid_balance_paise + promo_balance_paise - reserved_paise) INTO v_new_total;

  UPDATE public.credit_reservations
  SET status = 'settled', settled_paise = v_debit, updated_at = now()
  WHERE id = v_res.id;

  IF v_promo_debit > 0 THEN
    INSERT INTO public.credit_ledger_entries (
      user_id, reservation_id, idempotency_key, entry_type, bucket, amount_paise, balance_after_paise, description
    ) VALUES (
      v_res.user_id, v_res.id, v_res.idempotency_key || ':promo', 'usage_debit', 'promo', -v_promo_debit, v_new_total, p_description
    ) ON CONFLICT (idempotency_key) DO NOTHING;
  END IF;

  IF v_prepaid_debit > 0 THEN
    INSERT INTO public.credit_ledger_entries (
      user_id, reservation_id, idempotency_key, entry_type, bucket, amount_paise, balance_after_paise, description
    ) VALUES (
      v_res.user_id, v_res.id, v_res.idempotency_key || ':prepaid', 'usage_debit', 'prepaid', -v_prepaid_debit, v_new_total, p_description
    ) ON CONFLICT (idempotency_key) DO NOTHING;
  END IF;

  RETURN QUERY SELECT true, v_debit, v_new_total, NULL::text;
END;
$$;
