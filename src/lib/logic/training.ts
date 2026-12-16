import "server-only";
import { db } from "@/lib/logic/server";
import { scrub } from "@/lib/logic/scrub";

/**
 * Training dataset for improving Logic Super Intelligence.
 * Only people who said yes are included: the "Improve Logic Super Intelligence"
 * setting (prefs.improveModel) or the consent box on a rating. Personal details
 * (emails, phone numbers, card/ID-like numbers, keys) are masked before export.
 */
const MAX_CONVERSATIONS = 2000;

type Msg = { id: string; conversation_id: string; role: string; content: string; model: string | null; feedback: number | null; attachments: unknown; created_at: string };

export async function buildTrainingExport(): Promise<string> {
  const [{ data: optedIn }, { data: consented }] = await Promise.all([
    db.from("user_settings").select("user_id").eq("prefs->>improveModel", "true").limit(5000),
    db.from("logic_message_ratings").select("message_id, user_id, value, reasons, comment").eq("consent", true).limit(5000),
  ]);
  const users = new Set(((optedIn ?? []) as { user_id: string }[]).map((r) => r.user_id));
  const ratings = (consented ?? []) as { message_id: string; user_id: string; value: number; reasons: string[] | null; comment: string | null }[];
  const ratingByMsg = new Map(ratings.map((r) => [r.message_id, r]));

  const convoIds = new Set<string>();
  if (users.size) {
    const { data } = await db.from("logic_conversations").select("id").in("user_id", [...users]).order("updated_at", { ascending: false }).limit(MAX_CONVERSATIONS);
    for (const c of (data ?? []) as { id: string }[]) convoIds.add(c.id);
  }
  if (ratings.length) {
    const { data } = await db.from("logic_messages").select("conversation_id").in("id", ratings.map((r) => r.message_id).slice(0, 1000));
    for (const m of (data ?? []) as { conversation_id: string }[]) convoIds.add(m.conversation_id);
  }

  const lines: string[] = [];
  const ids = [...convoIds].slice(0, MAX_CONVERSATIONS);
  for (let i = 0; i < ids.length; i += 100) {
    const { data } = await db
      .from("logic_messages")
      .select("id, conversation_id, role, content, model, feedback, attachments, created_at")
      .in("conversation_id", ids.slice(i, i + 100))
      .order("created_at", { ascending: true })
      .limit(20_000);
    const byConvo = new Map<string, Msg[]>();
    for (const m of (data ?? []) as Msg[]) byConvo.set(m.conversation_id, [...(byConvo.get(m.conversation_id) ?? []), m]);
    for (const [conversationId, msgs] of byConvo) {
      const messages = msgs
        .filter((m) => (m.role === "user" || m.role === "assistant") && m.content?.trim())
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
      if (messages.length >= 2) lines.push(JSON.stringify({ conversation: conversationId, messages }));
    }
  }
  return lines.join("\n") + (lines.length ? "\n" : "");
}
