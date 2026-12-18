/**
 * LangMem-style 3-type long-term memory model for Logic Super Intelligence:
 * - Semantic: durable facts (company, tech stack, role, goals, domain preferences)
 * - Episodic: past decisions, completed milestones, prior sessions
 * - Procedural: standing formatting, tone, language & workflow instructions
 *
 * Strictly namespaced per `user_id` via Supabase RLS, never shared across users,
 * and rejects secrets/OTPs/credentials automatically.
 */

export type MemoryType = "semantic" | "episodic" | "procedural";

export type LangMemoryRow = {
  id: string;
  content: string;
  source: string;
  memory_type: MemoryType;
  confidence: number;
  source_conversation_id?: string | null;
  created_at: string;
};

export type MemoryCandidate = {
  content: string;
  memory_type: MemoryType;
  confidence: number;
};

const SECRET_LIKE_RE =
  /(?:\blsi_live_[a-f0-9]{64}|\blit_sk_[A-Za-z0-9]{12,}|\bsk-(?:ant|proj|live|test)-[A-Za-z0-9_-]{12,}|\bgsk_[A-Za-z0-9]{16,}|\bpassword\b\s*[:=]|\botp\b\s*[:=]|\bcvv\b|-----BEGIN [A-Z ]+PRIVATE KEY-----)/i;

const PROCEDURAL_RE =
  /\b(always|never|prefer|format|bullet\s*points|concise|step[- ]by[- ]step|tone|reply\s+in|respond\s+in|use\s+(?:tamil|tanglish|english|typescript|python)|keep\s+answers|remember\s+to)\b/i;

const EPISODIC_RE =
  /\b(decided|agreed|completed|shipped|launched|we\s+built|last\s+(?:time|week|session)|yesterday|earlier\s+we|chosen\s+approach|resolved)\b/i;

const EXPLICIT_MEMORY_CUE_RE =
  /\b(remember\s+(?:that|this|i|my|we)|from\s+now\s+on|always\s+(?:use|reply|write|keep|include)|my\s+(?:name|company|startup|business|role|stack|website|goal|exam|class|course)\s+is|i\s+(?:am|work\s+as|run|study|prefer))\b/i;

export function classifyMemoryType(text: string): MemoryType {
  const clean = text.trim();
  if (PROCEDURAL_RE.test(clean)) return "procedural";
  if (EPISODIC_RE.test(clean)) return "episodic";
  return "semantic";
}

function normalizeForCompare(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u0b80-\u0bff\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Extract safe, high-signal durable memories from a user message (hot-path or background). */
export function extractCandidateMemories(userMessage: string): MemoryCandidate[] {
  const clean = userMessage.trim();
  if (clean.length < 14 || clean.length > 2400) return [];
  if (!EXPLICIT_MEMORY_CUE_RE.test(clean)) return [];

  const sentences = clean
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12 && s.length <= 280);

  const out: MemoryCandidate[] = [];
  for (const s of sentences) {
    if (SECRET_LIKE_RE.test(s)) continue;
    if (!EXPLICIT_MEMORY_CUE_RE.test(s) && !PROCEDURAL_RE.test(s)) continue;
    const cleaned = s.replace(/^(?:please\s+)?remember\s+(?:that\s+)?/i, "").trim();
    if (cleaned.length < 10) continue;
    out.push({
      content: cleaned.slice(0, 400),
      memory_type: classifyMemoryType(cleaned),
      confidence: EXPLICIT_MEMORY_CUE_RE.test(s) ? 0.92 : 0.82,
    });
    if (out.length >= 3) break;
  }
  return out;
}

/** Deduplicate candidates against already stored memories using normalized inclusion + overlap. */
export function deduplicateMemories(
  candidates: readonly MemoryCandidate[],
  existing: readonly { content: string }[],
): MemoryCandidate[] {
  const normExisting = existing.map((e) => normalizeForCompare(e.content)).filter(Boolean);
  const out: MemoryCandidate[] = [];
  const seen = new Set<string>();

  for (const c of candidates) {
    const norm = normalizeForCompare(c.content);
    if (!norm || seen.has(norm)) continue;
    const isDuplicate = normExisting.some((prev) => prev === norm || (norm.length >= 20 && (prev.includes(norm) || norm.includes(prev))));
    if (isDuplicate) continue;
    seen.add(norm);
    out.push(c);
  }
  return out;
}

/** Format typed memories cleanly into prompt context grouped by Semantic / Episodic / Procedural. */
export function formatTypedMemoriesBlock(memories: readonly Pick<LangMemoryRow, "content" | "memory_type">[]): string {
  if (!memories.length) return "";
  const groups: Record<MemoryType, string[]> = { semantic: [], episodic: [], procedural: [] };
  for (const m of memories) {
    const t: MemoryType = m.memory_type === "episodic" || m.memory_type === "procedural" ? m.memory_type : "semantic";
    groups[t].push(`- ${m.content}`);
  }
  const sections: string[] = [];
  if (groups.procedural.length) sections.push(`Procedural style & workflow preferences:\n${groups.procedural.join("\n")}`);
  if (groups.semantic.length) sections.push(`Semantic facts about the user:\n${groups.semantic.join("\n")}`);
  if (groups.episodic.length) sections.push(`Episodic history & prior decisions:\n${groups.episodic.join("\n")}`);
  return sections.join("\n\n");
}

function isMissingColumnError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.code === "42703" || err.code === "PGRST204" || /memory_type|source_conversation_id|confidence/i.test(err.message ?? "");
}

/** Load user memories with LangMem types (gracefully falls back if new columns await migration). */
export async function loadUserLangMemories(userId: string, limit = 40): Promise<LangMemoryRow[]> {
  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const primary = await supabaseAdmin
    .from("logic_memories")
    .select("id, content, source, memory_type, confidence, source_conversation_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!primary.error) {
    return (primary.data ?? []).map((r) => ({
      id: r.id as string,
      content: r.content as string,
      source: (r.source as string) ?? "manual",
      memory_type: (r.memory_type as MemoryType) ?? classifyMemoryType(String(r.content ?? "")),
      confidence: typeof r.confidence === "number" ? r.confidence : 0.9,
      source_conversation_id: (r.source_conversation_id as string | null) ?? null,
      created_at: r.created_at as string,
    }));
  }

  if (!isMissingColumnError(primary.error)) return [];

  const fallback = await supabaseAdmin
    .from("logic_memories")
    .select("id, content, source, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  return (fallback.data ?? []).map((r) => ({
    id: r.id as string,
    content: r.content as string,
    source: (r.source as string) ?? "manual",
    memory_type: classifyMemoryType(String(r.content ?? "")),
    confidence: 0.9,
    source_conversation_id: null,
    created_at: r.created_at as string,
  }));
}

/** Background non-blocking extraction + deduplicated persistence for Personal Intelligence. */
export async function storeExtractedLangMemories(opts: {
  userId: string;
  userMessage: string;
  conversationId?: string | null;
}): Promise<number> {
  const candidates = extractCandidateMemories(opts.userMessage);
  if (!candidates.length) return 0;

  const existing = await loadUserLangMemories(opts.userId, 50);
  const fresh = deduplicateMemories(candidates, existing);
  if (!fresh.length) return 0;

  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const richRows = fresh.map((c) => ({
    user_id: opts.userId,
    content: c.content.slice(0, 8000),
    source: "chat" as const,
    memory_type: c.memory_type,
    confidence: c.confidence,
    source_conversation_id: opts.conversationId ?? null,
  }));

  const res = await supabaseAdmin.from("logic_memories").insert(richRows);
  if (!res.error) return richRows.length;
  if (!isMissingColumnError(res.error)) return 0;

  const legacyRows = fresh.map((c) => ({
    user_id: opts.userId,
    content: c.content.slice(0, 8000),
    source: "chat" as const,
  }));
  const legacyRes = await supabaseAdmin.from("logic_memories").insert(legacyRows);
  return legacyRes.error ? 0 : legacyRows.length;
}
