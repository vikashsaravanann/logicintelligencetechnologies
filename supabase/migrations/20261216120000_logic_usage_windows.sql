-- Logic Super Intelligence session limits (Claude-style): a usage window starts
-- with the first message and lasts a plan-specific number of hours.
CREATE TABLE IF NOT EXISTS public.logic_usage_windows (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  window_count integer NOT NULL DEFAULT 0 CHECK (window_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.logic_usage_windows ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS logic_usage_windows_owner_read ON public.logic_usage_windows;
CREATE POLICY logic_usage_windows_owner_read ON public.logic_usage_windows
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- Count one message: start a new window if the last one has ended, otherwise add to it.
CREATE OR REPLACE FUNCTION public.logic_bump_window(p_user uuid, p_hours integer)
RETURNS TABLE (window_started_at timestamptz, window_count integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  INSERT INTO public.logic_usage_windows AS w (user_id, window_started_at, window_count, updated_at)
  VALUES (p_user, now(), 1, now())
  ON CONFLICT (user_id) DO UPDATE SET
    window_started_at = CASE WHEN now() >= w.window_started_at + make_interval(hours => p_hours) THEN now() ELSE w.window_started_at END,
    window_count = CASE WHEN now() >= w.window_started_at + make_interval(hours => p_hours) THEN 1 ELSE w.window_count + 1 END,
    updated_at = now()
  RETURNING w.window_started_at, w.window_count;
END;
$$;

REVOKE ALL ON FUNCTION public.logic_bump_window(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.logic_bump_window(uuid, integer) TO service_role;
