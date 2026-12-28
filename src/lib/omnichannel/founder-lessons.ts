import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { learningOn } from "@/lib/logic/learning/chats-pure";
import { recordFailure } from "@/lib/ops/failure";
import type { InboundMessage } from "./channels";
import { isNo, isYes } from "./founder-actions-pure";
import { lastShown, lessonLine, lessonOrder, type Shown } from "./founder-lessons-pure";
import { detectLanguage } from "./language";

/** The founder and the lessons: "lessons", "forget 12", "forget this", "learn: when somebody asks X, answer Y", and the list on Monday. */
interface Waiting { flow: "lesson"; ask: string; answer: string; at: string }
const lessons = () => supabaseAdmin.from("agent_lessons");
const wait = (msg: InboundMessage, pending: Waiting | null) => must(supabaseAdmin.from("channel_chats").update({ pending }).eq("channel", msg.channel).eq("chat_id", msg.chatId));
export const LESSONS_HELP = "- Lessons: what I learned last. Forget 12, or: forget this. Learn: when somebody asks …, answer …";

/** Null: the message is about something else. `pending` is what his chat waits for. */
export async function runFounderLessons(msg: InboundMessage, pending: unknown, now = new Date()): Promise<string | null> {
  const p = pending as Waiting | null | undefined, open = p?.flow === "lesson" && now.getTime() - Date.parse(p.at) < 60 * 60_000 ? p : null, order = lessonOrder(msg.text);
  if (!order && !(open && (isYes(msg.text) || isNo(msg.text)))) return null;
  try {
    if (open && isNo(msg.text)) { await wait(msg, null); return "All right. I did not learn it."; }
    if (open && isYes(msg.text)) return await learn(msg, open, now);
    if (order!.act === "list") {
      const rows = (await must(lessons().select("number, situation, good_answer, status").order("number", { ascending: false }).limit(10))) as Shown[];
      return rows.length ? `**The last lessons**\n${rows.reverse().map(lessonLine).join("\n")}\n\nAnswer FORGET and the number to switch one off.` : `There are no lessons yet.${learningOn(now) ? "" : " I start on 1 January 2027."}`;
    }
    if (order!.act === "forget") return await forget(msg, order!.number);
    if (order!.act === "how") return "Please write it like this:\nLearn: when somebody asks how long a website takes, answer: it depends on the pages, and we tell you after three short questions.";
    const { ask, answer } = order as { ask: string; answer: string }, { lessonProblem } = await import("@/lib/logic/learning/chats-pure");
    const problem = answer.length < 10 ? "The answer is too short." : lessonProblem({ situation: ask, how_they_ask: ask, good_answer: answer, tone: "in your words", topic: "founder" }, { byFounder: true });
    if (problem) return `**I cannot learn this.** ${problem}`;
    await wait(msg, { flow: "lesson", ask, answer, at: now.toISOString() });
    return `**Shall I learn this?**\nWhen somebody asks: ${ask}\nI answer like this: ${answer}\n\nAnswer **YES** or **NO**.`;
  } catch (error) {
    await recordFailure("founder: lessons", error);
    return "**That did not work.** Please try again in a minute.";
  }
}
async function learn(msg: InboundMessage, w: Waiting, now: Date): Promise<string> {
  const { sameSituation, MAX_WEIGHT } = await import("@/lib/logic/learning/chats-pure"), { knownLessons } = await import("@/lib/logic/learning/chats");
  const situation = w.ask.length < 5 ? `Question: ${w.ask}` : w.ask.slice(0, 200), old = (await knownLessons()).find((k) => sameSituation(k.situation, situation));
  // His own words replace an older answer to the same question, also one that was switched off.
  const row = old
    ? await must(lessons().update({ good_answer: w.answer, weight: Math.min(MAX_WEIGHT, Math.max(old.weight + 1, 3)), status: "on" }).eq("id", old.id).select("number").single())
    : await must(lessons().insert({ situation, how_they_ask: w.ask, good_answer: w.answer, tone: "in the words of Vikash", topic: "founder", weight: 3, language: detectLanguage(w.answer) ?? "english", source_day: now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) }).select("number").single());
  await wait(msg, null);
  return `✅ **Learned as #${row.number}.** ${learningOn(now) ? "I use it from the next chat on." : "I use it from 1 January 2027 on."}`;
}
async function forget(msg: InboundMessage, given: number | null): Promise<string> {
  let number = given;
  if (number === null) {
    const rows = (await must(supabaseAdmin.from("channel_messages").select("body").eq("channel", msg.channel).eq("chat_id", msg.chatId).eq("direction", "out").order("created_at", { ascending: false }).limit(20))) as Array<{ body: string }>;
    number = rows.map((r) => lastShown(r.body)).find((n) => n !== null) ?? null;
  }
  if (number === null) return "Which one? Write LESSONS to see the numbers, then FORGET and the number.";
  const row = await must(lessons().update({ status: "off" }).eq("number", number).select("number, situation").maybeSingle());
  return row ? `✅ **Forgotten: #${row.number}** ${row.situation}\nI do not use it any more, and I do not learn it again. In Admin → AI Lab you can switch it on again.` : `There is no lesson with the number ${number}.`;
}

/** On Monday the morning report ends with what was learned. The report itself never fails because of it. */
export async function mondayLessons(now = new Date()): Promise<string[]> {
  if (!learningOn(now) || now.toLocaleDateString("en-GB", { weekday: "long", timeZone: "Asia/Kolkata" }) !== "Monday") return [];
  try {
    const since = new Date(now.getTime() - 7 * 86_400_000).toISOString();
    const rows = (await must(lessons().select("number, situation, good_answer").eq("status", "on").gte("created_at", since).order("number", { ascending: false }).limit(500))) as Shown[];
    if (!rows.length) return ["", "**What I learned last week: 0**", "Nothing new."];
    return ["", `**What I learned last week: ${rows.length}**`, ...rows.slice(0, 10).reverse().map(lessonLine), "Answer FORGET and the number to remove one."];
  } catch (error) {
    await recordFailure("report: lessons", error);
    return [];
  }
}
