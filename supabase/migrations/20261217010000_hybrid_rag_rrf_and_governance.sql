-- Hybrid RRF RAG upgrade, AI Runtime Kill Switch, Eval Run Ledger & Unified DB PII Masking.

-- 1. Knowledge Chunks Metadata & Pre-Retrieval Scope + True Reciprocal Rank Fusion (RRF)
ALTER TABLE public.knowledge_chunks
  ADD COLUMN IF NOT EXISTS url_path text,
  ADD COLUMN IF NOT EXISTS section_heading text,
  ADD COLUMN IF NOT EXISTS page_number integer,
  ADD COLUMN IF NOT EXISTS chunk_version text NOT NULL DEFAULT 'v2-table-markdown',
  ADD COLUMN IF NOT EXISTS visibility_scope text NOT NULL DEFAULT 'public' CHECK (visibility_scope IN ('public', 'portal'));

CREATE INDEX IF NOT EXISTS knowledge_chunks_scope_updated_idx
  ON public.knowledge_chunks (visibility_scope, updated_at DESC);

CREATE OR REPLACE FUNCTION public.match_knowledge_chunks(
  query_text text,
  match_count int DEFAULT 8,
  query_embedding vector(768) DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  source text,
  source_id text,
  title text,
  content text,
  is_price_constrained boolean,
  metadata jsonb,
  rank double precision
)
LANGUAGE sql
STABLE
SET search_path = public, extensions, pg_temp
AS $$
  WITH fts AS (
    SELECT
      c.id,
      row_number() OVER (
        ORDER BY ts_rank_cd(c.fts, websearch_to_tsquery('english', query_text)) DESC
      ) AS fts_pos
    FROM public.knowledge_chunks c
    WHERE length(trim(coalesce(query_text, ''))) > 0
      AND c.visibility_scope = 'public'
      AND c.fts @@ websearch_to_tsquery('english', query_text)
    LIMIT greatest(match_count * 4, 40)
  ),
  vec AS (
    SELECT
      c.id,
      row_number() OVER (
        ORDER BY c.embedding <=> query_embedding ASC
      ) AS vec_pos
    FROM public.knowledge_chunks c
    WHERE query_embedding IS NOT NULL
      AND c.embedding IS NOT NULL
      AND c.visibility_scope = 'public'
    ORDER BY c.embedding <=> query_embedding ASC
    LIMIT greatest(match_count * 4, 40)
  ),
  rrf AS (
    SELECT
      coalesce(f.id, v.id) AS id,
      (
        coalesce(1.0 / (60.0 + f.fts_pos), 0.0)
        + coalesce(1.0 / (60.0 + v.vec_pos), 0.0)
      )::double precision AS rrf_score
    FROM fts f
    FULL OUTER JOIN vec v ON v.id = f.id
  )
  SELECT
    c.id,
    c.source,
    c.source_id,
    c.title,
    c.content,
    c.is_price_constrained,
    jsonb_strip_nulls(
      coalesce(c.metadata, '{}'::jsonb) ||
      jsonb_build_object(
        'url_path', c.url_path,
        'section_heading', c.section_heading,
        'page_number', c.page_number,
        'chunk_version', c.chunk_version
      )
    ) AS metadata,
    (
      r.rrf_score
      + CASE WHEN c.is_price_constrained THEN 0.002 ELSE 0.0 END
    )::double precision AS rank
  FROM rrf r
  JOIN public.knowledge_chunks c ON c.id = r.id
  ORDER BY rank DESC
  LIMIT match_count;
$$;

REVOKE ALL ON FUNCTION public.match_knowledge_chunks(text, int, vector) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.match_knowledge_chunks(text, int, vector) TO service_role;

-- 2. Emergency AI Kill Switch & Audit Trail
CREATE TABLE IF NOT EXISTS public.ai_runtime_controls (
  control_key text PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT true,
  maintenance_message text NOT NULL DEFAULT 'Logic Super Intelligence is temporarily paused by the engineering team for maintenance. Reach us via Support Tickets or WhatsApp +91 75500 67712.',
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.ai_runtime_controls (control_key, enabled)
VALUES ('logic_ai_master', true)
ON CONFLICT (control_key) DO NOTHING;

ALTER TABLE public.ai_runtime_controls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ai_runtime_controls_service ON public.ai_runtime_controls;
CREATE POLICY ai_runtime_controls_service ON public.ai_runtime_controls
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.ai_control_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  control_key text NOT NULL,
  previous_enabled boolean NOT NULL,
  new_enabled boolean NOT NULL,
  reason text,
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  changed_by_email text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_control_audit_created_idx
  ON public.ai_control_audit_log (created_at DESC);

ALTER TABLE public.ai_control_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ai_control_audit_service ON public.ai_control_audit_log;
CREATE POLICY ai_control_audit_service ON public.ai_control_audit_log
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 3. Versioned Eval Run Ledger
CREATE TABLE IF NOT EXISTS public.ai_eval_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  suite_version text NOT NULL,
  model_id text NOT NULL,
  recall_at_1 real,
  recall_at_5 real,
  recall_at_10 real,
  recall_at_50 real,
  grounding_rate real,
  precision_score real,
  recall_score real,
  f1_score real,
  p50_ms integer,
  p95_ms integer,
  ttft_ms integer,
  gate_passed boolean NOT NULL DEFAULT false,
  summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_eval_runs_created_idx ON public.ai_eval_runs (created_at DESC);

ALTER TABLE public.ai_eval_runs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ai_eval_runs_service ON public.ai_eval_runs;
CREATE POLICY ai_eval_runs_service ON public.ai_eval_runs
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 4. Unified DB-Level PII Masking Functions (shared by Staff views & AI tools)
CREATE OR REPLACE FUNCTION public.mask_email(raw_email text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN raw_email IS NULL OR position('@' IN raw_email) <= 1 THEN '***'
    ELSE left(split_part(raw_email, '@', 1), 2) || '***@' || split_part(raw_email, '@', 2)
  END;
$$;

CREATE OR REPLACE FUNCTION public.mask_phone(raw_phone text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN raw_phone IS NULL OR length(regexp_replace(raw_phone, '\D', '', 'g')) < 4 THEN '***'
    ELSE '***' || right(regexp_replace(raw_phone, '\D', '', 'g'), 4)
  END;
$$;

-- 5. Outbox Confidentiality & Retention Support + Query Indexes
ALTER TABLE public.email_outbox
  ADD COLUMN IF NOT EXISTS payload_ciphertext text,
  ADD COLUMN IF NOT EXISTS purge_after timestamptz;

CREATE INDEX IF NOT EXISTS email_outbox_pending_age_idx
  ON public.email_outbox (status, created_at ASC)
  WHERE status IN ('queued', 'pending', 'retry', 'failed');

CREATE INDEX IF NOT EXISTS agent_runs_user_created_idx
  ON public.agent_runs (user_id, created_at DESC);
