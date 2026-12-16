-- Logic Super Intelligence Developer Ecosystem + Beta Waitlist & OAuth 2.1 / MCP / Usage Metering

-- 1. Beta Requests Table (tracks mobile app, connectors, API & feature beta demand)
CREATE TABLE IF NOT EXISTS public.beta_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  feature_slug text NOT NULL CHECK (char_length(feature_slug) BETWEEN 1 AND 80),
  feature_name text NOT NULL CHECK (char_length(feature_name) BETWEEN 1 AND 160),
  name text CHECK (name IS NULL OR char_length(name) <= 120),
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
  organization text CHECK (organization IS NULL OR char_length(organization) <= 160),
  use_case text CHECK (use_case IS NULL OR char_length(use_case) <= 1000),
  platform text CHECK (platform IS NULL OR char_length(platform) <= 60),
  source_page text CHECK (source_page IS NULL OR char_length(source_page) <= 200),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'invited', 'onboarded', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS beta_requests_email_feature_uidx
  ON public.beta_requests (lower(email), feature_slug);
CREATE INDEX IF NOT EXISTS beta_requests_feature_created_idx
  ON public.beta_requests (feature_slug, created_at DESC);

ALTER TABLE public.beta_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "beta_requests owner read" ON public.beta_requests;
CREATE POLICY "beta_requests owner read"
  ON public.beta_requests FOR SELECT
  USING (auth.uid() = user_id);

-- 2. Extend logic_api_keys with scoped permissions, expiration, and metadata
ALTER TABLE public.logic_api_keys
  ADD COLUMN IF NOT EXISTS scopes text[] NOT NULL DEFAULT ARRAY['messages', 'mcp:read', 'files'],
  ADD COLUMN IF NOT EXISTS expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS source_label text DEFAULT 'console';

CREATE INDEX IF NOT EXISTS logic_api_keys_user_created_idx
  ON public.logic_api_keys (user_id, created_at DESC);

-- 3. OAuth 2.1 Clients, Auth Codes (PKCE S256) & Rotating Tokens for MCP Connectors
CREATE TABLE IF NOT EXISTS public.oauth_clients (
  client_id text PRIMARY KEY,
  client_name text NOT NULL,
  redirect_uris text[] NOT NULL DEFAULT ARRAY[]::text[],
  grant_types text[] NOT NULL DEFAULT ARRAY['authorization_code', 'refresh_token'],
  scope text NOT NULL DEFAULT 'mcp:read mcp:ask',
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.oauth_clients ENABLE ROW LEVEL SECURITY;
-- Service role only for DCR registration & OAuth runtime lookups

CREATE TABLE IF NOT EXISTS public.oauth_auth_codes (
  code_hash text PRIMARY KEY,
  client_id text NOT NULL REFERENCES public.oauth_clients(client_id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  redirect_uri text NOT NULL,
  code_challenge text NOT NULL,
  code_challenge_method text NOT NULL DEFAULT 'S256' CHECK (code_challenge_method = 'S256'),
  resource text,
  scopes text[] NOT NULL DEFAULT ARRAY['mcp:read', 'mcp:ask'],
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.oauth_auth_codes ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.oauth_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE,
  refresh_token_hash text UNIQUE,
  client_id text NOT NULL REFERENCES public.oauth_clients(client_id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource text,
  scopes text[] NOT NULL DEFAULT ARRAY['mcp:read', 'mcp:ask'],
  expires_at timestamptz NOT NULL,
  refresh_expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS oauth_tokens_user_idx ON public.oauth_tokens (user_id, created_at DESC);
ALTER TABLE public.oauth_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "oauth_tokens owner read" ON public.oauth_tokens;
CREATE POLICY "oauth_tokens owner read"
  ON public.oauth_tokens FOR SELECT
  USING (auth.uid() = user_id);

-- 4. API & MCP Usage Logs for Developer Console Telemetry & Auditing
CREATE TABLE IF NOT EXISTS public.api_usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  api_key_id uuid REFERENCES public.logic_api_keys(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'api' CHECK (source IN ('web', 'cli', 'mcp', 'api')),
  model text NOT NULL DEFAULT 'logic-opus-0.1',
  endpoint text,
  input_tokens integer NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
  output_tokens integer NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
  latency_ms integer NOT NULL DEFAULT 0 CHECK (latency_ms >= 0),
  status_code integer NOT NULL DEFAULT 200,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS api_usage_logs_user_created_idx
  ON public.api_usage_logs (user_id, created_at DESC);

ALTER TABLE public.api_usage_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "api_usage_logs owner read" ON public.api_usage_logs;
CREATE POLICY "api_usage_logs owner read"
  ON public.api_usage_logs FOR SELECT
  USING (auth.uid() = user_id);
