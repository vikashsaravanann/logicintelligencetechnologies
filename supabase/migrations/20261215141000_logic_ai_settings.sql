-- Logic AI (/logic/new), unified Settings, bring-your-own provider keys and data requests.
-- Every table is owner-only under RLS. Admin reads go through the service role in admin routes.

-- 1. Conversations and messages ---------------------------------------------
CREATE TABLE IF NOT EXISTS public.logic_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'New chat' CHECK (char_length(title) <= 120),
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS logic_conversations_user_updated_idx ON public.logic_conversations (user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.logic_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.logic_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL CHECK (char_length(content) <= 40000),
  model text,
  tokens integer NOT NULL DEFAULT 0 CHECK (tokens >= 0),
  feedback smallint CHECK (feedback IN (-1, 1)),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS logic_messages_conversation_idx ON public.logic_messages (conversation_id, created_at);
CREATE INDEX IF NOT EXISTS logic_messages_feedback_idx ON public.logic_messages (feedback) WHERE feedback = -1;

-- 2. Settings ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta', 'hi')),
  appearance jsonb NOT NULL DEFAULT '{}'::jsonb,
  ai_profile jsonb NOT NULL DEFAULT '{}'::jsonb,
  capabilities jsonb NOT NULL DEFAULT '{}'::jsonb,
  notifications jsonb NOT NULL DEFAULT '{}'::jsonb,
  wellbeing jsonb NOT NULL DEFAULT '{}'::jsonb,
  code_prefs jsonb NOT NULL DEFAULT '{}'::jsonb,
  save_history boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Daily usage -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.logic_usage_daily (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day date NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Kolkata')::date),
  messages integer NOT NULL DEFAULT 0 CHECK (messages >= 0),
  byok_messages integer NOT NULL DEFAULT 0 CHECK (byok_messages >= 0),
  tokens integer NOT NULL DEFAULT 0 CHECK (tokens >= 0),
  PRIMARY KEY (user_id, day)
);

-- 4. Bring-your-own provider keys (ciphertext only) --------------------------
CREATE TABLE IF NOT EXISTS public.user_provider_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('openai', 'anthropic', 'gemini', 'nvidia', 'groq')),
  ciphertext text NOT NULL,
  last4 text NOT NULL CHECK (char_length(last4) = 4),
  status text NOT NULL DEFAULT 'untested' CHECK (status IN ('untested', 'valid', 'invalid')),
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, provider)
);

-- 5. Data requests (DPDP) ----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.data_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  type text NOT NULL CHECK (type IN ('export', 'delete_account')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'completed', 'rejected')),
  note text,
  handled_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  handled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS data_requests_status_idx ON public.data_requests (status, created_at DESC);

-- 6. Row Level Security ------------------------------------------------------
ALTER TABLE public.logic_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logic_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logic_usage_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_provider_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS logic_conversations_owner ON public.logic_conversations;
CREATE POLICY logic_conversations_owner ON public.logic_conversations
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS logic_messages_owner ON public.logic_messages;
CREATE POLICY logic_messages_owner ON public.logic_messages
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS user_settings_owner ON public.user_settings;
CREATE POLICY user_settings_owner ON public.user_settings
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- Usage is written only by the server; users may read their own counts.
DROP POLICY IF EXISTS logic_usage_owner_read ON public.logic_usage_daily;
CREATE POLICY logic_usage_owner_read ON public.logic_usage_daily
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- Provider keys: owners may list and delete their keys, but never read the ciphertext.
DROP POLICY IF EXISTS user_provider_keys_owner_read ON public.user_provider_keys;
CREATE POLICY user_provider_keys_owner_read ON public.user_provider_keys
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS user_provider_keys_owner_delete ON public.user_provider_keys;
CREATE POLICY user_provider_keys_owner_delete ON public.user_provider_keys
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
REVOKE ALL ON public.user_provider_keys FROM anon, authenticated;
GRANT SELECT (id, user_id, provider, last4, status, last_used_at, created_at, updated_at) ON public.user_provider_keys TO authenticated;
GRANT DELETE ON public.user_provider_keys TO authenticated;

-- Data requests: owners may read their own; creation goes through the server.
DROP POLICY IF EXISTS data_requests_owner_read ON public.data_requests;
CREATE POLICY data_requests_owner_read ON public.data_requests
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

REVOKE ALL ON public.logic_conversations, public.logic_messages, public.user_settings, public.logic_usage_daily, public.data_requests FROM anon;

-- 7. Usage counter (server only) ---------------------------------------------
CREATE OR REPLACE FUNCTION public.logic_increment_usage(
  p_user uuid, p_messages integer DEFAULT 0, p_byok_messages integer DEFAULT 0, p_tokens integer DEFAULT 0
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_day date := (now() AT TIME ZONE 'Asia/Kolkata')::date;
BEGIN
  INSERT INTO public.logic_usage_daily AS u (user_id, day, messages, byok_messages, tokens)
  VALUES (p_user, v_day, GREATEST(p_messages, 0), GREATEST(p_byok_messages, 0), GREATEST(p_tokens, 0))
  ON CONFLICT (user_id, day) DO UPDATE
    SET messages = u.messages + GREATEST(p_messages, 0),
        byok_messages = u.byok_messages + GREATEST(p_byok_messages, 0),
        tokens = u.tokens + GREATEST(p_tokens, 0);
  -- Usage counts are kept for 13 months (see /data-retention).
  DELETE FROM public.logic_usage_daily WHERE user_id = p_user AND day < v_day - INTERVAL '13 months';
END;
$$;
REVOKE ALL ON FUNCTION public.logic_increment_usage(uuid, integer, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.logic_increment_usage(uuid, integer, integer, integer) TO service_role;

-- 8. Models available to each stored key (filled when the key is tested).
ALTER TABLE public.user_provider_keys ADD COLUMN IF NOT EXISTS models text[] NOT NULL DEFAULT '{}';
GRANT SELECT (models) ON public.user_provider_keys TO authenticated;
