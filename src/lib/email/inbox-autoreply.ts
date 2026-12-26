import "server-only";
import * as React from "react";
import { COMPANY } from "@/config/company";
import { sendEmail } from "@/lib/email/send-email";
import InboxReplyEmail from "@/emails/inbox-reply-email";
import { db } from "@/lib/logic/server";
import { logicModel } from "@/config/logic-models";
import { streamReply } from "@/lib/logic/providers";
import { clip, companyDigest, topicDetail } from "@/lib/logic/knowledge";
import { channelLeadSignal } from "@/lib/omnichannel/format";
import { replySubject, shouldAutoReply } from "./inbox-rules";
import { leadOf, takeAnswer, takeBounce, writtenLeads } from "@/lib/leads-sheet/inbox";

/**
 * Reads new unread mail in the hello@ inbox through the Zoho Mail API (works
 * on the free plan; OAuth Self Client refresh token), answers people with a
 * Logic Super Intelligence reply sent over our SMTP, raises an Admin enquiry
 * for real interest and alerts the founder. Bots, lists and auto-replies are
 * skipped; each message is answered at most once (email_outbox idempotency).
 * Mail stays unread so the team still sees it.
 */

const MAX_PER_RUN = 5;

const EMAIL_RULES = [
  "You are replying by email from hello@logicintelligencetechnologies.in on behalf of the Logic Intelligence Technologies team. Write like a senior, warm, professional business-development and HR executive, never like a bot.",
  "Read the whole email first and reply to what they actually asked; mention their specific details (role, project, company, dates) so it is clearly a personal reply.",
  "STRUCTURE: 'Dear <first name>,' then a one-line thank-you, then 2–4 short sections. Start each section with a bold heading on its own line, e.g. **Your enquiry**, **What we offer**, **What happens next**. Use '- ' bullet lines for lists. Bold only key facts (role names, prices, timelines) with **double asterisks**. Leave one blank line between sections.",
  "ALWAYS include a **What happens next** section with a clear timeline: our team will review and reply with full details within 24–48 hours (working days), and what they will receive.",
  "Services or projects: summarise their need, explain the matching LIT service and its starting price from the knowledge, ask 2–3 specific questions, and offer the ₹49 consultation at https://www.logicintelligencetechnologies.in/book-consultation or a detailed quotation.",
  "Jobs or internships (act as HR): thank them for their interest in the specific role, confirm we have received their profile/resume, say the hiring team reviews every application and will contact shortlisted candidates within 24–48 hours with next steps, and point to https://www.logicintelligencetechnologies.in/jobs for open roles. Never promise selection, interviews or salary.",
  "Partnership or collaboration: thank them, summarise what you understood, ask for their organisation details and proposal, and say the founder's office will review and respond within 24–48 hours.",
  "Support: acknowledge the issue, give any safe steps you can, and say the support team will follow up within 24–48 hours.",
  "Never invent prices, dates, people or promises; never say anything is free; never ask for passwords, OTPs or card details.",
  "End with a blank line, then: Warm regards, then on new lines: Logic Super Intelligence / On behalf of the Logic Intelligence Technologies team / hello@logicintelligencetechnologies.in (each on its own line, no slashes).",
  "No Markdown headings (#) and no tables; only **bold**, '- ' bullets and blank lines.",
].join("\n");

type Inbound = { messageId: string; from: string; name: string; subject: string; text: string };

export async function draftReply(m: Inbound): Promise<string> {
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
  // Keep **bold** for the HTML email; drop headings the model may add anyway.
  return out.replace(/^#{1,6}\s+(.+)$/gm, "**$1**").trim();
}

const ZOHO_ACCOUNTS = () => process.env.ZOHO_ACCOUNTS_URL?.trim() || "https://accounts.zoho.in";
const ZOHO_MAIL = () => process.env.ZOHO_MAIL_API_URL?.trim() || "https://mail.zoho.in/api";

async function zohoAccessToken(): Promise<string | null> {
  const id = process.env.ZOHO_CLIENT_ID?.trim();
  const secret = process.env.ZOHO_CLIENT_SECRET?.trim();
  const refresh = process.env.ZOHO_REFRESH_TOKEN?.trim();
  if (!id || !secret || !refresh) return null;
  const body = new URLSearchParams({ refresh_token: refresh, client_id: id, client_secret: secret, grant_type: "refresh_token" });
  const res = await fetch(`${ZOHO_ACCOUNTS()}/oauth/v2/token`, { method: "POST", body, signal: AbortSignal.timeout(10_000) }).catch(() => null);
  const json = (await res?.json().catch(() => null)) as { access_token?: string } | null;
  return json?.access_token ?? null;
}

async function zoho<T>(token: string, path: string): Promise<T | null> {
  const res = await fetch(`${ZOHO_MAIL()}${path}`, { headers: { authorization: `Zoho-oauthtoken ${token}` }, signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!res?.ok) return null;
  const json = (await res.json().catch(() => null)) as { data?: T } | null;
  return json?.data ?? null;
}

function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>(?!\n)/gi, "\n")
    .replace(/<\/(p|div|li|tr|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n\n")
    .split(/\n(?:On .+wrote:|-----Original Message-----|From: .+\nSent: )/)[0]
    .trim();
}

function parseHeaders(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i > 0 && !/^\s/.test(line)) out[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
  }
  return out;
}

type ZohoListItem = { messageId: string; folderId: string; fromAddress?: string; sender?: string; subject?: string; receivedTime?: string };

export async function processInboxAutoReplies(): Promise<{ checked: number; replied: number; skipped: number; error?: string }> {
  if (process.env.INBOX_AUTOREPLY_ENABLED === "false") return { checked: 0, replied: 0, skipped: 0, error: "disabled" };
  const token = await zohoAccessToken();
  if (!token) return { checked: 0, replied: 0, skipped: 0, error: "zoho_not_configured" };
  let accountId = process.env.ZOHO_MAIL_ACCOUNT_ID?.trim() || "";
  if (!accountId) {
    const accounts = await zoho<Array<{ accountId: string; primaryEmailAddress?: string }>>(token, "/accounts");
    accountId = accounts?.find((a) => a.primaryEmailAddress?.toLowerCase() === COMPANY.emails.hello)?.accountId ?? accounts?.[0]?.accountId ?? "";
  }
  if (!accountId) return { checked: 0, replied: 0, skipped: 0, error: "zoho_account_not_found" };

  const list = (await zoho<ZohoListItem[]>(token, `/accounts/${accountId}/messages/view?status=unread&limit=25&sortorder=false`)) ?? [];
  const since = Date.now() - 24 * 60 * 60 * 1000;
  let checked = 0, replied = 0, skipped = 0;
  const recent = list.some((i) => Number(i.receivedTime ?? 0) >= since);
  // Answers to the founder's letters. If they cannot be recognised now, nobody gets an automatic reply in this run.
  const leads = recent ? await writtenLeads().catch(() => null) : [];
  if (!leads) return { checked: 0, replied: 0, skipped: 0, error: "leads_unavailable" };
  for (const item of list) {
    if (replied >= MAX_PER_RUN) break;
    if (Number(item.receivedTime ?? 0) < since) continue;
    checked++;
    const key = `inbox-reply:${item.messageId}`;
    const { data: done } = await db.from("email_outbox").select("id").eq("idempotency_key", key).limit(1);
    if ((done ?? []).length) continue;
    const from = (item.fromAddress ?? "").toLowerCase();
    const subject = item.subject ?? "";
    const lead = leadOf(from, leads);
    if (lead || (leads.length && /^(mailer-daemon|postmaster)@/.test(from))) {
      const body = await zoho<{ content?: string }>(token, `/accounts/${accountId}/folders/${item.folderId}/messages/${item.messageId}/content`);
      const text = htmlToText(body?.content ?? "");
      if (lead) await takeAnswer(lead, text, new Date(Number(item.receivedTime))).catch((e: unknown) => console.warn("[leads] answer not saved", e instanceof Error ? e.message : "unknown"));
      else await takeBounce(`${subject}\n${text}`, leads).catch(() => false);
      skipped++;
      continue;
    }
    const header = await zoho<{ headerContent?: string }>(token, `/accounts/${accountId}/folders/${item.folderId}/messages/${item.messageId}/header`);
    if (!shouldAutoReply({ from, subject, headers: parseHeaders(header?.headerContent ?? "") })) {
      skipped++;
      continue;
    }
    const content = await zoho<{ content?: string }>(token, `/accounts/${accountId}/folders/${item.folderId}/messages/${item.messageId}/content`);
    const m: Inbound = { messageId: item.messageId, from, name: item.sender || from.split("@")[0], subject, text: htmlToText(content?.content ?? "") };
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
      templateKey: "inbox-reply",
      idempotencyKey: key,
      react: React.createElement(InboxReplyEmail, { reply, subject: m.subject }),
    });
    if (!res.success) continue;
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
  return { checked, replied, skipped };
}
