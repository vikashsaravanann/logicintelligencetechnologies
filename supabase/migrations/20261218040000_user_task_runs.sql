CREATE TABLE IF NOT EXISTS public.user_task_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.user_tasks(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  run_key text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'completed', 'failed')),
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  error_code text CHECK (char_length(error_code) <= 80)
);

CREATE INDEX IF NOT EXISTS user_task_runs_owner_started_idx
  ON public.user_task_runs (user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS user_task_runs_task_started_idx
  ON public.user_task_runs (task_id, started_at DESC);

ALTER TABLE public.user_task_runs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_task_runs_owner_read ON public.user_task_runs;
CREATE POLICY user_task_runs_owner_read ON public.user_task_runs
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
REVOKE ALL ON public.user_task_runs FROM anon;
