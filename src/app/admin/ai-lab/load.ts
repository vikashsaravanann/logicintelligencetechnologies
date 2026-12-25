import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { SKILL_CURRICULUM } from "@/lib/logic/learning/pure";

export type AiLabSnapshot = {
  examples: { conversation: number; rating: number; teacher: number; correction: number };
  optedIn: number;
  lastExampleAt: string | null;
  checkpoints: { name: string; size: number; updatedAt: string | null }[];
  scores: { day: string; score: number | null }[];
  curriculum: { unit: string; done: number; total: number }[];
};

async function count(source: string): Promise<number> {
  const { count: n } = await supabaseAdmin.from("logic_training_examples").select("id", { count: "exact", head: true }).eq("source", source);
  return n ?? 0;
}

/** The curriculum questions that have a teacher answer. Read in pages, because one request returns at most 1,000 rows. */
async function taughtQuestions(): Promise<Set<string>> {
  const found = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const data = await must(supabaseAdmin.from("logic_training_examples").select("question").eq("source", "teacher").order("id").range(from, from + 999));
    for (const row of data ?? []) found.add(row.question as string);
    if (!data || data.length < 1000) return found;
  }
}

export async function loadAiLab(): Promise<AiLabSnapshot> {
  const [conversation, rating, teacher, correction, opted, last, days, taught] = await Promise.all([
    count("conversation"),
    count("rating"),
    count("teacher"),
    count("correction"),
    supabaseAdmin.from("user_settings").select("user_id", { count: "exact", head: true }).eq("prefs->>improveModel", "true"),
    supabaseAdmin.from("logic_training_examples").select("created_at").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabaseAdmin.storage.from("logic-models").list("", { limit: 20, sortBy: { column: "name", order: "desc" } }),
    taughtQuestions(),
  ]);
  const have = taught;
  const curriculum = SKILL_CURRICULUM.map((u) => ({ unit: u.unit, done: u.questions.filter((q) => have.has(q)).length, total: u.questions.length }));
  const checkpoints: AiLabSnapshot["checkpoints"] = [];
  const scores: AiLabSnapshot["scores"] = [];
  for (const d of (days.data ?? []).slice(0, 12)) {
    const { data: files } = await supabaseAdmin.storage.from("logic-models").list(d.name, { limit: 20 });
    for (const f of files ?? []) checkpoints.push({ name: `${d.name}/${f.name}`, size: Number(f.metadata?.size ?? 0), updatedAt: f.updated_at ?? null });
    const scoreFile = (files ?? []).find((f) => f.name.endsWith("score.json"));
    let score: number | null = null;
    if (scoreFile) {
      const { data: blob } = await supabaseAdmin.storage.from("logic-models").download(`${d.name}/${scoreFile.name}`);
      try {
        score = blob ? (JSON.parse(await blob.text()) as { score?: number }).score ?? null : null;
      } catch {
        score = null;
      }
    }
    scores.push({ day: d.name, score });
  }
  return {
    examples: { conversation, rating, teacher, correction },
    optedIn: opted.count ?? 0,
    lastExampleAt: (last.data?.created_at as string | undefined) ?? null,
    checkpoints,
    scores,
    curriculum,
  };
}
