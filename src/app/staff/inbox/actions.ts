"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffCapability } from "@/lib/auth/staff-portal";
import { recordAdminAction } from "@/lib/admin/audit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { sendChannelMessage } from "@/lib/omnichannel/channels";
import { formatForChannel } from "@/lib/omnichannel/format";

const chatSchema = z.object({
  channel: z.enum(["telegram", "whatsapp", "instagram"]),
  chatId: z.string().trim().min(1).max(64),
});

/** Staff reply into a Telegram or WhatsApp chat (needs the support.reply grant). */
export async function staffReplyInChannel(formData: FormData): Promise<void> {
  const ctx = await requireStaffCapability("support.reply", "/staff/inbox");
  const parsed = chatSchema
    .extend({ content: z.string().trim().min(1, "Write a message first.").max(3500) })
    .safeParse({ channel: formData.get("channel"), chatId: formData.get("chatId"), content: formData.get("content") });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid message");
  const { channel, chatId, content } = parsed.data;
  // Same styling as the AI's replies; also keeps Telegram's HTML mode safe for "<" and "&".
  const sent = await sendChannelMessage(channel, chatId, formatForChannel(content, channel));
  await supabaseAdmin.from("channel_messages").insert({
    channel,
    chat_id: chatId,
    direction: "out",
    body: content,
    status: sent ? "sent" : "failed",
    sent_by: ctx.userId,
  });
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
    actor: { userId: ctx.userId, email: ctx.email, role: ctx.role },
    action: "inbox.reply",
    capability: "support.reply",
    target: { type: "channel_chat", id: `${channel}:${chatId}` },
    outcome: sent ? "succeeded" : "failed",
    errorCode: sent ? undefined : "send_failed",
  });
  revalidatePath("/staff/inbox");
}

/** Pause or resume automatic AI replies for one chat. */
export async function staffSetAiPaused(formData: FormData): Promise<void> {
  const ctx = await requireStaffCapability("support.reply", "/staff/inbox");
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
    actor: { userId: ctx.userId, email: ctx.email, role: ctx.role },
    action: "inbox.takeover",
    capability: "support.reply",
    target: { type: "channel_chat", id: `${channel}:${chatId}` },
    outcome: "succeeded",
  });
  revalidatePath("/staff/inbox");
}
