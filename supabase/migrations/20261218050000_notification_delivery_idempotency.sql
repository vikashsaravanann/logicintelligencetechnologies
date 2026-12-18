ALTER TABLE public.user_notifications
  ADD COLUMN IF NOT EXISTS dedupe_key text;

CREATE UNIQUE INDEX IF NOT EXISTS user_notifications_owner_dedupe_key_idx
  ON public.user_notifications (user_id, dedupe_key)
  WHERE dedupe_key IS NOT NULL;
