"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isStaffRole } from "@/config/roles";
import { requireCapabilityAction } from "@/lib/auth/session";
import { recordAdminAction } from "@/lib/admin/audit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { sendChannelMessage } from "@/lib/omnichannel/channels";
import { notifyStaff } from "@/lib/staff/notifications";
import { formatForChannel } from "@/lib/omnichannel/format";

const CHANNEL_NAMES = { telegram: "Telegram", whatsapp: "WhatsApp", instagram: "Instagram" } as const;

const chatSchema = z.object({
  channel: z.enum(["telegram", "whatsapp", "instagram"]),
  chatId: z.string().trim().min(1).max(64),
});

/** Team reply into a Telegram or WhatsApp chat. WhatsApp only delivers within 24 h of the customer's last message. */
export async function replyInChannel(formData: FormData): Promise<void> {
  const session = await requireCapabilityAction("support.reply", "inbox.reply");
  const actor = { userId: session.userId, email: session.email, role: session.role };
  const parsed = chatSchema
    .extend({ content: z.string().trim().min(1, "Write a message first.").max(3500) })
    .safeParse({ channel: formData.get("channel"), chatId: formData.get("chatId"), content: formData.get("content") });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid message");
  const { channel, chatId, content } = parsed.data;
  // Same styling as the AI's replies; also keeps Telegram's HTML mode safe for "<" and "&".
  const sent = await sendChannelMessage(channel, chatId, formatForChannel(content, channel));
  const { error: logError } = await supabaseAdmin.from("channel_messages").insert({
    channel,
    chat_id: chatId,
    direction: "out",
    body: content,
    status: sent ? "sent" : "failed",
    sent_by: session.userId,
  });
  if (logError) console.error("[inbox] reply not saved to the chat:", logError.message);
  if (sent) {
    await supabaseAdmin
      .from("channel_chats")
      .update({ handoff_answered_at: new Date().toISOString() })
      .eq("channel", channel)
      .eq("chat_id", chatId)
      .not("handoff_requested_at", "is", null)
      .is("handoff_answered_at", null);
  }
  await recordAdminAction({
    actor,
    action: "inbox.reply",
    capability: "support.reply",
    target: { type: "channel_chat", id: `${channel}:${chatId}` },
    outcome: sent ? "succeeded" : "failed",
    errorCode: sent ? undefined : "send_failed",
  });
  revalidatePath("/admin/inbox");
}

/** Pause or resume automatic AI replies for one chat (human takeover). */
export async function setAiPaused(formData: FormData): Promise<void> {
  const session = await requireCapabilityAction("support.reply", "inbox.takeover");
  const parsed = chatSchema.extend({ paused: z.enum(["true", "false"]) }).safeParse({
    channel: formData.get("channel"),
    chatId: formData.get("chatId"),
    paused: formData.get("paused"),
  });
  if (!parsed.success) throw new Error("Invalid request");
  const { channel, chatId, paused } = parsed.data;
  // Whoever takes over a chat must be sure that the automatic replies really stopped.
  await must(supabaseAdmin
    .from("channel_chats")
    .update(paused === "true" ? { ai_paused: true } : { ai_paused: false, handoff_requested_at: null, handoff_answered_at: null, handoff_reminders: 0 })
    .eq("channel", channel)
    .eq("chat_id", chatId));
  await recordAdminAction({
    actor: { userId: session.userId, email: session.email, role: session.role },
    action: "inbox.takeover",
    capability: "support.reply",
    target: { type: "channel_chat", id: `${channel}:${chatId}` },
    outcome: "succeeded",
  });
  revalidatePath("/admin/inbox");
}

/** Give a chat to one team member, who gets a notice in the staff workspace. An empty choice removes the assignment. */
export async function assignChat(formData: FormData): Promise<void> {
  const session = await requireCapabilityAction("support.reply", "inbox.assign");
  const parsed = chatSchema.extend({ assignedTo: z.union([z.literal(""), z.string().uuid()]) }).safeParse({
    channel: formData.get("channel"),
    chatId: formData.get("chatId"),
    assignedTo: formData.get("assignedTo") ?? "",
  });
  if (!parsed.success) throw new Error("Invalid request");
  const { channel, chatId } = parsed.data;
  const assignee = parsed.data.assignedTo || null;
  if (assignee) {
    const { data: member } = await supabaseAdmin.from("profiles").select("role").eq("id", assignee).maybeSingle();
    if (!isStaffRole(member?.role)) throw new Error("Choose a member of the team.");
  }
  const at = new Date().toISOString();
  const { data: chat, error } = await supabaseAdmin
    .from("channel_chats")
    .update({ assigned_to: assignee, assigned_at: assignee ? at : null })
    .eq("channel", channel)
    .eq("chat_id", chatId)
    .select("display_name")
    .maybeSingle();
  if (error || !chat) throw new Error("The chat could not be assigned. Please try again.");
  if (assignee && assignee !== session.userId) {
    await notifyStaff({
      recipientUserId: assignee,
      eventType: "client.message",
      title: `A ${CHANNEL_NAMES[channel]} chat was assigned to you`,
      summary: `Please answer ${chat.display_name || "the customer"}.`,
      actionUrl: `/staff/inbox?chat=${encodeURIComponent(`${channel}:${chatId}`)}`,
      idempotencyKey: `chat-assign:${channel}:${chatId}:${assignee}:${at}`,
    });
  }
  await recordAdminAction({
    actor: { userId: session.userId, email: session.email, role: session.role },
    action: "inbox.assign",
    capability: "support.reply",
    target: { type: "channel_chat", id: `${channel}:${chatId}` },
    outcome: "succeeded",
    metadata: { assignedTo: assignee },
  });
  revalidatePath("/admin/inbox");
}
