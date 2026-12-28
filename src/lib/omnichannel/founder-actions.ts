import "server-only";
import { createElement } from "react";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { recordAdminAction } from "@/lib/admin/audit";
import { logicModel } from "@/config/logic-models";
import { streamReply } from "@/lib/logic/providers";
import { SITE_ORIGIN } from "@/config/site-links";
import {
  looksLikeFounderAction,
  needsYes,
  matchPeople,
  parseFounderPlan,
  PLANNER_PROMPT,
  waNumber,
  type FounderPlan,
  type PersonRow,
} from "./founder-actions-pure";
import type { InboundMessage } from "./channels";
import { askYes, executeDesk, isDesk, previewDesk } from "./founder-desk";
import { executeProject, hasProject, previewProject } from "./founder-projects";
import { isProjectPlan, projectOrder } from "./founder-projects-pure";

/**
 * Real actions the founder can ask for from his verified WhatsApp / Instagram:
 * send an email (Zoho SMTP), message a lead on WhatsApp/Instagram, move a lead
 * or applicant to a new stage, read an applicant's résumé, or check that the
 * website and its services are up. Every action is audited. Only called after
 * the sender has been verified as the founder on the server.
 */

const SIGNATURE = "\n\nWarm regards,\nVikash Saravanan\nFounder & CEO, Logic Intelligence Technologies\nhttps://www.logicintelligencetechnologies.in";

const maskEmail = (e: string) => e.replace(/^(.)(.*)(.@.*)$/, (_m, a: string, mid: string, b: string) => `${a}${"*".repeat(Math.min(mid.length, 6))}${b}`);

async function plan(text: string): Promise<FounderPlan> {
  const m = logicModel("core");
  let raw = "";
  for await (const ev of streamReply({
    provider: "lit",
    model: m.id,
    system: `${PLANNER_PROMPT}\nNow in India: ${new Date().toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })}. Today is ${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })}.`,
    turns: [{ role: "user", content: text.slice(0, 3000) }],
    engines: m.engines,
    effort: "low",
    maxOutput: 1400,
  })) {
    if (ev.type === "text") raw += ev.text;
  }
  return parseFounderPlan(raw);
}

async function people(): Promise<PersonRow[]> {
  const since = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString();
  const [{ data }, { data: sheet }] = await Promise.all([
    supabaseAdmin.from("contact_leads").select("id, name, email, phone, source, created_at").gte("created_at", since).order("created_at", { ascending: false }).limit(500),
    supabaseAdmin.from("outreach_leads").select("id, name, email, phone, whatsapp, created_at").limit(3000),
  ]);
  return [...((data ?? []) as PersonRow[]), ...(sheet ?? []).map((l): PersonRow => ({ id: l.id, name: l.name, email: l.email, phone: l.whatsapp || l.phone, source: "leads sheet", created_at: l.created_at }))];
}

function whichOne(name: string, rows: readonly PersonRow[]): string {
  return [
    `**I found ${rows.length} people named "${name}"**`,
    "",
    ...rows.slice(0, 6).map((r, i) => `${i + 1}. ${r.name} · ${r.email ? maskEmail(r.email) : "no email"} · ${r.source ?? "lead"} · ${r.created_at.slice(0, 10)}`),
    "",
    "Reply again with the full email address so I send it to the right person.",
  ].join("\n");
}

async function audit(action: string, outcome: "succeeded" | "failed", metadata: Record<string, unknown>, targetId?: string) {
  await recordAdminAction({
    actor: null,
    action,
    capability: "leads.write",
    target: { type: "founder_command", id: targetId ?? "chat" },
    outcome,
    metadata,
  }).catch(() => undefined);
}

async function sendFounderEmail(p: Extract<FounderPlan, { action: "send_email" }>, msg: InboundMessage): Promise<string> {
  let to = p.to_email ?? null;
  let who = p.to_name ?? to ?? "";
  if (!to) {
    if (!p.to_name) return "**Who should I email?** Send the name or the email address.";
    const found = matchPeople(await people(), p.to_name).filter((r) => r.email);
    if (found.length === 0) return `**I couldn't find "${p.to_name}"** in leads or job applications from the last 6 months. Send me their email address and I'll send it right away.`;
    if (found.length > 1) return whichOne(p.to_name, found);
    to = found[0].email!;
    who = found[0].name ?? who;
  }
  const { sendEmail } = await import("@/lib/email/send-email");
  const { default: OperationalNoticeEmail } = await import("../../../emails/operational-notice-email");
  const res = await sendEmail({
    to,
    from: "vikash",
    replyTo: "vikash@logicintelligencetechnologies.in",
    subject: p.subject,
    react: createElement(OperationalNoticeEmail, { title: p.subject, text: p.body + SIGNATURE }),
    category: "transactional",
    idempotencyKey: `founder-email:${msg.externalId}`,
  });
  await audit("founder.send_email", res.success ? "succeeded" : "failed", { via: msg.channel, to: maskEmail(to), subject: p.subject, messageId: res.messageId ?? null });
  if (!res.success) return `**The email to ${who} did not go out.** ${res.message}. I'll keep it in the retry queue if possible; you can also resend from Admin › Emails.`;
  return [
    `✅ **Email ${res.status === "queued" ? "queued" : "sent"} to ${who}**`,
    `• To: ${maskEmail(to)}`,
    `• From: vikash@logicintelligencetechnologies.in`,
    `• Subject: ${p.subject}`,
    res.messageId ? `• Message ID: ${res.messageId}` : res.outboxId ? `• Outbox ID: ${res.outboxId}` : "",
    "",
    p.body.length > 600 ? `${p.body.slice(0, 600)}…` : p.body,
  ].filter((l) => l !== "").join("\n");
}

async function sendFounderMessage(p: Extract<FounderPlan, { action: "send_message" }>, msg: InboundMessage): Promise<string> {
  const { sendChannelMessage } = await import("./channels");
  const { db } = await import("@/lib/logic/server");
  let target: string | null = null;
  let who = p.to_name ?? p.to_phone ?? "";
  if (p.channel === "whatsapp") {
    target = waNumber(p.to_phone);
    if (!target && p.to_name) {
      const found = matchPeople(await people(), p.to_name).filter((r) => waNumber(r.phone));
      if (found.length > 1) return whichOne(p.to_name, found).replace("full email address", "phone number");
      if (found[0]) {
        target = waNumber(found[0].phone);
        who = found[0].name ?? who;
      }
    }
  } else if (p.to_name) {
    const { data } = await db.from("channel_chats").select("chat_id, display_name").eq("channel", "instagram").ilike("display_name", p.to_name.replace(/^@/, "")).limit(1).maybeSingle();
    target = (data as { chat_id?: string } | null)?.chat_id ?? null;
  }
  if (!target) return `**I couldn't find a ${p.channel === "whatsapp" ? "WhatsApp number" : "Instagram chat"} for "${who}".** Send me the ${p.channel === "whatsapp" ? "number" : "Instagram username of someone who has messaged us"}.`;
  const ok = await sendChannelMessage(p.channel, target, p.text);
  await db.from("channel_messages").insert({ channel: p.channel, chat_id: target, direction: "out", body: p.text, status: ok ? "sent" : "failed", external_id: `founder-msg:${msg.externalId}` });
  await audit("founder.send_message", ok ? "succeeded" : "failed", { via: msg.channel, channel: p.channel });
  if (!ok) {
    return p.channel === "whatsapp"
      ? `**WhatsApp did not deliver to ${who}.** WhatsApp only allows a free message within 24 hours of their last message to us. Ask me to email them instead, or send an approved template from Admin › Channels.`
      : `**Instagram did not deliver to ${who}.** Instagram only allows replies within 24 hours of their last message.`;
  }
  return `✅ **${p.channel === "whatsapp" ? "WhatsApp" : "Instagram"} message sent to ${who}**\n\n${p.text}`;
}

async function updateLead(p: Extract<FounderPlan, { action: "update_lead" }>, msg: InboundMessage): Promise<string> {
  const found = matchPeople(await people(), p.to_name);
  if (found.length === 0) return `**I couldn't find "${p.to_name}"** in recent leads or applications.`;
  if (found.length > 1) return whichOne(p.to_name, found);
  const row = found[0];
  const { data: current } = await supabaseAdmin.from("contact_leads").select("id, pipeline_stage, notes").eq("id", row.id).maybeSingle();
  if (!current) return `**I couldn't load ${row.name}'s record just now.** Please try again.`;
  const stamp = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date());
  const notes = [String((current as { notes?: string | null }).notes ?? "").trim(), `[${stamp} via ${msg.channel}] Stage → ${p.stage}${p.note ? `: ${p.note}` : ""}`].filter(Boolean).join("\n");
  const { error } = await supabaseAdmin.from("contact_leads").update({ pipeline_stage: p.stage, notes: notes.slice(-4000), updated_at: new Date().toISOString() }).eq("id", row.id);
  await audit("founder.update_lead", error ? "failed" : "succeeded", { via: msg.channel, stage: p.stage }, row.id);
  return error ? `**Couldn't update ${row.name}.** Please try again in a moment.` : `✅ **${row.name} moved to "${p.stage}"**${p.note ? `\n• Note: ${p.note}` : ""}`;
}

async function readResume(p: Extract<FounderPlan, { action: "read_resume" }>): Promise<string> {
  const rows = matchPeople((await people()).filter((r) => r.source === "careers"), p.to_name);
  if (rows.length === 0) return `**No job application from "${p.to_name}"** in the last 6 months.`;
  if (rows.length > 1) return whichOne(p.to_name, rows);
  const { data } = await supabaseAdmin.from("contact_leads").select("name, company, message, created_at").eq("id", rows[0].id).maybeSingle();
  const app = data as { name: string; company: string | null; message: string | null; created_at: string } | null;
  if (!app) return "**I couldn't load that application just now.**";
  const pathLine = (app.message ?? "").match(/RESUME_PATH:\s*(\S+)/)?.[1];
  let resume = "";
  if (pathLine) {
    const dl = await supabaseAdmin.storage.from("careers-resumes").download(pathLine).catch(() => null);
    const blob = dl && "data" in dl ? dl.data : null;
    if (blob) {
      const { readFileBuffer } = await import("@/lib/logic/attachments");
      const read = await readFileBuffer(pathLine.split("/").pop() || "resume.pdf", Buffer.from(await blob.arrayBuffer()), 9000);
      resume = read.text ?? "";
    }
  }
  const m = logicModel("core");
  let summary = "";
  for await (const ev of streamReply({
    provider: "lit",
    model: m.id,
    system:
      "You are a hiring assistant for Vikash Saravanan, Founder & CEO of Logic Intelligence Technologies. Summarise this job application for him: **Role**, **Candidate**, **Experience & skills**, **Projects**, **Strengths**, **Gaps / questions to ask**, **Recommendation** (shortlist / maybe / not now, one line why). Bullets, under 220 words. Use only the text given; never invent.",
    turns: [{ role: "user", content: `APPLICATION (${app.company ?? "role"}, ${app.created_at.slice(0, 10)}):\n${(app.message ?? "").replace(/RESUME_PATH:.*$/m, "").slice(0, 4000)}\n\nRÉSUMÉ TEXT:\n${resume.slice(0, 8000) || "(no résumé file attached)"}` }],
    engines: m.engines,
    effort: m.effort,
    maxOutput: 900,
  })) {
    if (ev.type === "text") summary += ev.text;
  }
  return summary.trim() || `**${app.name}** applied for ${app.company ?? "a role"} on ${app.created_at.slice(0, 10)}, but I couldn't summarise the résumé just now.`;
}

const HEALTH_PAGES = ["/", "/services", "/pricing", "/jobs", "/contact", "/book-consultation", "/logic", "/docs", "/console", "/verify", "/api/v1/models"] as const;

async function healthCheck(msg: InboundMessage): Promise<string> {
  const checks = await Promise.all(
    HEALTH_PAGES.map(async (path) => {
      const t = Date.now();
      const res = await fetch(`${SITE_ORIGIN}${path}`, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(9_000), headers: { "user-agent": "LIT-founder-health/1.0" } }).catch(() => null);
      return { path, status: res?.status ?? 0, ms: Date.now() - t };
    }),
  );
  const dayAgo = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
  const [db, deadEmails, failedTasks, failedChannel] = await Promise.all([
    supabaseAdmin.from("contact_leads").select("id", { count: "exact", head: true }).limit(1).then((r) => !r.error, () => false),
    supabaseAdmin.from("email_outbox").select("id", { count: "exact", head: true }).in("status", ["failed", "dead_letter"]).gte("created_at", dayAgo).then((r) => r.count ?? 0, () => null),
    supabaseAdmin.from("user_task_runs").select("id", { count: "exact", head: true }).eq("status", "failed").gte("started_at", dayAgo).then((r) => r.count ?? 0, () => null),
    supabaseAdmin.from("channel_messages").select("id", { count: "exact", head: true }).eq("status", "failed").gte("created_at", dayAgo).then((r) => r.count ?? 0, () => null),
  ]);
  const ok = (s: number) => s >= 200 && s < 400;
  const bad = checks.filter((c) => !ok(c.status));
  const slow = checks.filter((c) => ok(c.status) && c.ms > 4000);
  const env = (k: string) => Boolean(process.env[k]?.trim());
  const lines = [
    bad.length === 0 && db ? "✅ **Website health: everything is up**" : "⚠️ **Website health: needs attention**",
    "",
    `• Pages: ${checks.length - bad.length}/${checks.length} loading${slow.length ? ` (slow: ${slow.map((s) => `${s.path} ${Math.round(s.ms / 100) / 10}s`).join(", ")})` : ""}`,
    ...bad.map((b) => `• ❌ ${b.path} → ${b.status === 0 ? "no response" : `HTTP ${b.status}`}`),
    `• Database: ${db ? "connected" : "❌ not responding"}`,
    `• AI engine: ${env("GROQ_API_KEY") ? "configured" : "❌ key missing"}`,
    `• Email (Zoho): ${env("SMTP_HOST") ? "configured" : "❌ not configured"}${deadEmails ? ` · ${deadEmails} failed in 24 h` : ""}`,
    `• Payments: ${env("CASHFREE_APP_ID") ? `configured (${process.env.CASHFREE_ENV?.trim().toLowerCase() === "production" ? "live" : "test"})` : "❌ not configured"}`,
    `• WhatsApp / Instagram / Telegram: ${[env("WHATSAPP_ACCESS_TOKEN") ? "WA ✓" : "WA ✗", env("INSTAGRAM_ACCESS_TOKEN") ? "IG ✓" : "IG ✗", env("TELEGRAM_BOT_TOKEN") ? "TG ✓" : "TG ✗"].join(" · ")}${failedChannel ? ` · ${failedChannel} undelivered in 24 h` : ""}`,
    `• Logic API, CLI & MCP: ${checks.find((c) => c.path === "/api/v1/models" && ok(c.status)) ? "API answering" : "❌ API not answering"}`,
    failedTasks ? `• Scheduled tasks: ${failedTasks} failed in 24 h` : "• Scheduled tasks: no failures in 24 h",
  ];
  await audit("founder.health_check", bad.length ? "failed" : "succeeded", { via: msg.channel, down: bad.map((b) => b.path) });
  return lines.join("\n");
}

/** Finds the person first, so that the question before sending shows the real address. A plain text means: not possible, and why. */
async function preview(p: FounderPlan, msg: InboundMessage): Promise<{ plan: FounderPlan; ask: string } | string> {
  if (isProjectPlan(p)) return previewProject(p, msg);
  if (isDesk(p)) return previewDesk(p);
  if (p.action === "send_email") {
    const found = p.to_email || !p.to_name ? [] : matchPeople(await people(), p.to_name).filter((r) => r.email);
    if (found.length > 1) return whichOne(p.to_name!, found);
    const to = p.to_email ?? found[0]?.email;
    if (!to) return p.to_name ? `**I couldn't find "${p.to_name}"** in the leads, enquiries or applications. Send me the email address.` : "**Who should I email?** Send the name or the email address.";
    return { plan: { ...p, to_email: to, to_name: p.to_name ?? found[0]?.name ?? null }, ask: `**Shall I send this email to ${p.to_name ?? to}?**\nTo: ${to}\nSubject: ${p.subject}\n\n${p.body.slice(0, 1500)}` };
  }
  if (p.action === "send_message") {
    if (p.channel === "whatsapp" && !waNumber(p.to_phone) && p.to_name) {
      const found = matchPeople(await people(), p.to_name).filter((r) => waNumber(r.phone));
      if (found.length > 1) return whichOne(p.to_name, found).replace("full email address", "phone number");
      if (!found[0]) return `**I couldn't find a WhatsApp number for "${p.to_name}".** Send me the number.`;
      p = { ...p, to_phone: waNumber(found[0].phone) };
    }
    return { plan: p, ask: `**Shall I send this on ${p.channel === "whatsapp" ? "WhatsApp" : "Instagram"} to ${p.to_name ?? p.to_phone}?**\n\n${p.text}` };
  }
  return { plan: p, ask: "Shall I do this?" };
}

/** Does what was planned. Called directly for reports and notes, and after the founder's yes for everything else. */
export async function execute(p: FounderPlan, msg: InboundMessage): Promise<string> {
  try {
    if (isProjectPlan(p)) return await executeProject(p, msg, (plan, text) => askYes(msg, plan, text));
    if (isDesk(p)) return await executeDesk(p, msg);
    switch (p.action) {
      case "send_email":
        return await sendFounderEmail(p, msg);
      case "send_message":
        return await sendFounderMessage(p, msg);
      case "update_lead":
        return await updateLead(p, msg);
      case "read_resume":
        return await readResume(p);
      case "health_check":
        return await healthCheck(msg);
      default:
        return "There is nothing to do.";
    }
  } catch (error) {
    const { recordFailure } = await import("@/lib/ops/failure");
    await recordFailure(`founder order: ${p.action}`, error);
    return `**That did not work: ${p.action.replaceAll("_", " ")}.** Something failed on our side; please try again in a minute.`;
  }
}

/** Run a founder command if the message is one. Returns the reply, or null to let the normal assistant answer. */
export async function runFounderAction(msg: InboundMessage): Promise<string | null> {
  let asked = "plan";
  const direct = projectOrder(msg.text);
  if (!direct && !looksLikeFounderAction(msg.text)) return null;
  try {
    // "Write to Ravi: ..." means the client of a project if there is one, else a person from the leads.
    const known = direct && (direct.action !== "project_message" || (await hasProject(direct.name)));
    const p = known ? direct : await plan(msg.text).catch((): FounderPlan => ({ action: "none" }));
    asked = p.action;
    if (p.action === "none") return null;
    if (!needsYes(p)) return await execute(p, msg);
    const v = await preview(p, msg);
    return typeof v === "string" ? v : await askYes(msg, v.plan, v.ask);
  } catch (error) {
    const { recordFailure } = await import("@/lib/ops/failure");
    await recordFailure(`founder order: ${asked}`, error);
    return "**I could not prepare this.** Please try again in a minute.";
  }
}
