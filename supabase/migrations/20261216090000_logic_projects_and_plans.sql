-- Logic Super Intelligence: chat projects (folders with their own instructions)
-- and paid plans (Plus / Pro / Max) bought through Cashfree.
-- Owner-only under RLS; the app's server routes use the service role scoped to the signed-in user.

-- 1. Projects ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.logic_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 300),
  instructions text NOT NULL DEFAULT '' CHECK (char_length(instructions) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS logic_projects_user_idx ON public.logic_projects (user_id, updated_at DESC);

ALTER TABLE public.logic_conversations
  ADD COLUMN IF NOT EXISTS project_id uuid REFERENCES public.logic_projects(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS logic_conversations_project_idx ON public.logic_conversations (project_id) WHERE project_id IS NOT NULL;

ALTER TABLE public.logic_projects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS logic_projects_owner ON public.logic_projects;
CREATE POLICY logic_projects_owner ON public.logic_projects
  FOR ALL TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- 2. Plans ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.logic_plan_subscriptions (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id text NOT NULL CHECK (plan_id IN ('plus', 'pro', 'max')),
  current_period_end timestamptz NOT NULL,
  last_order_id uuid REFERENCES public.payment_orders(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.logic_plan_subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS logic_plan_subscriptions_owner_read ON public.logic_plan_subscriptions;
CREATE POLICY logic_plan_subscriptions_owner_read ON public.logic_plan_subscriptions
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
-- Writes only from the payment fulfilment code (service role).

-- 3. Allow plan purchases in payment orders ----------------------------------
ALTER TABLE public.payment_orders DROP CONSTRAINT IF EXISTS payment_orders_purpose_check;
ALTER TABLE public.payment_orders ADD CONSTRAINT payment_orders_purpose_check CHECK (purpose IN (
  'consultation', 'service_starter', 'maintenance', 'agent_plan',
  'voice_plan', 'chatbot_channel', 'healthcare_plan', 'quotation_milestone',
  'project_enquiry', 'logic_plan'));
