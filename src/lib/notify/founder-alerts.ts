/**
 * Founder alerts on WhatsApp and the "reply with a Google Meet link" flow.
 * Pure helpers only: no network or database access here.
 */

import { formatForChannel, type FormatChannel } from "@/lib/omnichannel/format";

/** Short booking reference shown in alerts, e.g. LIT-3F9A12BC (first 8 hex of the uuid). */
export function bookingRef(bookingId: string): string {
  return `LIT-${bookingId.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

/** First Google Meet / Zoom / Teams link in a message, normalised to https. */
export function extractMeetLink(text: string): string | null {
  const m = /(?:https?:\/\/)?(meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}|(?:[\w-]+\.)?zoom\.us\/j\/\d{9,12}(?:\?pwd=[\w.-]+)?|teams\.microsoft\.com\/l\/meetup-join\/[^\s]+)/i.exec(text);
  return m ? `https://${m[1]}` : null;
}

/** "LIT-3F9A12BC" (any case, with or without the dash) → "3f9a12bc". */
export function extractBookingRef(text: string): string | null {
  const m = /\bLIT-?([0-9a-f]{8})\b/i.exec(text);
  return m ? m[1].toLowerCase() : null;
}

export type PendingBooking = { id: string; name: string; consultation_type: string | null; slot_time: string | null };

/**
 * Which pending booking a founder's Meet link is for. With a reference, the
 * matching booking; without one, only when exactly one booking is pending.
 */
export function chooseBooking(pending: ReadonlyArray<PendingBooking>, ref: string | null):
  | { kind: "match"; booking: PendingBooking }
  | { kind: "none" }
  | { kind: "ambiguous"; options: PendingBooking[] } {
  if (ref) {
    const hit = pending.find((b) => b.id.replace(/-/g, "").toLowerCase().startsWith(ref));
    return hit ? { kind: "match", booking: hit } : { kind: "none" };
  }
  if (pending.length === 1) return { kind: "match", booking: pending[0] };
  return pending.length ? { kind: "ambiguous", options: [...pending] } : { kind: "none" };
}

/** WhatsApp wa_id (digits only, with country code) of the founder, from env; null when unset. */
export function founderWhatsApp(env: Readonly<Record<string, string | undefined>>): string | null {
  const digits = (env.FOUNDER_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
  if (!digits) return null;
  return digits.length === 10 ? `91${digits}` : digits;
}

/** What a client or user can send from the portal and the app, and where it is answered. */
const CLIENT_REQUESTS = {
  message: { title: "💬 Client message", about: "Message", place: "Messages" },
  change_request: { title: "📝 Change request", about: "About", place: "Engagements" },
  correction: { title: "✏️ Correction of client details", about: "Change", place: "Engagements" },
  problem: { title: "🐞 Problem report", about: "Problem", place: "Support" },
  beta: { title: "🧪 Beta request", about: "Product", place: "Beta Requests" },
} as const;
export type ClientRequestKind = keyof typeof CLIENT_REQUESTS;

export type FounderAlert =
  | { kind: "payment"; reference: string; purpose: string; amount: string; customer: string; phone?: string | null; bookingId?: string | null }
  | { kind: "lead"; name: string; email: string; phone?: string | null; topic?: string | null; company?: string | null }
  | { kind: "support"; ticketRef: string; name: string; subject: string }
  | { kind: "client_request"; request: ClientRequestKind; client: string; summary: string; reference?: string | null; project?: string | null }
  | { kind: "proposal"; reference: string; customer: string; email: string; channel: string; services: string }
  | { kind: "quote_ready"; reference: string; customer: string; email: string; total: string; services: string }
  | { kind: "quotation"; event: "accepted" | "changes"; reference: string; customer: string; total: string; notes?: string }
  | { kind: "meeting"; customer: string; topic: string; when: string; link: string }
  | { kind: "handoff"; channel: string; name: string; message: string; waitingHours?: number }
  | { kind: "staff_work"; name: string; reference: string; staff: string; project: string | null; summary: string; place: string }
  | { kind: "failure"; area: string; message: string }
  | { kind: "order"; title: string; lines: string[] }
  | { kind: "usage"; message: string };

const line = (label: string, value?: string | null) => (value ? `${label}: ${value}` : "");

export function founderAlertText(a: FounderAlert): string {
  const parts =
    a.kind === "payment"
      ? [
          `💰 Payment received: ${a.amount}`,
          line("For", a.purpose),
          line("Order", a.reference),
          line("Customer", a.customer),
          line("Phone", a.phone),
          a.bookingId ? `\nConsultation ${bookingRef(a.bookingId)}: reply to this chat with the Google Meet link and I'll confirm it and email the client.` : "",
        ]
      : a.kind === "lead"
        ? [`📩 New lead: ${a.name}`, line("Email", a.email), line("Phone", a.phone), line("Company", a.company), line("About", a.topic)]
        : a.kind === "support"
          ? [`🛟 New support ticket ${a.ticketRef}`, line("From", a.name), line("Subject", a.subject)]
          : a.kind === "client_request"
            ? [
                [CLIENT_REQUESTS[a.request].title, a.reference].filter(Boolean).join(" "),
                line("From", a.client),
                line("Project", a.project),
                line(CLIENT_REQUESTS[a.request].about, a.summary.slice(0, 300)),
                `\nAnswer it in Admin → ${CLIENT_REQUESTS[a.request].place}.`,
              ]
          : a.kind === "staff_work"
            ? [`🧑‍💻 ${a.name} from ${a.staff}`, line("Number", a.reference), line("Project", a.project), line("About", a.summary.slice(0, 300)), `\nAnswer it in Admin → ${a.place}.`]
          : a.kind === "failure"
            ? [`⚠️ Something failed: ${a.area}`, line("Error", a.message), "\nDetails: Admin → System Status → Failure log."]
          : a.kind === "order"
            ? [a.title, ...a.lines]
          : a.kind === "usage"
            ? [`📈 Unusual AI use`, a.message, "\nDetails: Admin → Live AI Activity."]
          : a.kind === "handoff"
            ? [a.waitingHours ? `⏰ Still waiting ${a.waitingHours} h for a person on ${a.channel}: ${a.name}` : `🙋 A customer asked for a person on ${a.channel}: ${a.name}`, line("Message", a.message.slice(0, 300)), a.waitingHours ? "\nNobody has replied yet. At 24 h the AI apologises and takes the chat back." : "\nThe AI is paused for this chat. Reply from Admin → Inbox."]
          : a.kind === "meeting"
            ? [`📅 Consultation booked: ${a.customer}`, line("About", a.topic), line("When", a.when), `\nJoin Google Meet: ${a.link}`, "The client has the invite by email."]
          : a.kind === "quotation"
            ? [a.event === "accepted" ? `✅ Quotation accepted: ${a.reference}` : `✏️ Changes asked for quotation ${a.reference}`, line("Client", a.customer), line("Total", a.total), line("Notes", a.notes?.slice(0, 600)), "\nDetails: Admin → Quotations."]
          : a.kind === "proposal"
            ? [`📄 Proposal sent: ${a.reference}`, line("To", a.customer), line("Email", a.email), line("Services", a.services), line("Via", a.channel)]
            : [
                `🧾 Quotation draft ready: ${a.reference}`,
                line("For", a.customer),
                line("Email", a.email),
                line("Services", a.services),
                line("Draft total", a.total),
                `\nReview it in Admin → Quotations, or reply "send quote ${a.reference}" here to email it with the payment link.`,
              ];
  return parts.filter(Boolean).join("\n").slice(0, 3800);
}

/** True when a WhatsApp chat id is the founder's own number. */
export function isFounderWhatsApp(chatId: string, env: Readonly<Record<string, string | undefined>>): boolean {
  const founder = founderWhatsApp(env);
  return Boolean(founder) && chatId.replace(/\D/g, "") === founder;
}

/** "@Name", "name" or "https://instagram.com/name/?igsh=…" → "name". */
const igHandle = (s: string): string =>
  s
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^(?:www\.)?instagram\.com\//i, "")
    .replace(/[/?#].*$/, "")
    .replace(/^@/, "")
    .toLowerCase();

/** True when an Instagram username is the founder's (env FOUNDER_INSTAGRAM_USERNAME: a handle, @handle or profile URL). */
export function isFounderInstagram(username: string | null | undefined, env: Readonly<Record<string, string | undefined>>): boolean {
  const founder = igHandle(env.FOUNDER_INSTAGRAM_USERNAME ?? "");
  return Boolean(founder && username) && igHandle(username as string) === founder;
}

/** True when a chat-app message comes from the founder's own WhatsApp number or Instagram account. */
export function isFounderChat(
  msg: Readonly<{ channel: string; chatId: string; senderName: string | null }>,
  env: Readonly<Record<string, string | undefined>>,
): boolean {
  if (msg.channel === "whatsapp") return isFounderWhatsApp(msg.chatId, env);
  if (msg.channel === "instagram") return isFounderInstagram(msg.senderName, env);
  return false;
}

export type MeetFlowOutcome =
  | { kind: "confirmed"; booking: PendingBooking; email: string }
  | { kind: "failed"; booking: PendingBooking }
  | { kind: "none" }
  | { kind: "ambiguous"; options: PendingBooking[] };

/** The WhatsApp reply the founder gets after sending a meeting link. */
export function meetFlowReply(o: MeetFlowOutcome): string {
  switch (o.kind) {
    case "confirmed":
      return `✅ ${bookingRef(o.booking.id)} (${o.booking.name}) is confirmed. The meeting link and calendar invite were emailed to ${o.email}.`;
    case "failed":
      return `⚠️ I could not confirm ${bookingRef(o.booking.id)} (${o.booking.name}). Please confirm it in Admin → Bookings.`;
    case "none":
      return "I found no consultation waiting for a meeting link. Check Admin → Bookings.";
    case "ambiguous":
      return [
        "Several consultations are waiting. Send the link again with the reference, for example:",
        ...o.options.slice(0, 8).map((b) => `• ${bookingRef(b.id)}: ${b.name}${b.consultation_type ? ` (${b.consultation_type})` : ""}`),
      ].join("\n");
  }
}

/** The alert in each chat app's own style: the first line (the title) in bold. */
export function founderAlertForChannel(a: FounderAlert, channel: FormatChannel): string {
  const text = founderAlertText(a);
  const nl = text.indexOf("\n");
  const title = (nl < 0 ? text : text.slice(0, nl)).replace(/\*\*/g, "");
  return formatForChannel(`**${title}**${nl < 0 ? "" : text.slice(nl)}`, channel);
}
