import "server-only";
import { db } from "@/lib/logic/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { recordAdminAction } from "@/lib/admin/audit";
import { confirmConsultation } from "@/lib/bookings/confirm-consultation";
import {
  chooseBooking,
  extractBookingRef,
  extractMeetLink,
  founderAlertText,
  founderWhatsApp,
  isFounderInstagram,
  isFounderWhatsApp,
  meetFlowReply,
  type FounderAlert,
  type PendingBooking,
} from "@/lib/notify/founder-alerts";
import { sendChannelMessage, type InboundMessage } from "./channels";

/**
 * Founder alerts (WhatsApp, plus Instagram when the founder has DMed the LIT
 * account in the last 24 h) and the founder's "reply with a Meet link" flow.
 * Telegram never gets alerts.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Approved WhatsApp utility template used when the 24 h service window is closed. */
async function sendAlertTemplate(to: string, text: string): Promise<boolean> {
  const name = process.env.FOUNDER_ALERT_TEMPLATE?.trim();
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!name || !token || !phoneId) return false;
  // Template parameters may not contain new lines or long runs of spaces.
  const param = text.replace(/\s*\n+\s*/g, " · ").replace(/\s{2,}/g, " ").slice(0, 1000);
  const res = await fetch(`https://graph.facebook.com/v23.0/${phoneId}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: { name, language: { code: "en" }, components: [{ type: "body", parameters: [{ type: "text", text: param }] }] },
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  return Boolean(res?.ok);
}

async function founderInstagramChat(): Promise<string | null> {
  const username = process.env.FOUNDER_INSTAGRAM_USERNAME?.trim().replace(/^@/, "");
  if (!username) return null;
  const since = new Date(Date.now() - DAY_MS).toISOString();
  const { data } = await db
    .from("channel_chats")
    .select("chat_id")
    .eq("channel", "instagram")
    .ilike("display_name", username)
    .gte("last_message_at", since)
    .limit(1)
    .maybeSingle();
  return (data as { chat_id?: string } | null)?.chat_id ?? null;
}

/**
 * Sends one alert to the founder. `key` makes it idempotent: the same event
 * (e.g. a webhook retry) never alerts twice. Never throws.
 */
export async function notifyFounder(alert: FounderAlert, key: string): Promise<void> {
  try {
    const to = founderWhatsApp(process.env);
    const text = founderAlertText(alert);
    if (to) {
      const { error } = await db
        .from("channel_messages")
        .insert({ channel: "whatsapp", chat_id: to, direction: "out", body: text, external_id: `alert:${key}`, status: "failed" });
      if (error) return; // already sent for this event
      const sent = (await sendChannelMessage("whatsapp", to, text)) || (await sendAlertTemplate(to, text));
      if (sent) await db.from("channel_messages").update({ status: "sent" }).eq("external_id", `alert:${key}`);
    }
    const ig = await founderInstagramChat();
    if (ig) {
      const ok = await sendChannelMessage("instagram", ig, text.slice(0, 990));
      await db
        .from("channel_messages")
        .insert({ channel: "instagram", chat_id: ig, direction: "out", body: text, external_id: `alert-ig:${key}`, status: ok ? "sent" : "failed" });
    }
  } catch (error) {
    console.warn("[founder-alert] failed", error instanceof Error ? error.message : "unknown");
  }
}

/** Instagram username for a sender, read from the conversation participants; null if unknown. */
export async function instagramUsername(igsid: string): Promise<string | null> {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
  const account = process.env.INSTAGRAM_ACCOUNT_ID?.trim();
  if (!token || !account || !/^\d{5,30}$/.test(igsid) || !/^\d{5,30}$/.test(account)) return null;
  const url = `https://graph.facebook.com/v23.0/${account}/conversations?platform=instagram&user_id=${igsid}&fields=participants`;
  const res = await fetch(url, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(6_000) }).catch(() => null);
  if (!res?.ok) return null;
  const body = (await res.json().catch(() => null)) as { data?: Array<{ participants?: { data?: Array<{ id?: string; username?: string }> } }> } | null;
  const people = body?.data?.[0]?.participants?.data ?? [];
  return people.find((p) => p.id === igsid)?.username ?? null;
}

/**
 * When the founder sends a meeting link on WhatsApp, confirm the matching paid
 * consultation and email the client. Returns true when the message was handled
 * here (the AI should not answer it).
 */
export async function handleFounderCommand(msg: InboundMessage): Promise<boolean> {
  const isFounder =
    (msg.channel === "whatsapp" && isFounderWhatsApp(msg.chatId, process.env)) ||
    (msg.channel === "instagram" && isFounderInstagram(msg.senderName, process.env));
  if (!isFounder) return false;
  const link = extractMeetLink(msg.text);
  if (!link) return false;

  const { data } = await supabaseAdmin
    .from("bookings")
    .select("id, name, consultation_type, slot_time")
    .eq("status", "Pending")
    .order("created_at", { ascending: false })
    .limit(20);
  const choice = chooseBooking((data ?? []) as PendingBooking[], extractBookingRef(msg.text));

  let reply: string;
  if (choice.kind !== "match") {
    reply = meetFlowReply(choice);
  } else {
    const { data: booking } = await supabaseAdmin.from("bookings").select("*").eq("id", choice.booking.id).single();
    const result = booking ? await confirmConsultation(booking, link) : null;
    await recordAdminAction({
      actor: null,
      action: "booking.send_confirmation",
      capability: "bookings.write",
      target: { type: "booking", id: choice.booking.id },
      outcome: result?.ok ? "succeeded" : "failed",
      errorCode: result && !result.ok ? result.errorCode : undefined,
      metadata: { via: msg.channel },
    }).catch(() => undefined);
    reply = result?.ok
      ? meetFlowReply({ kind: "confirmed", booking: choice.booking, email: String(booking?.email ?? "the client") })
      : meetFlowReply({ kind: "failed", booking: choice.booking });
  }
  const sent = await sendChannelMessage(msg.channel, msg.chatId, reply);
  await db.from("channel_messages").insert({ channel: msg.channel, chat_id: msg.chatId, direction: "out", body: reply, status: sent ? "sent" : "failed" });
  return true;
}
