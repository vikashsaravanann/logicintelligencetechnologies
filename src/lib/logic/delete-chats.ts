import "server-only";
import { ATTACH } from "@/config/logic-attachments";
import { db } from "@/lib/logic/server";
import { chatFilePaths } from "@/lib/logic/chat-files";

const PAGE = 1000;

/**
 * Delete one chat, or all of a person's chats, with everything saved about them:
 * messages, the assistant's working state (it holds the message text) and the
 * pictures or scans kept for follow-up questions. Returns false if anything that
 * holds chat text could not be deleted, so the caller never reports success wrongly.
 */
export async function deleteChats(userId: string, conversationId: string | null = null): Promise<boolean> {
  const paths = new Set<string>();
  for (let from = 0; ; from += PAGE) {
    let query = db.from("logic_messages").select("id, attachments").eq("user_id", userId).not("attachments", "is", null);
    if (conversationId) query = query.eq("conversation_id", conversationId);
    const { data, error } = await query.order("id").range(from, from + PAGE - 1);
    if (error) return false;
    for (const row of data ?? []) for (const p of chatFilePaths(userId, row.attachments)) paths.add(p);
    if ((data ?? []).length < PAGE) break;
  }

  for (const table of ["logic_checkpoint_writes", "logic_checkpoints"]) {
    let query = db.from(table).delete().eq("user_id", userId);
    if (conversationId) query = query.eq("thread_id", conversationId);
    const { error } = await query;
    if (error) return false;
  }

  let query = db.from("logic_conversations").delete().eq("user_id", userId);
  if (conversationId) query = query.eq("id", conversationId);
  const { error } = await query;
  if (error) return false;

  const files = [...paths];
  for (let i = 0; i < files.length; i += 100) {
    const { error: fileError } = await db.storage.from(ATTACH.bucket).remove(files.slice(i, i + 100));
    if (fileError) console.warn("[logic] chat files not removed", fileError.message);
  }
  return true;
}
