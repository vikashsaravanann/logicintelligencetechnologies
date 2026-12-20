import "server-only";
import * as React from "react";
import { ImapFlow } from "imapflow";
import { COMPANY } from "@/config/company";
import { sendEmail } from "@/lib/email/send-email";
import AdminGenericEmail from "@/emails/admin-generic-email";
import { db } from "@/lib/logic/server";
import { logicModel } from "@/config/logic-models";
import { streamReply } from "@/lib/logic/providers";
import { clip, companyDigest, topicDetail } from "@/lib/logic/knowledge";
import { channelLeadSignal } from "@/lib/omnichannel/format";
import { replySubject, shouldAutoReply } from "./inbox-rules";

/**
 * Reads new, unread, unanswered mail in the hello@ inbox (Zoho IMAP, same app
 * password as SMTP), answers people with a Logic Super Intelligence reply,
 * flags the mail \Answered (it stays unread for the team), raises an Admin
 * enquiry for real interest and alerts the founder. Bots and lists are skipped.
 */

const MAX_PER_RUN = 5;

const EMAIL_RULES = [
  "You are replying by email from hello@logicintelligencetechnologies.in on behalf of the Logic Intelligence Technologies team.",
  "Write a warm, professional email in the sender's language: greeting with their name, then a clear answer in short paragraphs or a short bullet list, then one helpful next step.",
  "Services or projects: explain the relevant LIT service and its starting price from the knowledge, ask 2–3 short questions about their needs, and invite them to book the ₹49 consultation at https://www.logicintelligencetechnologies.in/book-consultation or request a quotation.",
  "Partnership or collaboration: thank them, summarise what you understood, ask for their organisation details and proposal, and say the founder's team will follow up.",
  "Jobs or internships: thank them, point them to https://www.logicintelligencetechnologies.in/careers and say the team reviews every application.",
  "Support: acknowledge the issue, give any safe steps you can, and say the support team will follow up.",
  "Never invent prices, dates or promises; never say anything is free; never ask for passwords, OTPs or card details.",
  "End with: Warm regards, then on new lines: Logic Super Intelligence / On behalf of the Logic Intelligence Technologies team / hello@logicintelligencetechnologies.in (each on its own line, no slashes).",
  "Plain text only: no Markdown headings, no ** markers.",
].join("\n");

type Inbound = { uid: number; messageId: string; from: string; name: string; subject: string; text: string };

async function draftReply(m: Inbound): Promise<string> {
  const model = logicModel("core");
  const system = [
    "You are Logic Super Intelligence, the assistant of Logic Intelligence Technologies (Coimbatore, India).",
    EMAIL_RULES,
    "KNOWLEDGE:",
    clip(companyDigest(), 3200),
    topicDetail(`${m.subject}\n${m.text}`, 1400),
  ].join("\n\n");
  let out = "";
  for await (const ev of streamReply({
    provider: "lit",
    model: model.id,
    system,
    turns: [{ role: "user", content: clip(`From: ${m.name} <${m.from}>\nSubject: ${m.subject}\n\n${m.text}`, 6000) }],
    engines: model.engines,
    effort: model.effort,
    maxOutput: 900,
  })) {
    if (ev.type === "text") out += ev.text;
  }
  return out.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#{1,6}\s+/gm, "").trim();
}

async function plainBody(client: ImapFlow, uid: number): Promise<string> {
  const msg = await client.fetchOne(String(uid), { bodyStructure: true }, { uid: true });
  type Node = { part?: string; type?: string; childNodes?: Node[] };
  const find = (n: Node | undefined, type: string): string | null => {
    if (!n) return null;
    if (n.type === type) return n.part ?? "1";
    for (const c of n.childNodes ?? []) {
      const hit = find(c, type);
      if (hit) return hit;
    }
    return null;
  };
  const root = (msg && typeof msg === "object" ? (msg as { bodyStructure?: Node }).bodyStructure : undefined);
  const part = find(root, "text/plain") ?? find(root, "text/html");
  if (!part) return "";
  const { content } = await client.download(String(uid), part, { uid: true });
  if (!content) return "";
  const chunks: Buffer[] = [];
  for await (const c of content) chunks.push(Buffer.from(c));
  const raw = Buffer.concat(chunks).toString("utf8");
  const text = part && find(root, "text/plain") ? raw : raw.replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ");
  // Drop quoted history below the person's own words.
  return text.split(/\n(?:On .+wrote:|-----Original Message-----|>)/)[0].replace(/\s+\n/g, "\n").trim();
}

export async function processInboxAutoReplies(): Promise<{ checked: number; replied: number; skipped: number; error?: string }> {
  const pass = process.env.SMTP_HELLO_PASS?.trim();
  if (!pass || process.env.INBOX_AUTOREPLY_ENABLED === "false") return { checked: 0, replied: 0, skipped: 0, error: "not_configured" };
  const client = new ImapFlow({
    host: process.env.IMAP_HOST?.trim() || "imap.zoho.in",
    port: 993,
    secure: true,
    auth: { user: process.env.SMTP_HELLO_USER?.trim() || COMPANY.emails.hello, pass },
    logger: false,
    socketTimeout: 30_000,
  });
  let checked = 0, replied = 0, skipped = 0;
  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");
    try {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const found = await client.search({ seen: false, answered: false, since }, { uid: true });
      const uids = (Array.isArray(found) ? found : []).slice(-MAX_PER_RUN);
      for (const uid of uids) {
        checked++;
        const meta = await client.fetchOne(String(uid), { envelope: true, headers: ["auto-submitted", "list-unsubscribe", "list-id", "precedence", "x-autoreply", "x-autorespond"] }, { uid: true });
        if (!meta || typeof meta !== "object") continue;
        const env = (meta as { envelope?: { messageId?: string; subject?: string; from?: Array<{ address?: string; name?: string }> } }).envelope;
        const headerText = (meta as { headers?: Buffer }).headers?.toString("utf8") ?? "";
        const headers: Record<string, string> = {};
        for (const line of headerText.split(/\r?\n/)) {
          const i = line.indexOf(":");
          if (i > 0) headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
        }
        const from = env?.from?.[0]?.address ?? "";
        const subject = env?.subject ?? "";
        if (!shouldAutoReply({ from, subject, headers })) {
          skipped++;
          continue;
        }
        const m: Inbound = { uid, messageId: env?.messageId ?? `uid-${uid}`, from, name: env?.from?.[0]?.name || from.split("@")[0], subject, text: await plainBody(client, uid) };
        if (m.text.length < 2) {
          skipped++;
          continue;
        }
        const reply = await draftReply(m);
        if (!reply) continue;
        const res = await sendEmail({
          to: m.from,
          from: "hello",
          subject: replySubject(subject),
          category: "transactional",
          eventType: "inbox-autoreply",
          templateKey: "admin-generic-email",
          idempotencyKey: `inbox-reply:${m.messageId}`,
          react: React.createElement(AdminGenericEmail, { message: reply }),
        });
        if (!res.success) continue;
        await client.messageFlagsAdd(String(uid), ["\\Answered"], { uid: true });
        replied++;

        const signal = channelLeadSignal([`${subject}\n${m.text}`]);
        if (signal.topic) {
          await db.from("contact_leads").insert({
            name: clip(m.name, 120),
            email: m.from,
            phone: signal.phone,
            project_type: signal.topic,
            source: "email-inbox",
            enquiry_type: "general",
            page_url: "/admin/leads",
            message: clip(`Email: ${subject}\n\n${m.text}`, 4000),
          });
          const { notifyFounder } = await import("@/lib/omnichannel/founder");
          await notifyFounder({ kind: "lead", name: m.name, email: m.from, phone: signal.phone, topic: `${signal.topic} (via email: ${clip(subject, 80)})` }, `email:${m.messageId}`);
        }
      }
    } finally {
      lock.release();
    }
    await client.logout();
    return { checked, replied, skipped };
  } catch (error) {
    await client.logout().catch(() => undefined);
    const message = error instanceof Error ? ((error as { responseText?: string }).responseText ?? error.message) : "unknown";
    return { checked, replied, skipped, error: clip(message, 160) };
  }
}
