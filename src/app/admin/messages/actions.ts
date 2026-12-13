"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCapabilityAction } from "@/lib/auth/session";
import { recordAdminAction } from "@/lib/admin/audit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { postStaffReplyMessage } from "@/lib/client-portal/messages";

const replySchema = z.object({
  threadId: z.string().min(1).max(200),
  content: z.string().trim().min(1, "Write a message first.").max(4000),
});

/** Super Admin reply to a client thread. Shows in the client's Messages page and notifies them. */
export async function adminReplyToThread(formData: FormData): Promise<void> {
  const session = await requireCapabilityAction("support.reply", "messages.reply");
  const actor = { userId: session.userId, email: session.email, role: session.role };
  const parsed = replySchema.safeParse({ threadId: formData.get("threadId"), content: formData.get("content") });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid message");

  const { data: thread } = await supabaseAdmin
    .from("conversation_threads")
    .select("thread_id, client_email")
    .eq("thread_id", parsed.data.threadId)
    .maybeSingle();
  if (!thread?.client_email) {
    await recordAdminAction({ actor, action: "messages.reply", capability: "support.reply", outcome: "failed", errorCode: "not_found" });
    throw new Error("Conversation not found");
  }

  await postStaffReplyMessage({
    clientEmail: thread.client_email,
    staffEmail: session.email || "hello@logicintelligencetechnologies.in",
    staffName: "Logic Intelligence Technologies",
    staffRole: "Founder's Office",
    content: parsed.data.content,
  });
  await supabaseAdmin.from("conversation_threads").update({ updated_at: new Date().toISOString() }).eq("thread_id", thread.thread_id);
  await supabaseAdmin.from("client_notifications").insert({
    client_email: thread.client_email.toLowerCase(),
    title: "New message from LIT team",
    message: parsed.data.content.slice(0, 200),
    category: "message",
    action_url: "/client/messages",
    action_label: "Open messages",
  });

  await recordAdminAction({
    actor,
    action: "messages.reply",
    capability: "support.reply",
    target: { type: "conversation_thread", id: thread.thread_id },
    outcome: "succeeded",
  });
  revalidatePath("/admin/messages");
}
