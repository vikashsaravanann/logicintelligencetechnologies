import "server-only";
import { everyRow, must } from "@/lib/supabase/read";
import { db } from "@/lib/logic/server";
import { isTrainableReply } from "@/lib/logic/learning/pure";
import { scrub } from "@/lib/logic/scrub";

/**
 * Training dataset for improving Logic Super Intelligence.
 * Only people who said yes are included: the "Improve Logic Super Intelligence"
 * setting (prefs.improveModel) or the consent box on a rating. Personal details
 * (emails, phone numbers, card/ID-like numbers, keys) are masked before export.
 */
const MAX_CONVERSATIONS = 2000;

type Msg = { id: string; conversation_id: string; role: string; content: string; model: string | null; feedback: number | null; attachments: unknown; created_at: string };

type ConsentedRating = { message_id: string; user_id: string; value: number; reasons: string[] | null; comment: string | null };

export async function buildTrainingExport(): Promise<string> {
  const [optedIn, ratings] = await Promise.all([
    everyRow<{ user_id: string; prefs: { improveAskedAt?: string } | null }>((from, to) => db.from("user_settings").select("user_id, prefs").eq("prefs->>improveModel", "true").order("user_id").range(from, to)),
    everyRow<ConsentedRating>((from, to) => db.from("logic_message_ratings").select("message_id, user_id, value, reasons, comment").eq("consent", true).order("id").range(from, to)),
  ]);
  const ratingByMsg = new Map(ratings.map((r) => [r.message_id, r]));

  // Conversation → the moment from which it may be used. The switch covers only what was written after it was turned on;
  // the box on a rating covers the conversation that the rated reply came from.
  const usableFrom = new Map<string, string>();
  for (const person of optedIn) {
    const chats = await must(db.from("logic_conversations").select("id").eq("user_id", person.user_id).order("updated_at", { ascending: false }).limit(1000));
    for (const chat of chats as { id: string }[]) usableFrom.set(chat.id, person.prefs?.improveAskedAt ?? "");
    if (usableFrom.size >= MAX_CONVERSATIONS) break;
  }
  for (let i = 0; i < ratings.length; i += 200) {
    const rated = await must(db.from("logic_messages").select("conversation_id").in("id", ratings.slice(i, i + 200).map((r) => r.message_id)));
    for (const m of rated as { conversation_id: string }[]) usableFrom.set(m.conversation_id, "");
  }

  const lines: string[] = [];
  for (const [conversationId, from] of [...usableFrom].slice(0, MAX_CONVERSATIONS)) {
    const msgs = await everyRow<Msg>((start, end) => {
      const query = db.from("logic_messages").select("id, conversation_id, role, content, model, feedback, attachments, created_at").eq("conversation_id", conversationId);
      return (from ? query.gte("created_at", from) : query).order("created_at").order("id").range(start, end);
    });
    const messages = msgs
      // Replies of other companies' models and replies made with a person's own key are never used for training.
      .filter((m) => m.content?.trim() && (m.role === "user" || (m.role === "assistant" && isTrainableReply(m.model))))
      .map((m) => {
        const files = Array.isArray(m.attachments) ? (m.attachments as { name?: string; text?: string }[]).filter((a) => a.text) : [];
        const r = ratingByMsg.get(m.id);
        return {
          role: m.role,
          content: scrub(m.content),
          ...(m.role === "assistant" && m.model ? { model: m.model } : {}),
          ...(files.length ? { files: files.map((f) => ({ name: f.name ?? "file", text: scrub(f.text ?? "") })) } : {}),
          ...(r ? { rating: r.value, reasons: r.reasons ?? [], comment: r.comment ? scrub(r.comment) : undefined } : m.feedback ? { rating: m.feedback } : {}),
        };
      });
    if (messages.some((m) => m.role === "user") && messages.some((m) => m.role === "assistant")) lines.push(JSON.stringify({ conversation: conversationId, messages }));
  }
  return lines.join("\n") + (lines.length ? "\n" : "");
}
