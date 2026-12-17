-- Flagship Cross-Platform Notifications, Lock-Screen Privacy & Quota Reset Reminders
-- Safe & idempotent on re-run

ALTER TABLE public.user_notification_preferences
  ADD COLUMN IF NOT EXISTS hide_lockscreen_preview boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.user_push_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('web_push', 'fcm_android', 'apns_ios', 'tauri_desktop')),
  endpoint_or_token text NOT NULL,
  subscription_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  device_label text,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, endpoint_or_token)
);

CREATE INDEX IF NOT EXISTS idx_user_push_tokens_user_id
  ON public.user_push_tokens(user_id);

ALTER TABLE public.user_push_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage their own push tokens" ON public.user_push_tokens;
CREATE POLICY "Users manage their own push tokens"
  ON public.user_push_tokens
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.quota_reset_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resets_at timestamptz NOT NULL,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, resets_at)
);

CREATE INDEX IF NOT EXISTS idx_quota_reset_reminders_due
  ON public.quota_reset_reminders(resets_at)
  WHERE sent_at IS NULL;

ALTER TABLE public.quota_reset_reminders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage their own quota reset reminders" ON public.quota_reset_reminders;
CREATE POLICY "Users manage their own quota reset reminders"
  ON public.quota_reset_reminders
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
