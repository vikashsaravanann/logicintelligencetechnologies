-- Parent-Document RAG retrieval, 4-level metadata visibility scoping, and Unified Masked PII Views.

-- 1. Expand visibility scopes & add parent_section_id for Parent-Document Retrieval
ALTER TABLE public.knowledge_chunks
  ADD COLUMN IF NOT EXISTS parent_section_id text,
  ADD COLUMN IF NOT EXISTS parent_content text;

ALTER TABLE public.knowledge_chunks
  DROP CONSTRAINT IF EXISTS knowledge_chunks_visibility_scope_check;

ALTER TABLE public.knowledge_chunks
  ADD CONSTRAINT knowledge_chunks_visibility_scope_check
  CHECK (visibility_scope IN ('public', 'client_scoped', 'staff_scoped', 'admin_only'));

CREATE INDEX IF NOT EXISTS knowledge_chunks_parent_idx
  ON public.knowledge_chunks (parent_section_id)
  WHERE parent_section_id IS NOT NULL;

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
    coalesce(nullif(c.parent_content, ''), c.content) AS content,
    c.is_price_constrained,
    jsonb_strip_nulls(
      coalesce(c.metadata, '{}'::jsonb) ||
      jsonb_build_object(
        'url_path', c.url_path,
        'section_heading', c.section_heading,
        'page_number', c.page_number,
        'parent_section_id', c.parent_section_id,
        'chunk_version', c.chunk_version,
        'visibility_scope', c.visibility_scope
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

-- 2. Unified Role-Scoped Masked PII Views (enforced identically for Staff dashboards & AI tools)
CREATE OR REPLACE VIEW public.v_staff_safe_support_tickets
WITH (security_invoker = true)
AS
SELECT
  t.id,
  t.ticket_ref,
  t.subject,
  t.status,
  t.priority,
  t.source,
  public.mask_email(t.requester_email) AS masked_requester_email,
  t.created_at,
  t.resolved_at
FROM public.support_tickets t;

REVOKE ALL ON public.v_staff_safe_support_tickets FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.v_staff_safe_support_tickets TO service_role;
