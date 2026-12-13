-- =============================================================================
-- Cashfree payment orders, webhook inbox and email verification codes
-- =============================================================================
-- Additive migration. Legacy UPI/UTR tables and columns are left in place so
-- historic records keep resolving; no application code writes to them any more.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. payment_orders — one row per online checkout attempt
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_orders (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_reference      text NOT NULL UNIQUE CHECK (order_reference ~ '^LIT-ORD-[A-Z0-9-]{6,40}$'),
  purpose              text NOT NULL CHECK (purpose IN (
                         'consultation', 'service_starter', 'maintenance', 'agent_plan',
                         'voice_plan', 'chatbot_channel', 'healthcare_plan', 'quotation_milestone')),
  item_slug            text NOT NULL,
  item_name            text NOT NULL,
  item_options         jsonb NOT NULL DEFAULT '{}'::jsonb,
  base_paise           bigint NOT NULL CHECK (base_paise >= 0),
  gst_paise            bigint NOT NULL CHECK (gst_paise >= 0),
  total_paise          bigint NOT NULL CHECK (total_paise > 0 AND total_paise = base_paise + gst_paise),
  currency             text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),

  customer_name        text NOT NULL,
  customer_email       text NOT NULL,
  customer_phone       text NOT NULL,
  company_name         text,
  gstin                text CHECK (gstin IS NULL OR gstin ~ '^[0-9]{2}[A-Z0-9]{10}[0-9A-Z]{3}$'),
  billing              jsonb NOT NULL DEFAULT '{}'::jsonb,
  requirements         jsonb NOT NULL DEFAULT '{}'::jsonb,

  status               text NOT NULL DEFAULT 'created'
                         CHECK (status IN ('created', 'active', 'paid', 'failed', 'expired', 'review')),
  cashfree_order_id    text UNIQUE,
  cashfree_payment_id  text,
  payment_session_id   text,
  payment_method       text,
  paid_at              timestamptz,
  failure_reason       text,
  fulfilled_at         timestamptz,
  fulfilment_error     text,

  client_id            uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  booking_id           uuid,
  engagement_id        uuid,
  quotation_id         uuid,
  payment_request_id   uuid REFERENCES public.engagement_payment_requests(id) ON DELETE SET NULL,
  subscription_id      uuid,
  invoice_id           uuid,
  receipt_id           uuid,

  ip_hash              text,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_orders_status   ON public.payment_orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_orders_purpose  ON public.payment_orders(purpose, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_orders_email    ON public.payment_orders(lower(customer_email));
CREATE INDEX IF NOT EXISTS idx_payment_orders_client   ON public.payment_orders(client_id);
CREATE INDEX IF NOT EXISTS idx_payment_orders_request  ON public.payment_orders(payment_request_id);

CREATE OR REPLACE FUNCTION public.payment_orders_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_payment_orders_updated_at ON public.payment_orders;
CREATE TRIGGER trg_payment_orders_updated_at
  BEFORE UPDATE ON public.payment_orders
  FOR EACH ROW EXECUTE FUNCTION public.payment_orders_touch_updated_at();

ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_orders FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS payment_orders_service ON public.payment_orders;
CREATE POLICY payment_orders_service ON public.payment_orders
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS payment_orders_staff_select ON public.payment_orders;
CREATE POLICY payment_orders_staff_select ON public.payment_orders
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('super_admin', 'admin', 'operations', 'support', 'viewer')
    )
  );

DROP POLICY IF EXISTS payment_orders_owner_select ON public.payment_orders;
CREATE POLICY payment_orders_owner_select ON public.payment_orders
  FOR SELECT TO authenticated
  USING (lower(customer_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- ---------------------------------------------------------------------------
-- 2. cashfree_webhook_events — idempotency inbox (one row per delivery)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cashfree_webhook_events (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key          text NOT NULL UNIQUE,
  event_type         text NOT NULL,
  cashfree_order_id  text,
  payload            jsonb NOT NULL,
  processed_at       timestamptz,
  processing_error   text,
  received_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cf_webhook_order ON public.cashfree_webhook_events(cashfree_order_id);

ALTER TABLE public.cashfree_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cashfree_webhook_events FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS cf_webhook_service ON public.cashfree_webhook_events;
CREATE POLICY cf_webhook_service ON public.cashfree_webhook_events
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ---------------------------------------------------------------------------
-- 3. financial_documents can now belong to a payment order
-- ---------------------------------------------------------------------------
ALTER TABLE public.financial_documents
  ALTER COLUMN payment_request_id DROP NOT NULL;

ALTER TABLE public.financial_documents
  ADD COLUMN IF NOT EXISTS payment_order_id uuid REFERENCES public.payment_orders(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_financial_docs_order ON public.financial_documents(payment_order_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'financial_documents_owner_present'
  ) THEN
    ALTER TABLE public.financial_documents
      ADD CONSTRAINT financial_documents_owner_present
      CHECK (payment_request_id IS NOT NULL OR payment_order_id IS NOT NULL);
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 3b. payment requests can point at the engagement whose stage they pay for
-- ---------------------------------------------------------------------------
ALTER TABLE public.engagement_payment_requests
  ADD COLUMN IF NOT EXISTS engagement_id uuid REFERENCES public.client_engagements(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_payment_requests_engagement ON public.engagement_payment_requests(engagement_id);

-- ---------------------------------------------------------------------------
-- 4. email_verification_codes — app-level 6-digit signup codes
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.email_verification_codes (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email        text NOT NULL,
  purpose      text NOT NULL DEFAULT 'signup' CHECK (purpose IN ('signup', 'login')),
  code_hash    text NOT NULL CHECK (code_hash ~ '^[0-9a-f]{64}$'),
  attempts     integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  expires_at   timestamptz NOT NULL,
  verified_at  timestamptz,
  consumed_at  timestamptz,
  ip_hash      text,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_email_codes_lookup
  ON public.email_verification_codes(lower(email), purpose, created_at DESC);

ALTER TABLE public.email_verification_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_verification_codes FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS email_codes_service ON public.email_verification_codes;
CREATE POLICY email_codes_service ON public.email_verification_codes
  FOR ALL TO service_role USING (true) WITH CHECK (true);

REVOKE ALL ON public.payment_orders, public.cashfree_webhook_events, public.email_verification_codes FROM anon;
