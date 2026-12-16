-- Logic Super Intelligence workspace upgrade:
-- share links, rating details, memories, custom assistants, message sources /
-- trace / attachments, extra settings, private uploads, plan celebration and
-- the founder's complimentary Max plan. RLS on every table (owner only).

-- 1. Message extras ------------------------------------------------------------
ALTER TABLE public.logic_messages ADD COLUMN IF NOT EXISTS sources jsonb;
ALTER TABLE public.logic_messages ADD COLUMN IF NOT EXISTS trace jsonb;
ALTER TABLE public.logic_messages ADD COLUMN IF NOT EXISTS attachments jsonb;

-- 2. Extra settings ------------------------------------------------------------
ALTER TABLE public.user_settings ADD COLUMN IF NOT EXISTS prefs jsonb NOT NULL DEFAULT '{}'::jsonb;
-- prefs = { theme, memoryEnabled, voice{voiceName,interrupt,guidedVision},
--           browser{mode,permissions}, task{enabled,network}, planCelebrated }

-- 3. Share links ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.logic_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  conversation_id uuid NOT NULL REFERENCES public.logic_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text,
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS logic_shares_user_idx ON public.logic_shares (user_id, created_at DESC);
ALTER TABLE public.logic_shares ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS logic_shares_owner ON public.logic_shares;
CREATE POLICY logic_shares_owner ON public.logic_shares FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
-- The public share page reads through the service role (only rows with revoked_at IS NULL).

-- 4. Rating details ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.logic_message_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.logic_messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  value smallint NOT NULL CHECK (value IN (-1, 1)),
  reasons text[] NOT NULL DEFAULT '{}',
  comment text CHECK (char_length(comment) <= 2000),
  consent boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, user_id)
);
ALTER TABLE public.logic_message_ratings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS logic_message_ratings_owner ON public.logic_message_ratings;
CREATE POLICY logic_message_ratings_owner ON public.logic_message_ratings FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- 5. Memories ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.logic_memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 8000),
  source text NOT NULL DEFAULT 'import' CHECK (source IN ('import', 'chat', 'manual')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS logic_memories_user_idx ON public.logic_memories (user_id, created_at DESC);
ALTER TABLE public.logic_memories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS logic_memories_owner ON public.logic_memories;
CREATE POLICY logic_memories_owner ON public.logic_memories FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- 6. Custom assistants ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.logic_assistants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  instructions text NOT NULL CHECK (char_length(instructions) <= 4000),
  starter text CHECK (char_length(starter) <= 300),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS logic_assistants_user_idx ON public.logic_assistants (user_id, created_at DESC);
ALTER TABLE public.logic_assistants ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS logic_assistants_owner ON public.logic_assistants;
CREATE POLICY logic_assistants_owner ON public.logic_assistants FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- 7. Private uploads (10 MB, documents and images only; never video) -------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('logic-uploads', 'logic-uploads', false, 10485760, ARRAY[
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain', 'text/markdown', 'text/csv', 'text/html',
  'image/png', 'image/jpeg', 'image/webp'
])
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "logic_uploads_own_insert" ON storage.objects;
DROP POLICY IF EXISTS "logic_uploads_own_read" ON storage.objects;
DROP POLICY IF EXISTS "logic_uploads_own_delete" ON storage.objects;
CREATE POLICY "logic_uploads_own_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'logic-uploads' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY "logic_uploads_own_read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'logic-uploads' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY "logic_uploads_own_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'logic-uploads' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);

-- 8. Plans: Enterprise + complimentary flag ------------------------------------
ALTER TABLE public.logic_plan_subscriptions ADD COLUMN IF NOT EXISTS is_complimentary boolean NOT NULL DEFAULT false;
ALTER TABLE public.logic_plan_subscriptions DROP CONSTRAINT IF EXISTS logic_plan_subscriptions_plan_id_check;
ALTER TABLE public.logic_plan_subscriptions ADD CONSTRAINT logic_plan_subscriptions_plan_id_check
  CHECK (plan_id IN ('plus', 'pro', 'max', 'enterprise'));

-- 9. Founder & CEO: complimentary Max plan --------------------------------------
INSERT INTO public.logic_plan_subscriptions (user_id, plan_id, current_period_end, is_complimentary, updated_at)
SELECT id, 'max', '2099-12-31T23:59:59Z', true, now()
FROM auth.users
WHERE lower(email) = 'createwithvikash@gmail.com'
ON CONFLICT (user_id) DO UPDATE
  SET plan_id = 'max',
      current_period_end = '2099-12-31T23:59:59Z',
      is_complimentary = true,
      updated_at = now();
