-- Live messaging channels (Telegram, WhatsApp): conversations and messages.
-- Written and read only by the server (service role); RLS is on with no policies.

CREATE TABLE IF NOT EXISTS public.channel_chats (
  channel text NOT NULL CHECK (channel IN ('telegram', 'whatsapp', 'instagram')),
  chat_id text NOT NULL CHECK (char_length(chat_id) BETWEEN 1 AND 64),
  display_name text CHECK (char_length(display_name) <= 120),
  ai_paused boolean NOT NULL DEFAULT false,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (channel, chat_id)
);

CREATE TABLE IF NOT EXISTS public.channel_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel text NOT NULL CHECK (channel IN ('telegram', 'whatsapp', 'instagram')),
  chat_id text NOT NULL CHECK (char_length(chat_id) BETWEEN 1 AND 64),
  direction text NOT NULL CHECK (direction IN ('in', 'out')),
  body text NOT NULL CHECK (char_length(body) <= 8000),
  sender_name text CHECK (char_length(sender_name) <= 120),
  external_id text UNIQUE,
  status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'sent', 'failed')),
  sent_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS channel_messages_chat_idx ON public.channel_messages (channel, chat_id, created_at DESC);
CREATE INDEX IF NOT EXISTS channel_chats_recent_idx ON public.channel_chats (last_message_at DESC);

ALTER TABLE public.channel_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channel_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.channel_chats FROM anon, authenticated;
REVOKE ALL ON public.channel_messages FROM anon, authenticated;
