import { TIMELINE_NOT_SET } from "@/lib/quotations/pricing";
import "server-only";
import crypto from "node:crypto";
import { logicModel } from "@/config/logic-models";
import { formatPaise, getPackagePlan, getServicePlan } from "@/config/catalog";
import { COMPANY } from "@/config/company";
import { db } from "@/lib/logic/server";
import { streamReply } from "@/lib/logic/providers";
import { clip } from "@/lib/logic/knowledge";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/send-email";
import ProposalSentEmail from "@/emails/proposal-sent-email";
import { recordFailure } from "@/lib/ops/failure";
import { DEAL_SERVICE_SLUGS, nextDealStep, parseDealAssessment, pinCustomerEmail, projectKindOf, quotationLinesFor, type DealAssessment } from "./deal";
import { detectLanguage } from "./language";

/**
 * Chat sales flow, run after each customer reply on WhatsApp, Instagram or Telegram:
 *  1. a short AI check reads the chat and returns the deal stage as JSON;
 *  2. a complete website or software, and the email address is there → his project opens with everything that he has
 *     told us. After he has completed the requirements, the quotation comes by itself (src/lib/projects);
 *  3. another service → a scope-only proposal (no amounts) is emailed once. The customer says yes to a quotation →
 *     a draft from the public starting prices. Up to the limit it goes out after ten minutes unless the founder
 *     says STOP; above the limit he is asked first, with the reasons.
 * Every step is claimed with a conditional update, so retries never send twice.
 */

type Channel = "telegram" | "whatsapp" | "instagram";
type Msg = { channel: Channel; chatId: string; senderName: string | null };
type Send = (text: string) => Promise<boolean>;

const CHANNEL_NAME: Record<Channel, string> = { telegram: "Telegram", whatsapp: "WhatsApp", instagram: "Instagram" };

const serviceName = (slug: string) => getServicePlan(slug)?.name ?? getPackagePlan(slug)?.name ?? slug;

const ASSESS_PROMPT = [
  "You read a sales chat between a customer and Logic Intelligence Technologies (LIT) and return ONLY one JSON object, no prose.",
  'Shape: {"stage": one of "browsing"|"interested"|"ready_for_proposal"|"accepted_proposal"|"wants_quotation", "name": string|null, "email": string|null, "company": string|null, "need": string|null, "services": string[], "timeline": string|null, "scope": string[], "deliverables": string[]}',
  "stage rules:",
  "- browsing: questions only, no clear project.",
  "- interested: a real project is being discussed but details or an email are still missing.",
  "- ready_for_proposal: the customer clearly wants to go ahead (asked for a proposal, said they want to start, or has shared their needs and email and is waiting for next steps).",
  "- accepted_proposal: the customer has seen a proposal and says it looks fine, but has not asked for the quote.",
  "- wants_quotation: after a proposal, the customer says yes to the quotation / pricing / starting the work.",
  "email: only an email the CUSTOMER typed in the chat; never invent one.",
  `services: usually ONE slug that best matches the need; add a second only if the customer asked for two different things. Only from: ${DEAL_SERVICE_SLUGS.join(", ")}.`,
  "Return compact JSON on one line.",
  "scope: 3–5 bullet points of what the customer asked for, under 8 words each. deliverables: 2–4 items they will receive, under 6 words each. Use their words; no prices.",
].join("\n");

async function assess(msg: Msg): Promise<DealAssessment | null> {
  const { data } = await db
    .from("channel_messages")
    .select("direction, body")
    .eq("channel", msg.channel)
    .eq("chat_id", msg.chatId)
    .order("created_at", { ascending: false })
    .limit(16);
  const rows = ((data ?? []) as Array<{ direction: string; body: string }>).reverse();
  if (rows.filter((r) => r.direction === "in").length < 2) return null;
  const transcript = rows.map((r) => `${r.direction === "in" ? "CUSTOMER" : "LIT"}: ${clip(r.body, 700)}`).join("\n");
  const customerLines = rows.filter((r) => r.direction === "in").map((r) => r.body);
  const a = (await assessTranscript(transcript, msg.senderName)) ?? (await assessTranscript(transcript, msg.senderName));
  return a ? pinCustomerEmail(a, customerLines) : null;
}

/** The AI deal check on a ready-made transcript (exported for live checks). */
export async function assessTranscript(transcript: string, senderName: string | null): Promise<DealAssessment | null> {
  const model = logicModel("swift");
  let text = "";
  for await (const ev of streamReply({
    provider: "lit",
    model: model.id,
    system: ASSESS_PROMPT,
    turns: [{ role: "user", content: `Customer display name: ${senderName ?? "unknown"}\n\nCHAT:\n${transcript}` }],
    engines: model.engines,
    effort: model.effort,
    maxOutput: 1400,
  })) {
    if (ev.type === "text") text += ev.text;
  }
  return parseDealAssessment(text);
}

/** Opens the project once and brings the link into the chat. The email with the same link goes out by itself. */
async function openFromChat(msg: Msg, a: DealAssessment, send: Send): Promise<void> {
  const name = a.name || msg.senderName || "Client", kind = projectKindOf(a.services)!;
  const { openProject } = await import("@/lib/projects/open");
  const r = await openProject({
    name: clip(name, 120), business: a.company, email: a.email!, phone: msg.channel === "whatsapp" ? `+${msg.chatId}` : null, title: clip(a.company ? `${serviceName(a.services[0])} for ${a.company}` : serviceName(a.services[0]), 160), kind,
    source: "whatsapp", chat: { channel: msg.channel, chatId: msg.chatId },
    wish: { what: a.need ? clip(a.need, 1200) : undefined, points: [...a.scope, ...a.deliverables].slice(0, 20), services: [...a.services], timeline: a.timeline ?? undefined },
  });
  if (!r.ok) {
    await recordFailure("project from a chat", new Error(r.error));
    return;
  }
  // Only the first request for this chat says so.
  const { data: claimed } = await db.from("channel_chats").update({ project_id: r.id, deal_email: a.email }).eq("channel", msg.channel).eq("chat_id", msg.chatId).is("project_id", null).select("chat_id");
  if (!claimed?.length) return;
  const ta = await tanglish(msg), points = a.scope.slice(0, 5).map((x) => `- ${x}`).join("\n");
  const text = ta
    ? `**Unga project page ready!**\n${points ? `Neenga sonnadhu ellam angeye irukku:\n${points}\n` : ""}\nOru thadava paathu complete pannunga, 3 nimisham pothum. Sign in panna **${a.email}** use pannunga.\n\n**Adutha step:** neenga anuppina piragu quotation price-oda inga-yum email-layum varum.`
    : `**Your project page is ready.**\n${points ? `What you told me is filled in already:\n${points}\n` : ""}\nPlease look at it once and complete it, it takes about three minutes. Sign in with **${a.email}**.\n\n**What happens next:** as soon as you have sent it, the quotation with the price comes here and by email.`;
  const { sendCard } = await import("./channels");
  if (!(await sendCard(msg.channel, msg.chatId, { text, button: ta ? "Open pannunga" : "Open my project", url: r.url }).catch(() => false))) await send(`${text}\n\n${r.url}`);
  const { notifyFounder } = await import("./founder");
  await notifyFounder({ kind: "order", title: `🆕 New project: ${a.company || name}`, lines: [a.need ?? serviceName(a.services[0]), `${name}, ${a.email}`, `From ${CHANNEL_NAME[msg.channel]}. Step 1 of 9: he completes his requirements. Then the quotation comes by itself.`] }, `project-chat:${r.id}`);
}
async function tanglish(msg: Msg): Promise<boolean> {
  const [{ data: chat }, { data: last }] = await Promise.all([
    db.from("channel_chats").select("reply_language").eq("channel", msg.channel).eq("chat_id", msg.chatId).maybeSingle(),
    db.from("channel_messages").select("body").eq("channel", msg.channel).eq("chat_id", msg.chatId).eq("direction", "in").order("created_at", { ascending: false }).limit(4),
  ]);
  const language = (chat as { reply_language?: string | null } | null)?.reply_language ?? ((last ?? []) as Array<{ body: string }>).map((m) => detectLanguage(m.body)).find(Boolean) ?? "english";
  return language !== "english";
}

async function sendProposal(msg: Msg, a: DealAssessment, send: Send): Promise<void> {
  const email = a.email as string;
  const name = a.name || msg.senderName || "there";
  const services = a.services.map(serviceName);
  const year = new Date().getFullYear();
  const reference = `LIT-PR-${year}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const token = crypto.randomBytes(24).toString("base64url");
  const scope = a.scope.length ? a.scope : a.services.flatMap((s) => getServicePlan(s)?.baselineScope ?? getPackagePlan(s)?.baselineScope ?? []).slice(0, 8);
  const { data: proposal, error } = await supabaseAdmin
    .from("proposals")
    .insert({
      secure_token: token,
      reference,
      client_name: clip(name, 255),
      client_email: email,
      client_company: a.company,
      title: clip(a.need ? `${services.join(" + ")} — ${a.need}` : services.join(" + "), 255),
      scope,
      deliverables: a.deliverables.length ? a.deliverables : services,
      milestones: [],
      timeline: clip(a.timeline || "To be confirmed with you", 100),
      pricing: 0,
      status: "Draft",
      terms: "Scope proposal only. Pricing, maintenance options and payment terms follow in your quotation.",
      expires_at: new Date(Date.now() + 30 * 86_400_000).toISOString(),
    })
    .select("id, secure_token")
    .single();
  if (error || !proposal) {
    console.warn("[deal] proposal insert failed", error?.message);
    return;
  }
  // Claim: only the first request for this chat links its proposal.
  const { data: claimed } = await db
    .from("channel_chats")
    .update({ proposal_id: proposal.id, deal_email: email })
    .eq("channel", msg.channel)
    .eq("chat_id", msg.chatId)
    .is("proposal_id", null)
    .select("chat_id");
  if (!claimed?.length) {
    await supabaseAdmin.from("proposals").delete().eq("id", proposal.id).eq("status", "Draft");
    return;
  }
  const url = `${COMPANY.websiteUrl}/proposal/${proposal.secure_token}`;
  const result = await sendEmail({
    to: email,
    from: "hello",
    replyTo: COMPANY.emails.hello,
    subject: `Your project proposal from ${COMPANY.displayName}`,
    react: ProposalSentEmail({ fullName: name, proposalUrl: url, priced: false }),
    category: "transactional",
    idempotencyKey: `proposal:${proposal.id}`,
  });
  const delivered = result.success && result.status !== "skipped";
  if (delivered) {
    await supabaseAdmin.from("proposals").update({ status: "Sent", sent_at: new Date().toISOString(), sent_count: 1 }).eq("id", proposal.id);
  }
  await send(
    delivered
      ? [
          `**Your proposal is ready** 📄`,
          `I've emailed it to **${email}**. You can also open it here:\n${url}`,
          `It covers the scope, deliverables and timeline we discussed for **${services.join(" + ")}**.`,
          `**What happens next**\nHave a look, and if it matches what you need, just reply here and I'll arrange your **quotation** with pricing, maintenance plan options and secure online payment.`,
        ].join("\n\n")
      : `Your proposal is ready here:\n${url}\n\nOur email didn't go through just now, so please check that **${email}** is correct.`,
  );
  const { notifyFounder } = await import("./founder");
  await notifyFounder(
    { kind: "proposal", reference, customer: name, email, channel: CHANNEL_NAME[msg.channel], services: services.join(", ") },
    `proposal:${proposal.id}`,
  );
}

async function prepareQuotation(msg: Msg, a: DealAssessment, proposalId: string, fallbackEmail: string | null, send: Send): Promise<void> {
  const { data: proposal } = await supabaseAdmin
    .from("proposals")
    .select("client_name, client_email, client_company, title, timeline")
    .eq("id", proposalId)
    .maybeSingle();
  const email = a.email || (proposal?.client_email as string | undefined) || fallbackEmail;
  const lines = quotationLinesFor(a.services);
  if (!email || !lines.length) return;
  const name = String(proposal?.client_name || a.name || msg.senderName || "Client");
  const { createQuotationDraft } = await import("@/lib/quotations/db");
  const quote = await createQuotationDraft({
    company_name: String(proposal?.client_company || a.company || name),
    recipient_name: name,
    recipient_email: email,
    recipient_phone: msg.channel === "whatsapp" ? `+${msg.chatId}` : null,
    project_title: clip(String(proposal?.title || a.need || "Project"), 200),
    project_brief: a.need,
    timeline_estimate: String(proposal?.timeline || a.timeline || TIMELINE_NOT_SET),
    internal_notes: `Raised from ${CHANNEL_NAME[msg.channel]} chat ${msg.chatId}. Prices are the public starting prices; adjust before sending.`,
    currency: "INR",
    line_items: lines,
  });
  const { data: claimed } = await db
    .from("channel_chats")
    .update({ quotation_id: quote.id })
    .eq("channel", msg.channel)
    .eq("chat_id", msg.chatId)
    .is("quotation_id", null)
    .select("chat_id");
  if (!claimed?.length) {
    await supabaseAdmin.from("quotations").delete().eq("id", quote.id).eq("status", "draft");
    return;
  }
  const { AUTO_LIMIT_PAISE, HOLD_MINUTES } = await import("@/lib/orders/rules");
  const soon = quote.total_payable_paise <= AUTO_LIMIT_PAISE;
  await send(
    [
      `**Great, your quotation is on its way** 🧾`,
      soon ? `You get it here and at **${email}** in about **${HOLD_MINUTES} minutes**.` : `Vikash checks it personally. You get it here and at **${email}** within **24 hours**.`,
      `**It includes**\n- The price for ${a.services.map(serviceName).join(" + ")}\n- A care plan after the launch\n- Online payment: one half before the start, one half when you have accepted the result`,
      `Is there anything else that we should add?`,
    ].join("\n\n"),
  );
  const { holdProjectQuotation } = await import("@/lib/orders/service");
  await holdProjectQuotation({
    id: quote.id, ref: quote.quotation_ref, name, company: String(proposal?.client_company || a.company || "") || null, email, phone: msg.channel === "whatsapp" ? `+${msg.chatId}` : null,
    paise: quote.total_payable_paise, title: String(proposal?.title || a.services.map(serviceName).join(" + ")).slice(0, 160), channel: msg.channel, chatId: msg.chatId, leadId: await sheetRow(msg),
    why: [`Need: ${a.need || "not said in detail"}`, a.timeline ? `Time: ${a.timeline}` : "", "Price from our public list:", ...lines.map((l) => `- ${l.title}: ${formatPaise(l.quoted_unit_price_paise)}${l.unit === "month" ? " a month" : ""}`)].filter(Boolean).join("\n"),
  });
}
/** The row of this chat in the leads sheet, if there is one. */
async function sheetRow(msg: Msg): Promise<string | null> {
  const { data } = await supabaseAdmin.from("outreach_leads").select("id").eq("id", `chat-${msg.channel}-${msg.chatId}`.toLowerCase().slice(0, 160)).maybeSingle();
  return data?.id ?? null;
}

/** Move a chat one step along the sales flow. Never throws. */
export async function advanceDeal(msg: Msg, send: Send): Promise<void> {
  try {
    const { isFounderInstagram, isFounderWhatsApp } = await import("@/lib/notify/founder-alerts");
    if ((msg.channel === "whatsapp" && isFounderWhatsApp(msg.chatId, process.env)) || (msg.channel === "instagram" && isFounderInstagram(msg.senderName, process.env))) return;
    const { data: chat } = await db
      .from("channel_chats")
      .select("project_id, proposal_id, quotation_id, deal_email")
      .eq("channel", msg.channel)
      .eq("chat_id", msg.chatId)
      .maybeSingle();
    const state = (chat ?? {}) as { project_id?: string | null; proposal_id?: string | null; quotation_id?: string | null; deal_email?: string | null };
    if (state.project_id || (state.proposal_id && state.quotation_id)) return; // flow finished for this chat
    const a = await assess(msg);
    if (!a) return;
    await db.from("channel_chats").update({ deal_stage: a.stage }).eq("channel", msg.channel).eq("chat_id", msg.chatId);
    const step = nextDealStep(a, { projectId: state.project_id, proposalId: state.proposal_id, quotationId: state.quotation_id });
    if (step === "open_project") await openFromChat(msg, a, send);
    else if (step === "send_proposal") await sendProposal(msg, a, send);
    else if (step === "prepare_quotation" && state.proposal_id) await prepareQuotation(msg, a, state.proposal_id, state.deal_email ?? null, send);
  } catch (error) {
    console.warn("[deal] advance failed", error instanceof Error ? error.message : "unknown");
  }
}

/** Publishes a quotation draft and emails it. Throws when it cannot be sent. */
export async function publishQuotationById(id: string): Promise<{ url: string; ref: string; to: string; total: string }> {
  const { data: users } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
  const founderId = users?.users.find((u) => u.email?.toLowerCase() === "createwithvikash@gmail.com")?.id;
  if (!founderId) throw new Error("I couldn't find your admin account to record the approval. Please send it from Admin → Quotations.");
  const { getQuotationById, publishQuotation, getQuotationLineItems, logQuotationAudit } = await import("@/lib/quotations/db");
  const draft = await getQuotationById(id);
  if (!draft) throw new Error("This quotation no longer exists.");
  // An earlier try may have published it and failed at the email.
  const quote = draft.status === "draft" ? await publishQuotation(id, founderId) : draft;
  const lines = await getQuotationLineItems(quote.id);
  const { sendQuotationEmail } = await import("@/lib/email/send-quotation-email");
  const result = await sendQuotationEmail({ quotation: quote, recipientEmail: quote.recipient_email, selectedServicesCount: lines.filter((l) => l.is_selected).length });
  if (!result.success) throw new Error(`Quotation ${quote.quotation_ref} is published, but the email failed. Send it again from Admin → Quotations.`);
  await supabaseAdmin.from("quotations").update({ delivery_state: "email_sent", updated_at: new Date().toISOString() }).eq("id", quote.id);
  await logQuotationAudit(quote.id, "email_sent", founderId, quote.recipient_email, { via: "chat", quotation_ref: quote.quotation_ref });
  return { url: `${COMPANY.websiteUrl}/quotation/${quote.secure_token}`, ref: quote.quotation_ref, to: quote.recipient_email, total: formatPaise(quote.total_payable_paise) };
}

/** Founder's "send quote [ref]" reply: publish the quotation and email it with the payment link. */
export async function publishQuoteFromChat(ref: string): Promise<string> {
  let query = supabaseAdmin.from("quotations").select("id, quotation_ref, status").eq("status", "draft");
  if (ref !== "latest") query = query.eq("quotation_ref", ref);
  else {
    const { data: chats } = await db.from("channel_chats").select("quotation_id").not("quotation_id", "is", null).limit(200);
    const ids = ((chats ?? []) as Array<{ quotation_id: string }>).map((c) => c.quotation_id);
    if (!ids.length) return "There's no quotation draft from a chat waiting to be sent.";
    query = query.in("id", ids);
  }
  const { data: rows } = await query.order("created_at", { ascending: false }).limit(1);
  const target = (rows ?? [])[0] as { id: string; quotation_ref: string } | undefined;
  if (!target) return ref === "latest" ? "There's no quotation draft waiting to be sent." : `I couldn't find a draft quotation ${ref}. It may already be sent.`;
  const { data: waiting } = await supabaseAdmin.from("service_orders").select("id").eq("quotation_id", target.id).in("status", ["ask", "held", "stopped"]).maybeSingle();
  if (waiting) {
    const { sendOrder } = await import("@/lib/orders/service");
    return (await sendOrder(waiting.id, "founder")) === "sent" ? `✅ Quotation ${target.quotation_ref} is sent.` : `I couldn't send ${target.quotation_ref}. The reason is in the message before.`;
  }
  try {
    const q = await publishQuotationById(target.id);
    return `✅ Quotation ${q.ref} published and emailed to ${q.to} (${q.total}). They can accept, sign and pay online.`;
  } catch (error) {
    return `I couldn't publish ${target.quotation_ref}: ${error instanceof Error ? error.message.slice(0, 200) : "unknown error"}`;
  }
}
