-- Reply-language preference per chat (asked once when someone switches language).
ALTER TABLE public.channel_chats ADD COLUMN IF NOT EXISTS reply_language text CHECK (reply_language IN ('english', 'tamil', 'tanglish'));
ALTER TABLE public.channel_chats ADD COLUMN IF NOT EXISTS language_asked boolean NOT NULL DEFAULT false;
