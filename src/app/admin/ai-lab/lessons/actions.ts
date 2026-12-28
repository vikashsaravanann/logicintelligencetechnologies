"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCapabilityAction } from "@/lib/auth/session";
import { recordAdminAction } from "@/lib/admin/audit";
import { lessonProblem } from "@/lib/logic/learning/chats-pure";
import { supabaseAdmin } from "@/lib/supabase/admin";

const Change = z.discriminatedUnion("what", [
  z.object({ what: z.literal("on"), id: z.string().uuid() }),
  z.object({ what: z.literal("off"), id: z.string().uuid() }),
  z.object({ what: z.literal("delete"), id: z.string().uuid() }),
  z.object({ what: z.literal("answer"), id: z.string().uuid(), text: z.string().trim().min(10, "Please write at least 10 letters.").max(600, "Please write at most 600 letters.") }),
]);

/** Switches a lesson on or off, deletes it, or saves another answer. Returns a problem in words, or null. */
export async function changeLesson(input: unknown): Promise<string | null> {
  const session = await requireCapabilityAction("support.reply", "lessons.change");
  const parsed = Change.safeParse(input);
  if (!parsed.success) return parsed.error.issues[0]?.message ?? "This did not work.";
  const c = parsed.data, table = supabaseAdmin.from("agent_lessons");
  if (c.what === "answer") {
    const { data: old } = await supabaseAdmin.from("agent_lessons").select("situation, how_they_ask, tone, topic").eq("id", c.id).maybeSingle();
    if (!old) return "This lesson is not there any more.";
    const problem = lessonProblem({ ...(old as { situation: string; how_they_ask: string; tone: string; topic: string }), good_answer: c.text }, { byFounder: true });
    if (problem) return `Not saved. ${problem}`;
  }
  const { error } = await (c.what === "delete" ? table.delete().eq("id", c.id) : table.update(c.what === "answer" ? { good_answer: c.text } : { status: c.what }).eq("id", c.id));
  await recordAdminAction({ actor: { userId: session.userId, email: session.email, role: session.role }, action: "lessons.change", capability: "support.reply", target: { type: "agent_lesson", id: c.id }, outcome: error ? "failed" : "succeeded", metadata: { what: c.what } });
  if (error) return "Not saved. Please try again.";
  revalidatePath("/admin/ai-lab/lessons");
  return null;
}
