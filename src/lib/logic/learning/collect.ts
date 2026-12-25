import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { everyRow, must } from "@/lib/supabase/read";
import { logicModel } from "@/config/logic-models";
import { streamReply } from "@/lib/logic/providers";
import { companyDigest, topicDetail, sharedKnowledge } from "@/lib/logic/knowledge";
import { TEACHER_TOPICS, correctionInstruction, isTrainableReply, isUsable, pairExamples, redactPersonalData, type ChatRow } from "./pure";

/**
 * Auto-learning, I/O part. Runs from /api/cron/logic-learning:
 *   collect — consented chats → redacted examples; removes examples of users who opted out
 *   teach   — the current engine answers LIT topics, as practice data for LIT's own model
 *   export  — all examples as JSONL for the weekly training job
 */

type Prefs = { improveModel?: boolean; improveAskedAt?: string };

/** A user's own name (full and first), so it can be removed from their training text. */
const namesCache = new Map<string, string[]>();
async function namesOf(userId: string): Promise<string[]> {
  if (namesCache.has(userId)) return namesCache.get(userId)!;
  let names: string[] = [];
  try {
    const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
    const meta = (data.user?.user_metadata ?? {}) as Record<string, unknown>;
    const full = [meta.full_name, meta.name].find((v): v is string => typeof v === "string" && v.trim().length > 2)?.trim();
    if (full) names = [full, ...full.split(/\s+/).filter((w) => w.length >= 3)];
  } catch {
    // No name known: the greeting rule still applies.
  }
  namesCache.set(userId, names);
  return names;
}

const clean = <T extends { question: string; answer: string }>(rows: ReadonlyArray<T>, names: ReadonlyArray<string>): T[] =>
  rows.map((r) => ({ ...r, question: redactPersonalData(r.question, names), answer: redactPersonalData(r.answer, names) }));

/** Everybody who has switched on "Improve Logic Super Intelligence". Throws when the list cannot be read completely. */
function optedInSettings() {
  return everyRow((from, to) => supabaseAdmin.from("user_settings").select("user_id, prefs").eq("prefs->>improveModel", "true").order("user_id").range(from, to));
}

export async function collectExamples(sinceDays = 8): Promise<{ users: number; added: number; removed: number; ratings: number }> {
  const db = supabaseAdmin;
  const since = new Date(Date.now() - sinceDays * 86_400_000).toISOString();

  // 1. Who has opted in, and from when (the switch only covers chats sent after it was turned on). The list must be
  //    complete: step 2 deletes the examples of everybody who is not on it, so a failed read stops the job here.
  const settings = await optedInSettings();
  const optedIn = new Map<string, string>();
  for (const s of settings) {
    const p = (s.prefs ?? {}) as Prefs;
    if (p.improveModel === true) optedIn.set(s.user_id as string, p.improveAskedAt && p.improveAskedAt > since ? p.improveAskedAt : since);
  }

  // 2. Withdrawal: drop conversation examples from anyone no longer opted in.
  const existing = await everyRow((from, to) => db.from("logic_training_examples").select("user_id").eq("source", "conversation").not("user_id", "is", null).order("id").range(from, to));
  const stale = [...new Set(existing.map((r) => r.user_id as string))].filter((u) => !optedIn.has(u));
  let removed = 0;
  for (let i = 0; i < stale.length; i += 200) {
    const { count } = await db.from("logic_training_examples").delete({ count: "exact" }).eq("source", "conversation").in("user_id", stale.slice(i, i + 200));
    removed += count ?? 0;
  }

  // 3. New consented chats → pairs.
  let added = 0;
  for (const [userId, from] of optedIn) {
    const rows = await everyRow((start, end) => db
      .from("logic_messages")
      .select("id, conversation_id, role, content, feedback, created_at, model")
      .eq("user_id", userId)
      .gte("created_at", from)
      .order("created_at")
      .order("id")
      .range(start, end));
    const examples = clean(pairExamples(rows as ChatRow[]), await namesOf(userId));
    if (!examples.length) continue;
    const { count } = await db.from("logic_training_examples").upsert(
      examples.map((e) => ({ source: "conversation", user_id: userId, message_id: e.messageId, question: e.question, answer: e.answer, quality: e.quality })),
      { onConflict: "message_id", ignoreDuplicates: true, count: "exact" },
    );
    added += count ?? 0;
  }

  // 4. Single replies rated with per-reply consent (thumbs-up only).
  const rated = await must(db.from("logic_message_ratings").select("message_id, user_id, value").eq("consent", true).eq("value", 1).gte("created_at", since).limit(1000));
  let ratings = 0;
  for (const r of rated) {
    const { data: reply } = await db.from("logic_messages").select("id, conversation_id, created_at, content, model").eq("id", r.message_id).maybeSingle();
    if (!reply || !isTrainableReply(reply.model as string | null)) continue;
    const { data: prev } = await db.from("logic_messages").select("content").eq("conversation_id", reply.conversation_id).eq("role", "user").lt("created_at", reply.created_at).order("created_at", { ascending: false }).limit(1).maybeSingle();
    const names = await namesOf(r.user_id as string);
    const question = redactPersonalData(String(prev?.content ?? ""), names).slice(0, 4000);
    const answer = redactPersonalData(String(reply.content), names).slice(0, 8000);
    if (!isUsable(question, answer)) continue;
    const { count } = await db.from("logic_training_examples").upsert(
      [{ source: "rating", user_id: r.user_id, message_id: reply.id, question, answer, quality: 2 }],
      { onConflict: "message_id", ignoreDuplicates: true, count: "exact" },
    );
    ratings += count ?? 0;
  }
  return { users: optedIn.size, added, removed, ratings };
}

/**
 * The current engine writes careful answers to LIT topics, grounded in LIT's own
 * knowledge. Only Apache-2.0 open-weight engines (gpt-oss) are used as teachers.
 * A few topics per run keeps within the engine's rate limits.
 */
export async function teachExamples(perRun = 6): Promise<{ added: number; skipped: number }> {
  const db = supabaseAdmin;
  const done = await everyRow((from, to) => db.from("logic_training_examples").select("question").eq("source", "teacher").order("id").range(from, to));
  const have = new Set(done.map((r) => r.question as string));
  const todo = TEACHER_TOPICS.filter((t) => !have.has(t)).slice(0, perRun);
  const m = logicModel("forge");
  const engines = m.engines.filter((e) => /gpt-oss/.test(e));
  let added = 0;
  let skipped = 0;
  for (const question of todo) {
    const system = [
      "You are writing a model answer that will teach Logic Intelligence Technologies' own language model.",
      "Answer accurately, clearly and concisely, in the same language and script as the question (English, Tamil script, or Tanglish), using only the facts below for anything about LIT. Use exact prices and page paths when they appear. No greetings, no questions back.",
      companyDigest(),
      topicDetail(question, 2000),
      sharedKnowledge(question, 1500, 1),
    ].join("\n\n");
    let answer = "";
    try {
      for await (const ev of streamReply({ provider: "lit", model: m.id, system, turns: [{ role: "user", content: question }], engines, effort: "medium", maxOutput: 900 })) {
        if (ev.type === "text") answer += ev.text;
      }
    } catch {
      skipped++;
      continue;
    }
    answer = redactPersonalData(answer.trim()).slice(0, 8000);
    if (!isUsable(question, answer)) {
      skipped++;
      continue;
    }
    const { error } = await db.from("logic_training_examples").insert({ source: "teacher", question, answer, quality: 1 });
    if (error) skipped++;
    else added++;
  }
  return { added, skipped };
}

/** Every example as JSONL lines: {"question","answer","source","quality"} — no user ids. */
export async function exportExamples(): Promise<string> {
  const lines: string[] = [];
  for (let from = 0; from < 200_000; from += 1000) {
    // Half a file would look like the whole one, so a failed page stops the export.
    const data = await must(supabaseAdmin.from("logic_training_examples").select("question, answer, source, quality, user_id").order("created_at").order("id").range(from, from + 999));
    if (!data.length) break;
    // Clean again on the way out, so rows stored before a rule existed are covered too.
    for (const r of data) {
      const names = r.user_id ? await namesOf(r.user_id as string) : [];
      lines.push(JSON.stringify({ question: redactPersonalData(r.question, names), answer: redactPersonalData(r.answer, names), source: r.source, quality: r.quality }));
    }
    if (data.length < 1000) break;
  }
  return lines.join("\n") + (lines.length ? "\n" : "");
}

/** Signed URL the training job uses to upload a checkpoint into the private logic-models bucket. */
export async function checkpointUploadUrl(name: string): Promise<string | null> {
  const safe = name.replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 120);
  if (!safe) return null;
  const { data } = await supabaseAdmin.storage.from("logic-models").createSignedUploadUrl(`${new Date().toISOString().slice(0, 10)}/${safe}`, { upsert: true });
  return data?.signedUrl ?? null;
}

/**
 * Good/bad reply labels for feedback training (KTO), as JSONL
 * {"prompt","completion","label"}: replies rated with per-reply consent, plus
 * thumbs up/down from opted-in users on chats sent after they opted in.
 * Redacted; no user ids.
 */
export async function exportFeedback(): Promise<string> {
  const db = supabaseAdmin;
  const picked = new Map<string, boolean>(); // message id → label
  const rated = await everyRow((from, to) => db.from("logic_message_ratings").select("message_id, value").eq("consent", true).in("value", [1, -1]).order("id").range(from, to));
  for (const r of rated) picked.set(r.message_id as string, r.value === 1);
  for (const s of await optedInSettings()) {
    const p = (s.prefs ?? {}) as Prefs;
    if (p.improveModel !== true) continue;
    let q = db.from("logic_messages").select("id, feedback").eq("user_id", s.user_id).eq("role", "assistant").in("feedback", [1, -1]).limit(2000);
    if (p.improveAskedAt) q = q.gte("created_at", p.improveAskedAt);
    const { data } = await q;
    for (const m of data ?? []) if (!picked.has(m.id as string)) picked.set(m.id as string, m.feedback === 1);
  }
  const lines: string[] = [];
  for (const [id, label] of picked) {
    const { data: reply } = await db.from("logic_messages").select("conversation_id, created_at, content, user_id, model").eq("id", id).maybeSingle();
    if (!reply || !isTrainableReply(reply.model as string | null)) continue;
    const { data: prev } = await db.from("logic_messages").select("content").eq("conversation_id", reply.conversation_id).eq("role", "user").lt("created_at", reply.created_at).order("created_at", { ascending: false }).limit(1).maybeSingle();
    const names = await namesOf(reply.user_id as string);
    const prompt = redactPersonalData(String(prev?.content ?? ""), names).slice(0, 4000);
    const completion = redactPersonalData(String(reply.content), names).slice(0, 8000);
    if (prompt.trim().split(/\s+/).length < 3 || completion.trim().length < 20) continue;
    lines.push(JSON.stringify({ prompt, completion, label }));
  }
  return lines.join("\n") + (lines.length ? "\n" : "");
}

/**
 * Learning from mistakes: each reply a user rated down (with consent, or from an
 * opted-in user) gets a teacher-written correction, stored as a high-quality
 * training example. The next weekly run learns the right answer.
 */
export async function correctMistakes(perRun = 8): Promise<{ added: number; skipped: number }> {
  const db = supabaseAdmin;
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const bad = new Map<string, string>(); // reply id -> user id

  const rated = await must(db.from("logic_message_ratings").select("message_id, user_id").eq("consent", true).eq("value", -1).gte("created_at", since).limit(500));
  for (const r of rated) bad.set(r.message_id as string, r.user_id as string);

  for (const s of await optedInSettings()) {
    const p = (s.prefs ?? {}) as { improveAskedAt?: string };
    let q = db.from("logic_messages").select("id").eq("user_id", s.user_id).eq("role", "assistant").eq("feedback", -1).gte("created_at", since).limit(200);
    if (p.improveAskedAt) q = q.gte("created_at", p.improveAskedAt);
    const { data } = await q;
    for (const m of data ?? []) bad.set(m.id as string, s.user_id as string);
  }
  if (!bad.size) return { added: 0, skipped: 0 };

  const ids = [...bad.keys()];
  const { data: done } = await db.from("logic_training_examples").select("message_id").in("message_id", ids.map((i) => `fix:${i}`));
  const have = new Set((done ?? []).map((r) => r.message_id as string));
  const todo = ids.filter((i) => !have.has(`fix:${i}`)).slice(0, perRun);

  const m = logicModel("forge");
  const engines = m.engines.filter((e) => /gpt-oss/.test(e));
  let added = 0;
  let skipped = 0;
  for (const id of todo) {
    const userId = bad.get(id)!;
    const { data: reply } = await db.from("logic_messages").select("conversation_id, created_at, content").eq("id", id).maybeSingle();
    if (!reply) { skipped++; continue; }
    const { data: prev } = await db.from("logic_messages").select("content").eq("conversation_id", reply.conversation_id).eq("role", "user").lt("created_at", reply.created_at).order("created_at", { ascending: false }).limit(1).maybeSingle();
    const names = await namesOf(userId);
    const question = redactPersonalData(String(prev?.content ?? ""), names).slice(0, 4000);
    if (question.trim().split(/\s+/).length < 3) { skipped++; continue; }
    const system = [
      "You are writing a model answer that will teach Logic Intelligence Technologies' own language model.",
      "Answer in the same language and script as the question (English, Tamil script, or Tanglish), using only the facts below for anything about LIT. No greetings.",
      correctionInstruction(redactPersonalData(String(reply.content), names)),
      companyDigest(),
      topicDetail(question, 2000),
      sharedKnowledge(question, 1500, 1),
    ].join("\n\n");
    let answer = "";
    try {
      for await (const ev of streamReply({ provider: "lit", model: m.id, system, turns: [{ role: "user", content: question }], engines, effort: "medium", maxOutput: 900 })) {
        if (ev.type === "text") answer += ev.text;
      }
    } catch {
      skipped++;
      continue;
    }
    answer = redactPersonalData(answer.trim(), names).slice(0, 8000);
    if (!isUsable(question, answer)) { skipped++; continue; }
    const { error } = await db.from("logic_training_examples").upsert(
      { source: "correction", user_id: userId, message_id: `fix:${id}`, question, answer, quality: 2 },
      { onConflict: "message_id", ignoreDuplicates: true },
    );
    if (error) skipped++;
    else added++;
  }
  return { added, skipped };
}
