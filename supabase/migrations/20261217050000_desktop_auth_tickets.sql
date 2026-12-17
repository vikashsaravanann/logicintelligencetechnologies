-- Single-use 60-second hashed ticket table for RFC 8252 Desktop OAuth handoff
CREATE TABLE IF NOT EXISTS public.desktop_auth_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_hash text UNIQUE NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'oauth',
  access_token text NOT NULL,
  refresh_token text NOT NULL,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_desktop_auth_tickets_expires
  ON public.desktop_auth_tickets (expires_at);

ALTER TABLE public.desktop_auth_tickets ENABLE ROW LEVEL SECURITY;

-- Service-role only: zero direct access from anon or authenticated browser clients
REVOKE ALL ON TABLE public.desktop_auth_tickets FROM anon, authenticated;
