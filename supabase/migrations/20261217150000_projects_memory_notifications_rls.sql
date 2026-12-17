-- Logic Intelligence Technologies: Projects Redesign (Files + Cross-Chat Memory),
-- Notification DELETE RLS Policy, and Supabase Realtime Publication Coverage

ALTER TABLE public.logic_projects
  ADD COLUMN IF NOT EXISTS icon text NOT NULL DEFAULT 'folder',
  ADD COLUMN IF NOT EXISTS color text NOT NULL DEFAULT 'sky',
  ADD COLUMN IF NOT EXISTS memory_enabled boolean NOT NULL DEFAULT true;

ALTER TABLE public.logic_conversations
  ADD COLUMN IF NOT EXISTS project_summary text,
  ADD COLUMN IF NOT EXISTS project_memory_facts jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS project_memory_updated_at timestamptz;

CREATE INDEX IF NOT EXISTS logic_conversations_user_project_updated_idx
  ON public.logic_conversations (user_id, project_id, updated_at DESC)
  WHERE project_id IS NOT NULL AND archived = false;

CREATE TABLE IF NOT EXISTS public.logic_project_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.logic_projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 255),
  mime_type text NOT NULL DEFAULT 'application/octet-stream',
  size_bytes bigint NOT NULL DEFAULT 0 CHECK (size_bytes >= 0),
  storage_path text NOT NULL,
  extracted_text text NOT NULL DEFAULT '',
  summary text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS logic_project_files_project_idx
  ON public.logic_project_files (project_id, created_at DESC);

CREATE INDEX IF NOT EXISTS logic_project_files_user_idx
  ON public.logic_project_files (user_id, created_at DESC);

ALTER TABLE public.logic_project_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS logic_project_files_owner ON public.logic_project_files;
CREATE POLICY logic_project_files_owner
  ON public.logic_project_files
  FOR ALL
  TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

REVOKE ALL ON TABLE public.logic_project_files FROM anon;

DROP POLICY IF EXISTS user_notifications_owner_delete ON public.user_notifications;
CREATE POLICY user_notifications_owner_delete
  ON public.user_notifications
  FOR DELETE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'user_notifications',
    'logic_plan_subscriptions',
    'logic_projects',
    'logic_conversations',
    'logic_project_files'
  ]
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION
      WHEN duplicate_object THEN NULL;
      WHEN undefined_object THEN NULL;
    END;
  END LOOP;
END $$;
