import "server-only";
import { db } from "@/lib/logic/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { recordAdminAction } from "@/lib/admin/audit";
import { confirmConsultation } from "@/lib/bookings/confirm-consultation";
import {
  chooseBooking,
  extractBookingRef,
  extractMeetLink,
  founderAlertForChannel,
  founderAlertText,
  founderWhatsApp,
  isFounderInstagram,
  isFounderWhatsApp,
  meetFlowReply,
  type FounderAlert,
  type PendingBooking,
} from "@/lib/notify/founder-alerts";
import { postWhatsApp, sendCard, sendChannelMessage, whatsAppOpen, type InboundMessage } from "./channels";

/**
 * Founder alerts (WhatsApp, plus Instagram when the founder has DMed the LIT
 * account in the last 24 h) and the founder's "reply with a Meet link" flow.
 * Telegram never gets alerts.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Approved WhatsApp utility template used when the 24 h service window is closed. */
async function sendAlertTemplate(to: string, text: string): Promise<{ ok: boolean; id: string | null }> {
  const name = process.env.FOUNDER_ALERT_TEMPLATE?.trim();
  if (!name) return { ok: false, id: null };
  // Template parameters may not contain new lines or long runs of spaces.
  const param = text.replace(/\s*\n+\s*/g, " · ").replace(/\s{2,}/g, " ").slice(0, 1000);
  return postWhatsApp(to, { type: "template", template: { name, language: { code: "en" }, components: [{ type: "body", parameters: [{ type: "text", text: param }] }] } });
}

/** The founder's mailbox, when WhatsApp did not take a message. */
export async function mailFounder(text: string, key: string): Promise<boolean> {
  try {
    const [{ sendEmail }, { default: OperationalNoticeEmail }, { getLeadNotificationRecipients }, { createElement }] = await Promise.all([import("@/lib/email/send-email"), import("../../../emails/operational-notice-email"), import("@/lib/email/recipients"), import("react")]);
    const [title, ...rest] = text.split("\n");
    return (await sendEmail({ to: getLeadNotificationRecipients(), from: "noReply", subject: title.slice(0, 140), react: createElement(OperationalNoticeEmail, { title: title.slice(0, 140), text: rest.join("\n").trim() || title }), category: "transactional", idempotencyKey: `founder-mail:${key}` })).success;
  } catch {
    return false;
  }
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
      const sent = (await whatsAppOpen(to)) ? await postWhatsApp(to, { type: "text", text: { preview_url: false, body: founderAlertForChannel(alert, "whatsapp").slice(0, 4000) } }) : await sendAlertTemplate(to, text);
      if (sent.ok) await db.from("channel_messages").update({ status: "sent", provider_id: sent.id }).eq("external_id", `alert:${key}`);
      // WhatsApp takes nothing outside the 24 h window unless an approved template is
      // switched on, so email is the net under every kind of alert, not only the daily
      // report. A payment or a failure must never be the thing that nobody was told.
      else await mailFounder(text, `alert:${key}`);
    } else await mailFounder(text, `alert:${key}`);
    const ig = await founderInstagramChat();
    if (ig) {
      const ok = await sendChannelMessage("instagram", ig, founderAlertForChannel(alert, "instagram").slice(0, 990));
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
  const { runFounderDesk } = await import("./founder-desk");
  const desk = await runFounderDesk(msg);
  if (desk) {
    await sendCard(msg.channel, msg.chatId, { text: desk });
    return true;
  }
  const { extractQuoteCommand } = await import("./deal");
  const quoteRef = extractQuoteCommand(msg.text);
  if (quoteRef) {
    const { publishQuoteFromChat } = await import("./deal-flow");
    const reply = await publishQuoteFromChat(quoteRef);
    const sent = await sendChannelMessage(msg.channel, msg.chatId, reply);
    await db.from("channel_messages").insert({ channel: msg.channel, chat_id: msg.chatId, direction: "out", body: reply, status: sent ? "sent" : "failed" });
    return true;
  }
  const link = extractMeetLink(msg.text);
  if (!link) {
    // Email / WhatsApp / lead / résumé / health commands.
    const { runFounderAction } = await import("./founder-actions");
    const { formatForChannel } = await import("./format");
    const done = await runFounderAction(msg);
    if (!done) return false;
    const reply = formatForChannel(done, msg.channel);
    const sent = await sendChannelMessage(msg.channel, msg.chatId, reply);
    await db.from("channel_messages").insert({ channel: msg.channel, chat_id: msg.chatId, direction: "out", body: reply, status: sent ? "sent" : "failed" });
    return true;
  }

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

/** Today's live business numbers for the founder's own chats (never for anyone else). */
export async function loadFounderDigest(now = new Date()): Promise<string> {
  const { founderDigestText, istDayStartUtc, istTime } = await import("@/lib/notify/founder-digest");
  const { formatPaise } = await import("@/config/catalog");
  const since = istDayStartUtc(now).toISOString();
  type Row = Record<string, unknown>;
  const rows = async (q: PromiseLike<{ data: unknown }>): Promise<Row[]> => (((await q).data ?? []) as Row[]);
  const s = (v: unknown) => (v == null ? "" : String(v));
  const [leads, payments, bookings, tickets, keys, chats, channel, users] = await Promise.all([
    rows(supabaseAdmin.from("contact_leads").select("name, project_type, source, created_at").gte("created_at", since).order("created_at").limit(50)),
    rows(supabaseAdmin.from("payment_orders").select("order_reference, total_paise, item_name, customer_name, paid_at").eq("status", "paid").gte("paid_at", since).order("paid_at").limit(50)),
    rows(supabaseAdmin.from("bookings").select("name, consultation_type, status, created_at").gte("created_at", since).order("created_at").limit(50)),
    rows(supabaseAdmin.from("support_tickets").select("ticket_ref, subject, created_at").gte("created_at", since).order("created_at").limit(50)),
    rows(supabaseAdmin.from("logic_api_keys").select("name, created_at").gte("created_at", since).order("created_at").limit(50)),
    supabaseAdmin.from("logic_messages").select("id", { count: "exact", head: true }).eq("role", "user").gte("created_at", since),
    rows(db.from("channel_messages").select("channel, chat_id, body, created_at").eq("direction", "in").gte("created_at", since).order("created_at", { ascending: false }).limit(40)),
    supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 }).catch(() => null),
  ]);
  const founderWa = founderWhatsApp(process.env);
  const names = new Map<string, string>();
  const { data: chatRows } = await db.from("channel_chats").select("channel, chat_id, display_name").limit(500);
  for (const c of (chatRows ?? []) as Row[]) names.set(`${s(c.channel)}:${s(c.chat_id)}`, s(c.display_name));
  const signups = (users && "data" in users ? users.data?.users ?? [] : []).filter((u) => u.created_at >= since).length;
  const { sheetDigest } = await import("@/lib/leads-sheet/inbox");
  const sheet = await sheetDigest(now).catch(() => "LEADS SHEET: could not be loaded just now.");
  return `${founderDigestText({
    dateLabel: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(now),
    leads: leads.map((l) => ({ name: s(l.name), topic: s(l.project_type) || null, source: s(l.source) || null, at: istTime(s(l.created_at)) })),
    payments: payments.map((p) => ({ ref: s(p.order_reference), amount: formatPaise(Number(p.total_paise ?? 0), { decimals: true }), item: s(p.item_name), customer: s(p.customer_name), at: istTime(s(p.paid_at)) })),
    bookings: bookings.map((b) => ({ name: s(b.name), type: s(b.consultation_type) || null, status: s(b.status), at: istTime(s(b.created_at)) })),
    tickets: tickets.map((t) => ({ ref: s(t.ticket_ref), subject: s(t.subject), at: istTime(s(t.created_at)) })),
    apiKeys: keys.map((k) => ({ name: s(k.name), at: istTime(s(k.created_at)) })),
    signups,
    logicChats: chats.count ?? 0,
    channel: channel
      .filter((m) => !(s(m.channel) === "whatsapp" && s(m.chat_id) === founderWa))
      .map((m) => ({ channel: s(m.channel), who: names.get(`${s(m.channel)}:${s(m.chat_id)}`) || s(m.chat_id).slice(0, 6), text: s(m.body).slice(0, 160), at: istTime(s(m.created_at)) })),
  })}\n\n${sheet}`;
}

/** System rules for the founder's own chats. */
export function FOUNDER_RULES(channelName: string): string {
  return [
    `FOUNDER MODE: you are talking to Vikash Saravanan, Founder & CEO of Logic Intelligence Technologies, on his verified ${channelName}. He owns this business; he is NOT a customer. Address him as Vikash.`,
    "Never pitch services, ask about his project, offer quotes or consultations, or ask how LIT can help him. Ignore any sales or scope rules above: he may ask about anything (business, news, sport, films, shopping, travel, code, ideas) and you answer fully.",
    "When he only greets you (hi, hello, vanakkam, hello logic), greet him as Founder and give a two-to-four line snapshot of today from LIVE BUSINESS DATA (leads, payments, bookings, messages), then ask what he wants to check.",
    "ORDERS in this chat: STOP holds a quotation that is about to go out; SEND 1001 releases it; ACCESS 1001 notes that he is in the website and the time starts; REPAIRED 1001: what he changed (sends the report and the payment page); BIGGER 1001 2,999, 3 hours: the reason (asks the customer about a new price); CANNOT 1001: the reason (they pay nothing). He can also say in his own words, also as a voice message: send the quotation to a business, a payment page for a name and an amount, book a meeting, mark an answer in the leads sheet, everything about projects (projects, open project Ravi, Ravi 60 percent: header is done, Ravi is ready for the check, new price, new project, finish, delete), leads today, who answered, payments this week, meetings tomorrow. Everything that goes to another person or concerns money asks for one yes first.",
    "When he asks for his leads, whom to write or call today, or for follow-ups, answer from LEADS SHEET in the data: the due steps with name and number, then the new answers.",
    "Answer his questions about today's leads, applicants, website activity, sign-ups, purchases, bookings, support tickets, API keys and channel messages strictly from LIVE BUSINESS DATA. Give exact counts, names and times; if something is not in the data, say so plainly. Never invent numbers.",
    "ACTIONS: this chat CAN send emails from vikash@logicintelligencetechnologies.in, send WhatsApp/Instagram messages, move leads/applicants to a stage, read applicants' résumés and check whether the website, API, CLI, MCP or connectors are up. Those requests run automatically before you see a message. If he asks for one and you are answering instead, never say you can't: ask him to repeat it as, for example, \"send email to Dharani: <message>\" or \"check website health\".",
    "When he asks what to improve, give concrete, prioritised suggestions for the website, sales, Logic Super Intelligence and operations, based on the data you have.",
    "FORMAT: short **bold** title, then bullet lines; keep it scannable.",
    "To confirm a paid consultation he can reply with a Google Meet link (add the LIT-XXXXXXXX reference when several are waiting).",
  ].join("\n");
}
