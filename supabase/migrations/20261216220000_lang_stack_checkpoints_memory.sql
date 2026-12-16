-- LangGraph persisted checkpoints + LangMem typed memories for Logic Super Intelligence.

-- 1. Upgrade public.logic_memories for LangMem 3-type memory (semantic, episodic, procedural)
ALTER TABLE public.logic_memories
  ADD COLUMN IF NOT EXISTS memory_type text NOT NULL DEFAULT 'semantic';

ALTER TABLE public.logic_memories
  DROP CONSTRAINT IF EXISTS logic_memories_memory_type_check;

ALTER TABLE public.logic_memories
  ADD CONSTRAINT logic_memories_memory_type_check
  CHECK (memory_type IN ('semantic', 'episodic', 'procedural'));

ALTER TABLE public.logic_memories
  ADD COLUMN IF NOT EXISTS confidence real NOT NULL DEFAULT 0.90;

ALTER TABLE public.logic_memories
  ADD COLUMN IF NOT EXISTS source_conversation_id uuid REFERENCES public.logic_conversations(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS logic_memories_user_type_idx
  ON public.logic_memories (user_id, memory_type, created_at DESC);

-- 2. LangGraph durable thread checkpoints (replaces InMemorySaver in production)
CREATE TABLE IF NOT EXISTS public.logic_checkpoints (
  thread_id text NOT NULL,
  checkpoint_ns text NOT NULL DEFAULT '',
  checkpoint_id text NOT NULL,
  parent_checkpoint_id text,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  checkpoint_json jsonb NOT NULL,
  metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (thread_id, checkpoint_ns, checkpoint_id)
);

CREATE INDEX IF NOT EXISTS logic_checkpoints_thread_created_idx
  ON public.logic_checkpoints (thread_id, checkpoint_ns, created_at DESC);

CREATE INDEX IF NOT EXISTS logic_checkpoints_user_idx
  ON public.logic_checkpoints (user_id, created_at DESC);

ALTER TABLE public.logic_checkpoints ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS logic_checkpoints_owner ON public.logic_checkpoints;
CREATE POLICY logic_checkpoints_owner ON public.logic_checkpoints
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- 3. LangGraph intermediate checkpoint writes (preserves writesSortKey order)
CREATE TABLE IF NOT EXISTS public.logic_checkpoint_writes (
  thread_id text NOT NULL,
  checkpoint_ns text NOT NULL DEFAULT '',
  checkpoint_id text NOT NULL,
  task_id text NOT NULL,
  idx integer NOT NULL,
  task_path text NOT NULL DEFAULT '',
  channel text NOT NULL,
  value_json jsonb NOT NULL DEFAULT 'null'::jsonb,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (thread_id, checkpoint_ns, checkpoint_id, task_id, idx)
);

CREATE INDEX IF NOT EXISTS logic_checkpoint_writes_lookup_idx
  ON public.logic_checkpoint_writes (thread_id, checkpoint_ns, checkpoint_id, task_path, task_id, idx);

ALTER TABLE public.logic_checkpoint_writes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS logic_checkpoint_writes_owner ON public.logic_checkpoint_writes;
CREATE POLICY logic_checkpoint_writes_owner ON public.logic_checkpoint_writes
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
