-- Comprehensive Settings, Desktop Permissions, Notifications, Tasks,
-- Login History, Public Keys & Problem Reports (fail-closed owner RLS).

-- 1. Granular User Notification Preferences ----------------------------------
CREATE TABLE IF NOT EXISTS public.user_notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  desktop_enabled boolean NOT NULL DEFAULT true,
  web_push_enabled boolean NOT NULL DEFAULT true,
  email_enabled boolean NOT NULL DEFAULT true,
  sound_enabled boolean NOT NULL DEFAULT true,
  badge_enabled boolean NOT NULL DEFAULT true,
  ai_completion boolean NOT NULL DEFAULT true,
  scheduled_tasks boolean NOT NULL DEFAULT true,
  billing_quota boolean NOT NULL DEFAULT true,
  support_updates boolean NOT NULL DEFAULT true,
  security_alerts boolean NOT NULL DEFAULT true,
  product_updates boolean NOT NULL DEFAULT false,
  quiet_hours_enabled boolean NOT NULL DEFAULT false,
  quiet_start text NOT NULL DEFAULT '22:00' CHECK (quiet_start ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  quiet_end text NOT NULL DEFAULT '08:00' CHECK (quiet_end ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  timezone text NOT NULL DEFAULT 'Asia/Kolkata' CHECK (char_length(timezone) BETWEEN 1 AND 64),
  desktop_permission text NOT NULL DEFAULT 'default' CHECK (desktop_permission IN ('default', 'granted', 'denied')),
  web_permission text NOT NULL DEFAULT 'default' CHECK (web_permission IN ('default', 'granted', 'denied')),
  push_tokens jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_notification_preferences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_notification_prefs_owner ON public.user_notification_preferences;
CREATE POLICY user_notification_prefs_owner ON public.user_notification_preferences
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
REVOKE ALL ON public.user_notification_preferences FROM anon;

-- 2. Real-time User Notifications Inbox --------------------------------------
CREATE TABLE IF NOT EXISTS public.user_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('ai_completion', 'scheduled_tasks', 'billing_quota', 'support_updates', 'security_alerts', 'product_updates', 'system')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 140),
  body text NOT NULL CHECK (char_length(body) <= 500),
  href text CHECK (char_length(href) <= 300),
  delivered_channels text[] NOT NULL DEFAULT '{}',
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_notifications_owner_created_idx ON public.user_notifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS user_notifications_unread_idx ON public.user_notifications (user_id, created_at DESC) WHERE read_at IS NULL;

ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_notifications_owner_read ON public.user_notifications;
CREATE POLICY user_notifications_owner_read ON public.user_notifications
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS user_notifications_owner_update ON public.user_notifications;
CREATE POLICY user_notifications_owner_update ON public.user_notifications
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
REVOKE ALL ON public.user_notifications FROM anon;

-- 3. Saved & Scheduled Reusable Tasks (Settings -> Task) ----------------------
CREATE TABLE IF NOT EXISTS public.user_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
  prompt text NOT NULL CHECK (char_length(prompt) BETWEEN 1 AND 4000),
  model_id text NOT NULL DEFAULT 'opus' CHECK (model_id IN ('opus', 'cadence', 'symphony')),
  schedule text NOT NULL DEFAULT 'manual' CHECK (schedule IN ('manual', 'daily', 'weekly')),
  allow_network boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused')),
  last_run_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_tasks_owner_created_idx ON public.user_tasks (user_id, created_at DESC);
ALTER TABLE public.user_tasks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_tasks_owner ON public.user_tasks;
CREATE POLICY user_tasks_owner ON public.user_tasks
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
REVOKE ALL ON public.user_tasks FROM anon;

-- 4. Custom Assistants Enrichment (description + default_model) ---------------
ALTER TABLE public.logic_assistants
  ADD COLUMN IF NOT EXISTS description text CHECK (char_length(description) <= 300),
  ADD COLUMN IF NOT EXISTS default_model text NOT NULL DEFAULT 'opus' CHECK (default_model IN ('opus', 'cadence', 'symphony'));

-- 5. Login History Audit Ledger (owner read-only; server appends) -------------
CREATE TABLE IF NOT EXISTS public.user_login_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'email_otp' CHECK (provider IN ('google', 'github', 'email_otp', 'oauth', 'session')),
  os_name text NOT NULL DEFAULT 'Unknown OS' CHECK (char_length(os_name) <= 64),
  device_label text NOT NULL DEFAULT 'Browser' CHECK (char_length(device_label) <= 96),
  masked_ip text NOT NULL DEFAULT 'Hidden' CHECK (char_length(masked_ip) <= 64),
  city text CHECK (char_length(city) <= 80),
  is_desktop boolean NOT NULL DEFAULT false,
  user_agent_short text CHECK (char_length(user_agent_short) <= 180),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_login_history_owner_created_idx ON public.user_login_history (user_id, created_at DESC);
ALTER TABLE public.user_login_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_login_history_owner_read ON public.user_login_history;
CREATE POLICY user_login_history_owner_read ON public.user_login_history
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
REVOKE ALL ON public.user_login_history FROM anon;

-- 6. User Public Keys (SSH / API Verification / Signing PEM) ------------------
CREATE TABLE IF NOT EXISTS public.user_public_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 80),
  key_type text NOT NULL CHECK (key_type IN ('ed25519', 'rsa', 'ecdsa', 'webhook_pem')),
  public_key text NOT NULL CHECK (char_length(public_key) BETWEEN 16 AND 8192),
  fingerprint_sha256 text NOT NULL CHECK (char_length(fingerprint_sha256) BETWEEN 16 AND 128),
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_public_keys_owner_created_idx ON public.user_public_keys (user_id, created_at DESC);
ALTER TABLE public.user_public_keys ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_public_keys_owner ON public.user_public_keys;
CREATE POLICY user_public_keys_owner ON public.user_public_keys
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
REVOKE ALL ON public.user_public_keys FROM anon;

-- 7. Structured Problem Reports (User Settings -> Admin Triage Inbox) ---------
CREATE TABLE IF NOT EXISTS public.problem_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_ref text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reporter_email text,
  category text NOT NULL CHECK (category IN ('ui_dark_mode', 'ai_response', 'voice_speak', 'desktop_app', 'mcp_cli', 'billing', 'other')),
  summary text NOT NULL CHECK (char_length(summary) BETWEEN 3 AND 160),
  details text NOT NULL CHECK (char_length(details) BETWEEN 10 AND 4000),
  screenshot_path text CHECK (char_length(screenshot_path) <= 300),
  diagnostics jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'triaged', 'resolved')),
  admin_note text CHECK (char_length(admin_note) <= 2000),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS problem_reports_owner_created_idx ON public.problem_reports (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS problem_reports_status_created_idx ON public.problem_reports (status, created_at DESC);
ALTER TABLE public.problem_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS problem_reports_owner_read ON public.problem_reports;
CREATE POLICY problem_reports_owner_read ON public.problem_reports
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS problem_reports_owner_insert ON public.problem_reports;
CREATE POLICY problem_reports_owner_insert ON public.problem_reports
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
REVOKE ALL ON public.problem_reports FROM anon;
