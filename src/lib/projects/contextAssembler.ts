import "server-only";
import { db } from "@/lib/logic/server";

export type ProjectRecord = {
  id: string;
  name: string;
  description: string;
  instructions: string;
  icon: string;
  color: string;
  memory_enabled: boolean;
  updated_at: string;
};

export type AssembledProjectContext = {
  project: ProjectRecord;
  fileCount: number;
  siblingChatCount: number;
  hasKnowledgeOrMemory: boolean;
  contextBlock: string;
};

function tokenizeQuery(query: string): string[] {
  return Array.from(
    new Set(
      query
        .toLowerCase()
        .replace(/[^a-z0-9_\s-]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 3),
    ),
  ).slice(0, 24);
}

function selectRelevantExcerpt(text: string, queryTerms: string[], maxChars: number): string {
  const clean = text.replace(/\u0000/g, "").trim();
  if (!clean) return "";
  if (clean.length <= maxChars || queryTerms.length === 0) {
    return clean.slice(0, maxChars);
  }

  const chunkSize = 700;
  const step = 550;
  const chunks: Array<{ start: number; score: number; snippet: string }> = [];
  for (let i = 0; i < clean.length && chunks.length < 40; i += step) {
    const snippet = clean.slice(i, i + chunkSize);
    const lower = snippet.toLowerCase();
    let score = i === 0 ? 1.5 : 0;
    for (const term of queryTerms) {
      if (lower.includes(term)) score += 2;
    }
    chunks.push({ start: i, score, snippet });
  }

  chunks.sort((a, b) => b.score - a.score || a.start - b.start);
  const picked: string[] = [];
  let used = 0;
  for (const ch of chunks) {
    if (used + ch.snippet.length + 8 > maxChars) break;
    picked.push(ch.snippet.trim());
    used += ch.snippet.length + 8;
  }
  return picked.join("\n...\n") || clean.slice(0, maxChars);
}

function extractFactCandidates(userMessage: string, assistantReply: string): string[] {
  const lines = `${userMessage}\n${assistantReply}`
    .split(/\n+/)
    .map((l) => l.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter((l) => l.length >= 14 && l.length <= 240);

  const signalRe =
    /\b(decided|decision|use|using|stack|framework|budget|price|inr|₹|target|deadline|launch|goal|prefer|constraint|api|schema|database|route|model|plan|rule|must|never|always)\b/i;

  const prioritized = lines.filter((l) => signalRe.test(l));
  const combined = [...prioritized, ...lines];
  const unique: string[] = [];
  for (const item of combined) {
    if (unique.some((u) => u.toLowerCase() === item.toLowerCase())) continue;
    unique.push(item);
    if (unique.length >= 8) break;
  }
  return unique;
}

/**
 * Server-side Cross-Chat Project Memory & Knowledge Base Assembler.
 * Strictly isolated by `(userId, projectId)` — zero cross-project or cross-user leakage.
 */
export async function assembleProjectContext(opts: {
  userId: string;
  projectId: string;
  conversationId?: string | null;
  query: string;
  fileBudgetChars?: number;
  memoryBudgetChars?: number;
}): Promise<AssembledProjectContext | null> {
  const {
    userId,
    projectId,
    conversationId,
    query,
    fileBudgetChars = 14_000,
    memoryBudgetChars = 6_000,
  } = opts;

  const { data: proj } = await db
    .from("logic_projects")
    .select("id, name, description, instructions, icon, color, memory_enabled, updated_at")
    .eq("id", projectId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!proj) return null;
  const project = proj as ProjectRecord;
  const queryTerms = tokenizeQuery(query);

  const [{ data: fileRows }, { data: siblingRows }] = await Promise.all([
    db
      .from("logic_project_files")
      .select("id, file_name, mime_type, size_bytes, extracted_text, summary, created_at")
      .eq("project_id", projectId)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(40),
    project.memory_enabled !== false
      ? db
          .from("logic_conversations")
          .select("id, title, project_summary, project_memory_facts, updated_at")
          .eq("user_id", userId)
          .eq("project_id", projectId)
          .eq("archived", false)
          .order("updated_at", { ascending: false })
          .limit(20)
      : Promise.resolve({ data: [] }),
  ]);

  const files = (fileRows ?? []) as Array<{
    id: string;
    file_name: string;
    extracted_text: string;
    summary: string;
  }>;

  const siblings = ((siblingRows ?? []) as Array<{
    id: string;
    title: string;
    project_summary: string | null;
    project_memory_facts: string[] | null;
    updated_at: string;
  }>).filter((c) => !conversationId || c.id !== conversationId);

  const sections: string[] = [
    `ACTIVE PROJECT WORKSPACE: "${project.name}"`,
    project.description ? `Project overview: ${project.description}` : "",
    project.instructions
      ? `PROJECT INSTRUCTIONS (high priority — follow these rules across every chat in this project unless they conflict with core safety rules):\n${project.instructions}`
      : "",
  ].filter(Boolean);

  // Project Knowledge Files
  if (files.length > 0) {
    const perFileMax = Math.max(900, Math.floor(fileBudgetChars / Math.min(files.length, 6)));
    let used = 0;
    const fileBlocks: string[] = [];
    for (const f of files) {
      if (used >= fileBudgetChars) break;
      const body = selectRelevantExcerpt(
        f.extracted_text || f.summary || "",
        queryTerms,
        Math.min(perFileMax, fileBudgetChars - used),
      );
      if (!body) continue;
      fileBlocks.push(`### File: ${f.file_name}\n${body}`);
      used += body.length;
    }
    if (fileBlocks.length > 0) {
      sections.push(`PROJECT KNOWLEDGE FILES (${files.length} attached to this project):\n${fileBlocks.join("\n\n")}`);
    }
  }

  // Sibling Chats Cross-Chat Project Memory
  let siblingContextCount = 0;
  if (project.memory_enabled !== false && siblings.length > 0) {
    const missingSummaryIds = siblings
      .filter((s) => !s.project_summary?.trim())
      .slice(0, 5)
      .map((s) => s.id);

    const fallbackMessagesMap = new Map<string, string>();
    if (missingSummaryIds.length > 0) {
      const { data: recentMsgs } = await db
        .from("logic_messages")
        .select("conversation_id, role, content, created_at")
        .eq("user_id", userId)
        .in("conversation_id", missingSummaryIds)
        .order("created_at", { ascending: false })
        .limit(24);
      const grouped = new Map<string, string[]>();
      for (const m of (recentMsgs ?? []) as Array<{ conversation_id: string; role: string; content: string }>) {
        const arr = grouped.get(m.conversation_id) ?? [];
        if (arr.length < 4) {
          arr.unshift(`${m.role === "user" ? "User" : "Assistant"}: ${m.content.slice(0, 320).replace(/\s+/g, " ")}`);
          grouped.set(m.conversation_id, arr);
        }
      }
      for (const [cid, arr] of grouped.entries()) {
        fallbackMessagesMap.set(cid, arr.join(" | "));
      }
    }

    const memoryLines: string[] = [];
    let memUsed = 0;
    for (const s of siblings.slice(0, 12)) {
      if (memUsed >= memoryBudgetChars) break;
      const facts = Array.isArray(s.project_memory_facts) && s.project_memory_facts.length
        ? `Facts/Decisions: ${s.project_memory_facts.slice(0, 5).join("; ")}`
        : "";
      const summary = s.project_summary?.trim() || fallbackMessagesMap.get(s.id) || "";
      if (!facts && !summary) continue;
      const entry = `- Chat "${s.title}": ${[summary, facts].filter(Boolean).join(" — ")}`.slice(0, 900);
      memoryLines.push(entry);
      memUsed += entry.length;
      siblingContextCount += 1;
    }

    if (memoryLines.length > 0) {
      sections.push(
        `CROSS-CHAT PROJECT MEMORY (shared facts, decisions, and context from ${siblingContextCount} sibling chat(s) inside "${project.name}"):\n${memoryLines.join("\n")}`,
      );
    }
  }

  return {
    project,
    fileCount: files.length,
    siblingChatCount: siblingContextCount,
    hasKnowledgeOrMemory: files.length > 0 || siblingContextCount > 0,
    contextBlock: sections.join("\n\n"),
  };
}

/**
 * Updates durable cross-chat project summary & key facts on `logic_conversations`
 * cleanly after an assistant turn inside a Project (non-blocking background write).
 */
export async function updateConversationProjectMemory(opts: {
  userId: string;
  projectId: string;
  conversationId: string;
  userMessage: string;
  assistantReply: string;
}): Promise<void> {
  const { userId, projectId, conversationId, userMessage, assistantReply } = opts;
  try {
    const [{ data: existing }, { data: recentRows }] = await Promise.all([
      db
        .from("logic_conversations")
        .select("project_memory_facts")
        .eq("id", conversationId)
        .eq("user_id", userId)
        .maybeSingle(),
      db
        .from("logic_messages")
        .select("role, content")
        .eq("conversation_id", conversationId)
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

    const prevFacts = Array.isArray((existing as { project_memory_facts?: unknown } | null)?.project_memory_facts)
      ? ((existing as { project_memory_facts: string[] }).project_memory_facts)
      : [];
    const nextFacts = extractFactCandidates(userMessage, assistantReply);
    const mergedFacts: string[] = [];
    for (const f of [...nextFacts, ...prevFacts]) {
      if (!mergedFacts.some((m) => m.toLowerCase() === f.toLowerCase())) {
        mergedFacts.push(f);
      }
      if (mergedFacts.length >= 10) break;
    }

    const recentTurns = ((recentRows ?? []) as Array<{ role: string; content: string }>)
      .slice()
      .reverse()
      .map((r) => `${r.role === "user" ? "User asked" : "Agreed/Answered"}: ${r.content.replace(/\s+/g, " ").slice(0, 220)}`)
      .join(" | ");

    const summary =
      recentTurns.slice(0, 950) ||
      `User: ${userMessage.replace(/\s+/g, " ").slice(0, 240)} | Answer: ${assistantReply.replace(/\s+/g, " ").slice(0, 400)}`;

    const now = new Date().toISOString();
    await Promise.all([
      db
        .from("logic_conversations")
        .update({
          project_summary: summary,
          project_memory_facts: mergedFacts,
          project_memory_updated_at: now,
          updated_at: now,
        })
        .eq("id", conversationId)
        .eq("user_id", userId),
      db
        .from("logic_projects")
        .update({ updated_at: now })
        .eq("id", projectId)
        .eq("user_id", userId),
    ]);
  } catch {
    /* keep project memory enrichment non-fatal */
  }
}
