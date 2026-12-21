import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { DEFAULT_SETTINGS } from "@/config/logic-ai";
import { logicModel } from "@/config/logic-models";
import { buildSystemPrompt, db } from "@/lib/logic/server";
import { streamReply, type ChatTurn } from "@/lib/logic/providers";
import { clip, companyDigest, topicDetail } from "@/lib/logic/knowledge";
import { telegramCommandToPrompt } from "./telegram-profile";
import { channelLeadSignal, formatForChannel, stripTelegramHtml } from "./format";
import { liveLookupRich, liveNeed } from "@/lib/logic/live-search";

/**
 * Real messaging channels: Telegram Bot API, WhatsApp Cloud API and
 * Instagram Direct (Instagram API with Instagram Login).
 * Inbound messages are checked (secret header / Meta signature), stored in
 * channel_messages, answered by Logic Super Intelligence and sent back.
 */

export type LiveChannel = "telegram" | "whatsapp" | "instagram";

export type InboundMessage = {
  channel: LiveChannel;
  /** Telegram chat id, WhatsApp sender phone (wa_id) or Instagram-scoped user id. */
  chatId: string;
  /** Provider message id; used to ignore retries of the same message. */
  externalId: string;
  senderName: string | null;
  text: string;
};

const MAX_REPLY_CHARS = { telegram: 4000, whatsapp: 3800, instagram: 990 } as const;
const HISTORY_TURNS = 8;
const PER_MINUTE_LIMIT = 8;

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// ---------------------------------------------------------------- verification

/** Telegram sends the secret we set with setWebhook in this header. */
export function verifyTelegram(request: Request): boolean {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  const got = request.headers.get("x-telegram-bot-api-secret-token")?.trim() ?? "";
  return Boolean(secret) && safeEqual(got, secret as string);
}

function signatureMatches(secret: string | undefined, rawBody: string, header: string | null): boolean {
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(rawBody, "utf8").digest("hex")}`;
  return safeEqual(header, expected);
}

/** Meta signs every webhook body with the app secret (X-Hub-Signature-256). */
export function verifyMetaSignature(rawBody: string, header: string | null): boolean {
  return signatureMatches(process.env.META_APP_SECRET?.trim(), rawBody, header);
}

/** Instagram Login apps sign with the Instagram app secret; Facebook Login apps with the Meta app secret. */
export function verifyInstagramSignature(rawBody: string, header: string | null): boolean {
  const secret = process.env.INSTAGRAM_APP_SECRET?.trim() || process.env.META_APP_SECRET?.trim();
  return signatureMatches(secret, rawBody, header);
}

/** Meta's one-time GET handshake when a webhook URL is saved. Each channel has its own verify token. */
export function metaHandshake(channel: "whatsapp" | "instagram", url: URL): string | null {
  const token = (channel === "instagram" ? process.env.INSTAGRAM_VERIFY_TOKEN : process.env.WHATSAPP_VERIFY_TOKEN)?.trim();
  if (!token) return null;
  if (url.searchParams.get("hub.mode") !== "subscribe") return null;
  if (url.searchParams.get("hub.verify_token") !== token) return null;
  return url.searchParams.get("hub.challenge");
}

/** Kept for existing callers. */
export function whatsappHandshake(url: URL): string | null {
  return metaHandshake("whatsapp", url);
}

// --------------------------------------------------------------------- parsing

type TelegramUpdate = {
  update_id?: number;
  message?: {
    message_id?: number;
    text?: string;
    caption?: string;
    chat?: { id?: number; type?: string };
    from?: { first_name?: string; last_name?: string; username?: string; is_bot?: boolean };
  };
};

export function parseTelegram(body: unknown): InboundMessage | null {
  const u = body as TelegramUpdate;
  const m = u?.message;
  const chatId = m?.chat?.id;
  if (!m || chatId === undefined || m.from?.is_bot) return null;
  // Private chats only; group chats are ignored until an admin turns them on.
  if (m.chat?.type && m.chat.type !== "private") return null;
  // Menu commands (/services, /book…) become the question the bot should answer.
  const text = telegramCommandToPrompt((m.text ?? m.caption ?? "").trim());
  const name = [m.from?.first_name, m.from?.last_name].filter(Boolean).join(" ") || m.from?.username || null;
  return {
    channel: "telegram",
    chatId: String(chatId),
    externalId: `tg:${chatId}:${m.message_id ?? u.update_id ?? Date.now()}`,
    senderName: name,
    text: text || "[non-text message]",
  };
}

type WhatsAppPayload = {
  entry?: Array<{
    changes?: Array<{
      value?: {
        metadata?: { phone_number_id?: string };
        contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
        messages?: Array<{
          id?: string;
          from?: string;
          type?: string;
          text?: { body?: string };
          button?: { text?: string };
          interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } };
        }>;
      };
    }>;
  }>;
};

const SILENT_WHATSAPP_TYPES: ReadonlySet<string> = new Set(["revoke", "reaction", "system", "unsupported", "ephemeral", "request_welcome"]);

export function parseWhatsApp(body: unknown): InboundMessage[] {
  const out: InboundMessage[] = [];
  const ownNumber = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  for (const entry of (body as WhatsAppPayload)?.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const v = change.value;
      if (!v?.messages?.length) continue; // status updates (sent/delivered/read) are ignored
      if (ownNumber && v.metadata?.phone_number_id && v.metadata.phone_number_id !== ownNumber) continue;
      for (const msg of v.messages) {
        if (!msg.id || !msg.from) continue;
        // Deleted messages, reactions and system notices are not questions: never answer them.
        if (msg.type && SILENT_WHATSAPP_TYPES.has(msg.type)) continue;
        const contact = v.contacts?.find((c) => c.wa_id === msg.from);
        const text =
          msg.text?.body ??
          msg.button?.text ??
          msg.interactive?.button_reply?.title ??
          msg.interactive?.list_reply?.title ??
          `[${msg.type ?? "non-text"} message]`;
        out.push({
          channel: "whatsapp",
          chatId: msg.from,
          externalId: `wa:${msg.id}`,
          senderName: contact?.profile?.name ?? null,
          text: text.trim(),
        });
      }
    }
  }
  return out;
}

type InstagramPayload = {
  object?: string;
  entry?: Array<{
    id?: string;
    messaging?: Array<{
      sender?: { id?: string };
      recipient?: { id?: string };
      message?: { mid?: string; text?: string; is_echo?: boolean; attachments?: Array<{ type?: string }> };
    }>;
  }>;
};

export function parseInstagram(body: unknown): InboundMessage[] {
  const out: InboundMessage[] = [];
  const p = body as InstagramPayload | null;
  if (p?.object !== "instagram") return out;
  for (const entry of p.entry ?? []) {
    for (const ev of entry.messaging ?? []) {
      const m = ev.message;
      const from = ev.sender?.id;
      // Echoes of our own replies, reads and reactions carry no new message from a person.
      if (!m?.mid || m.is_echo || !from || from === entry.id) continue;
      const text = m.text?.trim() || `[${m.attachments?.[0]?.type ?? "non-text"} message]`;
      out.push({ channel: "instagram", chatId: from, externalId: `ig:${m.mid}`, senderName: null, text });
    }
  }
  return out;
}

// --------------------------------------------------------------------- sending

/** Channels show plain text: drop Markdown symbols the apps would print literally. */
export function toPlainText(markdown: string): string {
  return markdown
    .replace(/```[a-z]*\n?/gi, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(^|\s)\*(\S[^*]*?)\*(?=\s|$)/g, "$1$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, "$1 ($2)")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function sendTelegram(chatId: string, text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return false;
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (res?.ok) return true;
  // Telegram rejects malformed HTML (400): resend the same words without tags.
  const plain = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: stripTelegramHtml(text), disable_web_page_preview: true }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  return Boolean(plain?.ok);
}

async function telegramTyping(chatId: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return;
  await fetch(`https://api.telegram.org/bot${token}/sendChatAction`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, action: "typing" }),
    signal: AbortSignal.timeout(5_000),
  }).catch(() => null);
}

async function sendWhatsApp(to: string, text: string): Promise<boolean> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneId) return false;
  const res = await fetch(`https://graph.facebook.com/v23.0/${phoneId}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, type: "text", text: { preview_url: false, body: text } }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  return Boolean(res?.ok);
}

/**
 * Where Instagram replies are sent. A Business Settings system-user token works
 * on Facebook Graph with the Instagram account id; an Instagram-login token
 * uses graph.instagram.com/me.
 */
export function instagramSendUrl(env: Readonly<Record<string, string | undefined>>): string {
  const id = env.INSTAGRAM_ACCOUNT_ID?.trim() ?? "";
  return /^\d{5,25}$/.test(id) ? `https://graph.facebook.com/v23.0/${id}/messages` : "https://graph.instagram.com/v23.0/me/messages";
}

async function sendInstagram(recipientId: string, text: string): Promise<boolean> {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
  if (!token) return false;
  const res = await fetch(instagramSendUrl(process.env), {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ recipient: { id: recipientId }, message: { text } }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  return Boolean(res?.ok);
}

export async function sendChannelMessage(channel: LiveChannel, chatId: string, text: string): Promise<boolean> {
  const body = clip(text, MAX_REPLY_CHARS[channel]);
  if (channel === "telegram") return sendTelegram(chatId, body);
  if (channel === "instagram") return sendInstagram(chatId, body);
  return sendWhatsApp(chatId, body);
}

const CHANNEL_NAME: Record<LiveChannel, string> = { telegram: "Telegram", whatsapp: "WhatsApp", instagram: "Instagram Direct" };

// ------------------------------------------------------------------- answering

const CHANNEL_RULES = (channel: LiveChannel) =>
  [
    `CHANNEL: you are replying inside ${CHANNEL_NAME[channel]} as the official Logic Intelligence Technologies assistant, like a friendly, professional member of the LIT team.`,
    channel === "instagram" ? "Instagram messages must stay under 900 characters." : "Keep each reply under 1,200 characters.",
    "FORMAT: start with a short **bold title** when the answer has structure; use **bold** for key words, short bullet lists (- item) or numbered steps; one idea per line; no tables, no # headings, no long paragraphs. Greetings and one-line answers need no title.",
    "Reply in the same language and style the person uses (English, Tamil or Tanglish).",
    "SALES FLOW: answer exactly what they asked first, then move the conversation forward one step at a time: understand their business and the problem they want solved, ask ONE short question at a time (what they need, who it is for, timeline, budget range), show how LIT solves it with the relevant service and starting price, and when they are interested offer the ₹49 consultation (https://www.logicintelligencetechnologies.in/book-consultation) or a quotation. Never pressure, never invent prices or promises, never say anything is free.",
    "PROPOSAL → QUOTATION: when someone clearly wants to go ahead with a project, collect their name, business name and email (one question at a time), then tell them a written **proposal** (scope, deliverables and timeline, no prices) will be emailed to them. The system emails the proposal and its link automatically; never paste proposal or quotation links yourself and never put amounts in a proposal. After they have seen the proposal and are happy, ask: \"Shall I send you the quotation with pricing, maintenance plans and the online payment link?\" A yes starts the quotation; it reaches their email within **24 hours**.",
    "SUPPORT (existing clients): be calm and helpful, collect what went wrong, the website or product, and their email, then point them to https://www.logicintelligencetechnologies.in/support for a ticket; urgent issues are reviewed within **24 hours**.",
    "JOBS / INTERNSHIPS (act as a professional HR executive): thank them for their interest in the specific role, collect name, role, experience/skills, email and resume link if they have one (one or two questions at a time), then confirm with a **What happens next** line: the hiring team reviews every profile and contacts shortlisted candidates within **24–48 hours**; open roles are at https://www.logicintelligencetechnologies.in/careers. Never promise selection, interviews or salary.",
    "PARTNERSHIP / COLLABORATION: collect name, organisation, what they propose and email, then confirm the founder's office will review and reply within **24–48 hours**.",
    "Once you have someone's details for a project, job or partnership, always close with a clear **What happens next** line and the **24–48 hours** timeline.",
    "TONE: warm and human, like a helpful Coimbatore team member, never robotic. Match the person: English → clear professional English; Tanglish (Tamil in English letters) → friendly Tanglish; Tamil script → Tamil. Use their name when known. Emojis: at most one, only on greetings or thanks.",
    "EXAMPLES — Tanglish: \"Vanakkam Ravi! 🙏 Website venuma? Super. Unga business enna, and website-la enna enna pages venum nu sollunga, I'll suggest the right package.\" English: \"Hi Priya, thanks for reaching out! For a clinic website our **Business Website** starts at ₹25,000. What would you like patients to do on it, book appointments or just find you?\"",
    "Questions about support, plans, pricing, products or the company: answer from the knowledge only, precisely, then offer the next step.",
    "Never ask for passwords, OTPs, card or bank details.",
  ].filter(Boolean).join("\n");

const GREETING =
  "Hi! I'm Logic Super Intelligence from Logic Intelligence Technologies, Coimbatore.\n\nAsk me about our services, prices, products (Logic Voice, Groundline, Health Care, Campus Drivers) or anything else. For a project discussion you can book a ₹49 consultation: https://www.logicintelligencetechnologies.in/book-consultation";

async function history(channel: LiveChannel, chatId: string): Promise<ChatTurn[]> {
  const { data } = await db
    .from("channel_messages")
    .select("direction, body")
    .eq("channel", channel)
    .eq("chat_id", chatId)
    .order("created_at", { ascending: false })
    .limit(HISTORY_TURNS + 1);
  const rows = ((data ?? []) as Array<{ direction: string; body: string }>).reverse();
  // The newest inbound row is the current message; it is added separately.
  rows.pop();
  return rows.map((r) => ({ role: r.direction === "in" ? "user" : "assistant", content: r.body }));
}

export async function generateChannelReply(msg: InboundMessage): Promise<string> {
  if (/^\/(start|help)\b/i.test(msg.text)) return GREETING;
  const model = logicModel("core");
  const need = liveNeed(msg.text);
  const live = need ? await liveLookupRich(msg.text, need).catch(() => ({ text: null, sources: [] })) : null;
  const knowledge = [
    clip(companyDigest(), 3200),
    topicDetail(msg.text, 1400),
    live ? (live.text ? `LIVE WEB RESULTS (explain in your own words, no links):\n${clip(live.text, 2400)}` : "LIVE WEB RESULTS: the live sources did not respond just now.") : "",
  ].filter(Boolean).join("\n\n");
  const { isFounderInstagram, isFounderWhatsApp } = await import("@/lib/notify/founder-alerts");
  const founder =
    (msg.channel === "whatsapp" && isFounderWhatsApp(msg.chatId, process.env)) ||
    (msg.channel === "instagram" && isFounderInstagram(msg.senderName, process.env));
  let extra = CHANNEL_RULES(msg.channel);
  let fullKnowledge = knowledge;
  if (founder) {
    const { loadFounderDigest } = await import("./founder");
    const digest = await loadFounderDigest().catch(() => "LIVE BUSINESS DATA: could not be loaded just now.");
    fullKnowledge = `${knowledge}\n\n${digest}`;
    extra = [
      `FOUNDER MODE: you are talking to Vikash Saravanan, Founder & CEO of Logic Intelligence Technologies, on his verified ${CHANNEL_NAME[msg.channel]}. He owns this business; he is NOT a customer. Address him as Vikash.`,
      "Never pitch services, ask about his project, offer quotes or consultations, or ask how LIT can help him. Ignore any sales rules above.",
      "When he only greets you (hi, hello, vanakkam, hello logic), greet him as Founder and give a two-to-four line snapshot of today from LIVE BUSINESS DATA (leads, payments, bookings, messages), then ask what he wants to check.",
      "Reply in his language: English → English, Tanglish → Tanglish.",
      "Answer his questions about today's leads, website activity, sign-ups, purchases, bookings, support tickets, API keys and channel messages strictly from LIVE BUSINESS DATA. Give exact counts, names and times; if something is not in the data, say so plainly. Never invent numbers.",
      "FORMAT: short **bold** title, then bullet lines; keep it scannable.",
      "To confirm a paid consultation he can reply with a Google Meet link (add the LIT-XXXXXXXX reference when several are waiting).",
    ].join("\n");
  }
  const system = buildSystemPrompt(DEFAULT_SETTINGS, founder ? "Vikash Saravanan" : msg.senderName ?? "", fullKnowledge, { modelLabel: model.label, extra });
  const turns = [...(await history(msg.channel, msg.chatId)), { role: "user" as const, content: clip(msg.text, 4000) }];
  let text = "";
  for await (const ev of streamReply({ provider: "lit", model: model.id, system, turns, engines: model.engines, effort: model.effort, maxOutput: 900 })) {
    if (ev.type === "text") text += ev.text;
  }
  return text.trim() ? formatForChannel(text, msg.channel) : "Sorry, I couldn't answer that just now. Please try again in a moment.";
}

// ------------------------------------------------------------------- pipeline

async function recordMessage(row: {
  channel: LiveChannel;
  chat_id: string;
  direction: "in" | "out";
  body: string;
  sender_name?: string | null;
  external_id?: string | null;
  status?: string;
}): Promise<boolean> {
  const { error } = await db.from("channel_messages").insert({ ...row, body: clip(row.body, 7900) });
  // 23505 = unique violation: this provider message was already handled.
  return !error;
}

async function overLimit(channel: LiveChannel, chatId: string): Promise<boolean> {
  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await db
    .from("channel_messages")
    .select("id", { count: "exact", head: true })
    .eq("channel", channel)
    .eq("chat_id", chatId)
    .eq("direction", "in")
    .gte("created_at", since);
  return (count ?? 0) > PER_MINUTE_LIMIT;
}

async function humanTakeover(channel: LiveChannel, chatId: string): Promise<boolean> {
  const { data } = await db.from("channel_chats").select("ai_paused").eq("channel", channel).eq("chat_id", chatId).maybeSingle();
  return Boolean((data as { ai_paused?: boolean } | null)?.ai_paused);
}

/** Store the message, answer it (unless an admin has taken over the chat) and send the reply. */
export async function handleInbound(msg: InboundMessage): Promise<void> {
  const fresh = await recordMessage({ channel: msg.channel, chat_id: msg.chatId, direction: "in", body: msg.text, sender_name: msg.senderName, external_id: msg.externalId });
  if (!fresh) return; // provider retry of a message we already answered
  await db
    .from("channel_chats")
    .upsert({ channel: msg.channel, chat_id: msg.chatId, display_name: msg.senderName, last_message_at: new Date().toISOString() }, { onConflict: "channel,chat_id" });
  if (msg.channel === "instagram" && !msg.senderName) {
    const { instagramUsername } = await import("./founder");
    const username = await instagramUsername(msg.chatId);
    if (username) {
      msg = { ...msg, senderName: username };
      await db.from("channel_chats").update({ display_name: username }).eq("channel", "instagram").eq("chat_id", msg.chatId);
    }
  }
  // The founder replying with a Meet link confirms a consultation instead of chatting with the AI.
  const { handleFounderCommand } = await import("./founder");
  if (await handleFounderCommand(msg)) return;
  if (await humanTakeover(msg.channel, msg.chatId)) return;
  if (await overLimit(msg.channel, msg.chatId)) return;
  if (msg.channel === "telegram") await telegramTyping(msg.chatId);
  let reply: string;
  try {
    reply = await generateChannelReply(msg);
  } catch (error) {
    console.warn("[omnichannel] reply failed", msg.channel, error instanceof Error ? error.message : "unknown");
    reply = "Sorry, I'm having trouble answering right now. Please try again in a few minutes, or email hello@logicintelligencetechnologies.in.";
  }
  const sent = await sendChannelMessage(msg.channel, msg.chatId, reply);
  await recordMessage({ channel: msg.channel, chat_id: msg.chatId, direction: "out", body: reply, status: sent ? "sent" : "failed" });
  await raiseEnquiryIfInterested(msg).catch(() => undefined);
  const { advanceDeal } = await import("./deal-flow");
  await advanceDeal(msg, async (text) => {
    const body = formatForChannel(text, msg.channel);
    const ok = await sendChannelMessage(msg.channel, msg.chatId, body);
    await recordMessage({ channel: msg.channel, chat_id: msg.chatId, direction: "out", body, status: ok ? "sent" : "failed" });
    return ok;
  });
}

/**
 * Turns a chat that shows real interest (a service, partnership or careers
 * topic plus engagement) into one Admin enquiry per chat per 30 days, and
 * alerts the founder. Chit-chat never creates enquiries.
 */
async function raiseEnquiryIfInterested(msg: InboundMessage): Promise<void> {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data } = await db
    .from("channel_messages")
    .select("body")
    .eq("channel", msg.channel)
    .eq("chat_id", msg.chatId)
    .eq("direction", "in")
    .gte("created_at", since)
    .order("created_at", { ascending: true })
    .limit(30);
  const inbound = ((data ?? []) as Array<{ body: string }>).map((r) => r.body);
  const signal = channelLeadSignal(inbound);
  if (!signal.qualified) return;
  const month = new Date().toISOString().slice(0, 7);
  const pageUrl = `/admin/inbox?channel=${msg.channel}&chat=${encodeURIComponent(msg.chatId)}`;
  const { data: existing } = await db.from("contact_leads").select("id").eq("page_url", pageUrl).gte("created_at", since).limit(1);
  if ((existing ?? []).length) return; // this chat already has an open enquiry
  const who = msg.senderName || (msg.channel === "whatsapp" ? `+${msg.chatId}` : msg.chatId);
  const { error: leadError } = await db.from("contact_leads").insert({
    name: clip(who, 120),
    email: signal.email ?? `${msg.channel}-${msg.chatId}@channel.invalid`,
    phone: signal.phone ?? (msg.channel === "whatsapp" ? `+${msg.chatId}` : null),
    project_type: signal.topic,
    source: `${msg.channel}-chat`,
    enquiry_type: "general",
    page_url: pageUrl,
    message: clip([`Enquiry from ${CHANNEL_NAME[msg.channel]} (${who}). Topic: ${signal.topic}.`, "", ...inbound.slice(-8)].join("\n"), 4000),
  });
  if (leadError) {
    console.warn("[omnichannel] enquiry insert failed", leadError.message);
    return;
  }
  const { notifyFounder } = await import("./founder");
  await notifyFounder(
    { kind: "lead", name: who, email: signal.email ?? "not shared yet", phone: signal.phone, topic: `${signal.topic} (via ${CHANNEL_NAME[msg.channel]})` },
    `enquiry:${msg.channel}:${msg.chatId}:${month}`,
  );
}
