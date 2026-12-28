import "server-only";
import crypto from "node:crypto";
import * as React from "react";
import { COMPANY } from "@/config/company";
import { GST_REGISTERED } from "@/config/tax";
import { USD_RATE_INR } from "@/config/currency";
import { newWebsiteOf, plannedHours, repairSteps, typicalTime } from "@/config/repair-details";
import { extraTime } from "@/config/website-intake";
import { formatPaise, getPackagePlan, getServicePlan } from "@/config/catalog";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { isSupabaseLive } from "@/lib/email/config";
import { recordFailure } from "@/lib/ops/failure";
import { publishJsonJob } from "@/lib/qstash/client";
import { readAnswer, ownWords } from "@/lib/leads-sheet/answers";
import { addDays, indiaToday, rupeesToPaise, showDay, type Lead } from "@/lib/leads-sheet/logic";
import { detectLanguage, type ReplyLanguage } from "@/lib/omnichannel/language";
import { notifyFounder } from "@/lib/omnichannel/founder";
import { oneAtATime, bookingCheck } from "@/lib/forms/earlier";
import { createPaymentOrder, ensureCashfreeCheckout, siteUrl, type PaymentOrderRow } from "@/lib/payments/checkout";
import { getCashfreeMode, isCashfreeConfigured } from "@/lib/payments/cashfree";
import { CheckoutError } from "@/lib/payments/start-checkout";
import { AUTO_LIMIT_PAISE, CARE_AFTER_DAYS, HOLD_MINUTES, chatText, clearYes, due, emailText, firstPart, founderNote, reminderStep, whyRepair, type OrderChannel, type OrderEvent, type Report, type ServiceOrder } from "./rules";

const orders = () => supabaseAdmin.from("service_orders");
const WAY: Record<OrderChannel, string> = { email: "email", whatsapp: "WhatsApp", instagram: "Instagram", telegram: "Telegram", admin: "link" };
export const orderUrl = (o: Pick<ServiceOrder, "token">) => `${siteUrl()}/order/${o.token}`;
export const istTime = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

export async function orderByToken(token: string): Promise<ServiceOrder | null> {
  if (!/^[\w-]{32,64}$/.test(token)) return null;
  return (await must(orders().select("*").eq("token", token).maybeSingle())) as ServiceOrder | null;
}
export async function orderById(id: string): Promise<ServiceOrder | null> {
  return (await must(orders().select("*").eq("id", id).maybeSingle())) as ServiceOrder | null;
}
/** The founder gets each step once, even when a job runs twice. */
export async function tell(o: ServiceOrder, event: OrderEvent, extra = ""): Promise<void> {
  await notifyFounder({ kind: "order", ...founderNote(o, event, extra) }, `order:${o.id}:${event}:${o.reminders}:${event === "failed" || event === "problem" ? Date.now() : o.send_at ?? ""}`);
}

/** Saves an order. Null: this business has an open order already. */
async function insertOrder(row: Partial<ServiceOrder>): Promise<ServiceOrder | null> {
  const { data, error } = await orders().insert({ token: crypto.randomBytes(24).toString("base64url"), ...row }).select("*").single();
  if (error?.code === "23505") return null;
  if (error) throw new Error(`The order could not be saved: ${error.message}`);
  return data as ServiceOrder;
}
/** Below the limit: goes out after ten minutes unless the founder stops it. Above it: waits for his OK. */
async function hold(o: ServiceOrder): Promise<ServiceOrder> {
  if (o.status === "ask") {
    await tell(o, "ask");
    return o;
  }
  await tell(o, "waiting");
  // Without the timer the half-hourly job sends it.
  await publishJsonJob("/api/jobs/order", { id: o.id }, { notBefore: Date.parse(o.send_at!), deduplicationId: `order-${o.id}-${Date.parse(o.send_at!)}` }).catch((e: unknown) => recordFailure("order timer", e));
  return o;
}
const later = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

/** The marked picture of the fault lies in a private folder. The customer's copy gets a name that nobody can guess. */
async function publicPicture(path: string): Promise<string | null> {
  const { data } = await supabaseAdmin.storage.from("lead-shots").download(path);
  if (!data) return null;
  const bytes = Buffer.from(await data.arrayBuffer()), name = `shot-${crypto.createHash("sha256").update(bytes).digest("hex").slice(0, 32)}.jpg`;
  const { error } = await supabaseAdmin.storage.from("email-media").upload(name, bytes, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
  if (error && !/exist|duplicate/i.test(error.message)) return null;
  return supabaseAdmin.storage.from("email-media").getPublicUrl(name).data.publicUrl;
}
/** "Mr. Ravi Kumar" is a person; "Reception, or the owner" is not. */
export function personOf(contact: string | null): string | null {
  const c = (contact ?? "").trim();
  return /^(?:(?:Mr|Mrs|Ms|Dr)\.? ?)?\p{Lu}[\p{L}.'-]*(?: \p{Lu}[\p{L}.'-]*){0,3}$/u.test(c) && !/\b(owner|manager|reception|office|team|director|founder|management|admin|principal|front desk|sales)\b/i.test(c) ? c : null;
}
export function pricePaise(text: string | null): number | null {
  const usd = /\$\s?([\d,.]+)/.exec(text ?? "");
  return rupeesToPaise(text) ?? (usd ? Math.round(Number(usd[1].replace(/,/g, "")) * USD_RATE_INR) * 100 : null);
}

type From = { channel: OrderChannel; chatId?: string | null };
/** A quotation from the sheet: the price, the work and the time stand there already. Null: there is no price, or an order is open. */
export async function quoteForLead(lead: Lead, from: From, opts: { sendNow?: boolean; pricePaise?: number; work?: string } = {}): Promise<ServiceOrder | null> {
  const total = opts.pricePaise ?? pricePaise(lead.price_now), work = opts.work ?? lead.work_now, india = lead.country === "IN";
  if (!total || !work) return null;
  const open = await must(orders().select("id").eq("lead_id", lead.id).in("kind", ["repair", "project"]).not("status", "in", "(paid,stopped)").limit(1).maybeSingle());
  if (open) return null;
  const website = newWebsiteOf(work);
  if (website && india && lead.email && !opts.pricePaise) return projectForLead(lead, website, from, !!opts.sendNow);
  const picture = lead.shot ? await publicPicture(lead.shot).catch(() => null) : null;
  const o = await insertOrder({
    kind: "repair", status: total > AUTO_LIMIT_PAISE && !opts.sendNow ? "ask" : "held", channel: from.channel, chat_id: from.chatId ?? null, lead_id: lead.id,
    customer_name: personOf(lead.contact) ?? lead.name, company_name: lead.name, customer_email: lead.email, customer_phone: lead.whatsapp || lead.phone, country: lead.country,
    title: website ? `New website for ${lead.name}` : `Website repair for ${lead.name}`,
    facts: ([["Website", lead.website], ["What is wrong", lead.fault, [lead.seen, lead.effect].filter(Boolean).join(" ") || undefined]] as Array<[string, string | null, string?]>).filter((f): f is [string, string, string?] => !!f[1]),
    work, steps: opts.work ? [] : website ? [...(getServicePlan(website) ?? getPackagePlan(website))!.baselineScope] : repairSteps(lead.fault_key ?? lead.intake?.problem),
    duration: opts.work ? null : typicalTime(lead.duration, extraTime(lead.intake ?? {}).reduce((n, x) => n + x.hours, 0)), hours: opts.work || website ? null : plannedHours(lead.duration), intake: lead.intake ?? {}, picture, total_paise: total, first_paise: india ? firstPart(total) : 0, price_text: india ? null : lead.price_now,
    why: opts.pricePaise ? `Price from the founder: ${formatPaise(total)}` : whyRepair(lead), send_at: later(opts.sendNow ? 0 : HOLD_MINUTES),
  });
  return o && !opts.sendNow ? hold(o) : o;
}
/** Only a new website solves this fault: a project quotation with an agreement and two halves (Admin › Quotations). */
async function projectForLead(lead: Lead, slug: string, from: From, sendNow: boolean): Promise<ServiceOrder | null> {
  const [{ createQuotationDraft }, { quotationLinesFor }, { TIMELINE_NOT_SET }] = await Promise.all([import("@/lib/quotations/db"), import("@/lib/omnichannel/deal"), import("@/lib/quotations/pricing")]);
  const name = personOf(lead.contact) ?? lead.name, title = `New website for ${lead.name}`;
  // The price in our letter was the price of the website alone. A care plan is offered after the launch.
  const quote = await createQuotationDraft({
    company_name: lead.name, recipient_name: name, recipient_email: lead.email!, recipient_phone: lead.whatsapp || lead.phone, project_title: title, project_brief: [lead.fault, lead.seen, lead.effect].filter(Boolean).join(". ").replace(/\.\./g, "."),
    timeline_estimate: TIMELINE_NOT_SET, internal_notes: `From the leads sheet, row ${lead.no}.`, currency: "INR", line_items: quotationLinesFor([slug]).slice(0, 1),
  });
  return holdProjectQuotation({ id: quote.id, ref: quote.quotation_ref, name, company: lead.name, email: lead.email!, phone: lead.whatsapp || lead.phone, paise: quote.total_payable_paise, title, why: whyRepair(lead), channel: from.channel, chatId: from.chatId ?? null, leadId: lead.id, sendNow });
}

/** A payment page for anything that the founder asks for. */
export async function paymentPage(input: { name: string; email?: string | null; phone?: string | null; paise: number; what: string; leadId?: string | null; channel?: OrderChannel; chatId?: string | null }): Promise<ServiceOrder> {
  const o = await insertOrder({
    kind: "payment", status: "held", channel: input.channel ?? "admin", chat_id: input.chatId ?? null, lead_id: input.leadId ?? null, customer_name: input.name.slice(0, 200), customer_email: input.email?.toLowerCase() ?? null, customer_phone: input.phone ?? null,
    title: input.what.slice(0, 160), facts: [["For", input.name]], work: input.what.slice(0, 600), total_paise: input.paise, first_paise: input.paise, why: "Ordered by the founder", send_at: later(0),
  });
  if (!o) throw new Error("The payment page could not be saved.");
  return o;
}
/** The page for a meeting, booked in a chat or on the website. The link is given at once: the time is kept for 15 minutes only. */
export async function meetingPage(input: { bookingId: string; name: string; email: string; phone: string | null; company?: string | null; topic: string; about?: string | null; when: string; minutes: number; paise: number; channel: OrderChannel; chatId: string | null; leadId?: string | null; /** They asked for the founder himself. */ founder?: boolean }): Promise<ServiceOrder> {
  await orders().update({ status: "stopped" }).eq("booking_id", input.bookingId).in("status", ["held", "sent"]);
  const o = await insertOrder({
    kind: "meeting", status: "sent", sent_at: new Date().toISOString(), channel: input.channel, chat_id: input.chatId, booking_id: input.bookingId, lead_id: input.leadId ?? null, customer_name: input.name, company_name: input.company ?? null, customer_email: input.email, customer_phone: input.phone,
    title: input.founder ? "Meeting with Vikash Saravanan" : "Meeting with our team", facts: [["Date and time", input.when, "We keep this time for you for 15 minutes."], ["What we talk about", input.topic, input.about || undefined], ["Length", `${input.minutes} minutes`], ["Place", "Google Meet", "The link comes by email as soon as you have paid."]],
    work: "A video meeting about your project.", steps: ["We listen first: what your business needs, and what has to be ready by when.", "We tell you openly what is possible, what it costs and how long it takes.", "After the meeting you get a written quotation by email."], duration: `${input.minutes} minutes`, total_paise: input.paise, first_paise: input.paise,
  });
  if (!o) throw new Error("The meeting page could not be saved.");
  return o;
}
/** The whole way of a repair with the founder's own number and one rupee (Admin › Leads Sheet › Numbers). */
export async function startTestRun(email: string): Promise<{ way: string; url: string }> {
  await must(orders().update({ status: "stopped" }).eq("title", "Test run").in("status", ["held", "sent", "accepted", "repaired"]));
  const { founderWhatsApp } = await import("@/lib/notify/founder-alerts"), wa = founderWhatsApp(process.env), { whatsAppOpen } = await import("@/lib/omnichannel/channels");
  const chat = wa && (await whatsAppOpen(wa)) ? wa : null;
  const o = await insertOrder({
    kind: "repair", status: "held", channel: chat ? "whatsapp" : "email", chat_id: chat, customer_name: "Vikash Saravanan", company_name: "Test run", customer_email: email.toLowerCase() || null, customer_phone: wa ? `+${wa}` : null,
    title: "Test run", facts: [["Website", "www.logicintelligencetechnologies.in"], ["What is wrong", "Nothing. This is a test.", "You see the page exactly as a customer sees it."]], work: "We show you every step, from the yes to the invoice", steps: ["Tick the box and press “Yes, please start” at the bottom of this page.", "Press “You can start, you are invited” on this page.", "Press “We repaired it” in the Leads Sheet, under Numbers.", "Pay ₹1 on this page, and look into your mailbox: the invoice and the receipt are there."],
    duration: "Typically 2 to 5 minutes", total_paise: 100, first_paise: 0, why: "Test run", send_at: later(0),
  });
  if (!o) throw new Error("The test order could not be saved.");
  const sent = await sendOrder(o.id, "founder");
  return { way: sent === "sent" ? (chat ? "WhatsApp" : "email") : "link", url: orderUrl(o) };
}
/** A project quotation from the chat (Admin › Quotations): the same ten minutes, the same limit. */
export async function holdProjectQuotation(q: { id: string; ref: string; name: string; company: string | null; email: string; phone: string | null; paise: number; title: string; why: string; channel: OrderChannel; chatId: string | null; leadId: string | null; sendNow?: boolean }): Promise<ServiceOrder | null> {
  const o = await insertOrder({
    kind: "project", status: q.paise > AUTO_LIMIT_PAISE && !q.sendNow ? "ask" : "held", channel: q.channel, chat_id: q.chatId, lead_id: q.leadId, quotation_id: q.id, customer_name: q.name, company_name: q.company, customer_email: q.email, customer_phone: q.phone,
    title: q.title, facts: [["Quotation", q.ref]], work: q.title, total_paise: q.paise, first_paise: Math.ceil(q.paise / 2), why: q.why, send_at: later(q.sendNow ? 0 : HOLD_MINUTES),
  });
  return o && !q.sendNow ? hold(o) : o;
}

async function languageOf(o: ServiceOrder): Promise<ReplyLanguage> {
  if (!o.chat_id) return "english";
  const [{ data: chat }, { data: last }] = await Promise.all([
    supabaseAdmin.from("channel_chats").select("reply_language").eq("channel", o.channel).eq("chat_id", o.chat_id).maybeSingle(),
    supabaseAdmin.from("channel_messages").select("body").eq("channel", o.channel).eq("chat_id", o.chat_id).eq("direction", "in").order("created_at", { ascending: false }).limit(5),
  ]);
  return (chat?.reply_language as ReplyLanguage | null) ?? ((last ?? []) as Array<{ body: string }>).map((m) => detectLanguage(m.body)).find((l) => l) ?? "english";
}
type Step = "offer" | "started" | "repaired" | "remind" | "access" | "bigger" | "sorry";
/** In the chat where the customer writes. A quotation comes with its PDF. */
async function deliverChat(o: ServiceOrder, say: Step, url: string, pdf?: { url: string; name: string }): Promise<string | null> {
  if (!o.chat_id || o.channel === "email" || o.channel === "admin") return null;
  const { sendCard, sendFile } = await import("@/lib/omnichannel/channels"), c = chatText(say, o, await languageOf(o), say === "sorry" ? o.report.sorry : "");
  if (!(await sendCard(o.channel, o.chat_id, { ...c, url: c.button ? url : undefined, picture: say === "offer" ? o.picture : null }))) {
    // More than 24 hours after their last message only an approved template may go out.
    const key = say === "offer" ? "quotation" : say === "repaired" ? "repaired" : say === "remind" ? "payment" : null;
    if (o.channel !== "whatsapp" || !key) return null;
    const { sendTemplate } = await import("@/lib/omnichannel/templates");
    return (await sendTemplate(o.chat_id, key, [o.company_name || o.customer_name, o.title, due(o) ? formatPaise(due(o)!.paise) : o.price_text || formatPaise(o.total_paise)], o.token)) ? WAY.whatsapp : null;
  }
  if (pdf) await sendFile(o.channel, o.chat_id, pdf).catch(() => false);
  return WAY[o.channel];
}
async function deliverMail(o: ServiceOrder, say: Step, url: string): Promise<string | null> {
  if (!o.customer_email) return null;
  const [{ sendEmail }, { default: ServiceOrderEmail }] = await Promise.all([import("@/lib/email/send-email"), import("@/emails/service-order-email")]);
  const t = emailText(say, o), withPdf = say === "offer" && o.kind === "repair";
  const pdf = withPdf ? await import("./pdf").then((m) => m.orderPdf(o)).catch(async (e: unknown) => { await recordFailure("order: PDF", e); return null; }) : null;
  const r = await sendEmail({
    to: o.customer_email, from: "vikash", replyTo: "hello", subject: t.subject, category: "transactional", eventType: "service-order", templateKey: "service-order", idempotencyKey: `order:${o.id}:${say}:${o.reminders}:${say === "bigger" ? o.change?.at : o.send_at ?? ""}`,
    ...(pdf ? { attachments: [{ filename: `Quotation-${o.number}.pdf`, content: pdf, contentType: "application/pdf" }] } : {}),
    react: React.createElement(ServiceOrderEmail, { name: o.company_name ? `${o.company_name} team` : o.customer_name, title: t.title, paragraphs: t.paragraphs, facts: [...o.facts.map(([label, value]) => ({ label, value })), { label: "What we do", value: o.work }, ...(o.duration ? [{ label: "Time", value: o.duration }] : []), { label: "Price", value: o.price_text || formatPaise(o.total_paise) }], picture: say === "offer" ? o.picture ?? undefined : undefined, button: t.button, url, number: o.number }),
  });
  if (!r.success || r.status === "suppressed") return null;
  if (say === "offer" && o.lead_id && o.kind === "repair") {
    // The same list as the letters that are sent by hand, so that the picture with the price never goes out twice.
    const { error } = await supabaseAdmin.from("outreach_lead_messages").insert({ lead_id: o.lead_id, step: 4, template: "quotation", to_email: o.customer_email, subject: t.subject, body_text: t.paragraphs.join("\n\n"), status: "sent", outbox_id: r.outboxId ?? null });
    if (error && error.code !== "23505") await recordFailure("leads sheet: quotation", error);
  }
  return "email";
}
/** Sends one step to the customer. Quotations go out in the chat and by email; the other steps where he writes. Null: no way was open. */
export async function deliver(o: ServiceOrder, say: Step): Promise<string | null> {
  const url = orderUrl(o), chat = await deliverChat(o, say, url, say === "offer" && o.kind === "repair" ? { url: `${siteUrl()}/api/order/${o.token}/pdf`, name: `Quotation-${o.number}.pdf` } : undefined);
  const mail = chat && say !== "offer" ? null : await deliverMail(o, say, url);
  return chat && mail ? `${chat} and email` : chat ?? mail;
}
/** Writes what happened into the sheet. The newest line stands on top of the notes. */
export async function noteInSheet(o: Pick<ServiceOrder, "lead_id">, line: string, patch: Record<string, unknown> = {}): Promise<void> {
  if (!o.lead_id) return;
  const lead = await must(supabaseAdmin.from("outreach_leads").select("notes").eq("id", o.lead_id).maybeSingle());
  if (!lead) return;
  await must(supabaseAdmin.from("outreach_leads").update({ ...patch, notes: `${showDay(indiaToday())}, ${line}${lead.notes ? `\n${lead.notes}` : ""}`.slice(0, 4000) }).eq("id", o.lead_id));
}

/** Sends an order that waits. Only one caller can take it, so nothing goes out twice. */
export async function sendOrder(id: string, by: "timer" | "founder"): Promise<"sent" | "failed" | "nothing"> {
  const base = orders().update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", id);
  const o = (await must((by === "timer" ? base.eq("status", "held").lte("send_at", new Date(Date.now() + 5_000).toISOString()) : base.in("status", ["held", "ask", "stopped"])).select("*").maybeSingle())) as ServiceOrder | null;
  if (!o) return "nothing";
  let way: string | null = null, url = orderUrl(o), reason = "There is no open chat and no email address.";
  try {
    if (o.kind === "project") {
      const { publishQuotationById } = await import("@/lib/omnichannel/deal-flow");
      const q = await publishQuotationById(o.quotation_id!);
      url = q.url;
      const chat = await deliverChat(o, "offer", url, { url: `${siteUrl()}/api/documents/quotation/${q.url.split("/").pop()}/pdf`, name: `Quotation-${q.ref}.pdf` });
      way = chat ? `${chat} and email` : "email";
    } else way = o.channel === "admin" && !o.customer_email ? "link" : await deliver(o, "offer");
  } catch (e) {
    reason = e instanceof Error ? e.message.slice(0, 200) : "Unknown error";
    await recordFailure("order: send", e);
  }
  if (!way) {
    await must(orders().update({ status: "ask", sent_at: null }).eq("id", o.id));
    await tell(o, "failed", `${reason}\nLink: ${url}`);
    return "failed";
  }
  if (o.kind !== "payment") await noteInSheet(o, `quotation ${o.number} sent by ${way}: ${o.price_text || formatPaise(o.total_paise)}`, { quote_on: indiaToday(), quote_paise: o.total_paise }).catch((e: unknown) => recordFailure("leads sheet: quotation", e));
  await tell(o, "sent", way === "link" ? `Link: ${url}` : `Sent by ${way}`);
  return "sent";
}
export async function stopOrder(id: string): Promise<boolean> {
  return !!(await must(orders().update({ status: "stopped" }).eq("id", id).in("status", ["ask", "held", "sent"]).select("id").maybeSingle()));
}
/** Orders that the founder can still stop, release or finish. */
export async function openOrders(states: ReadonlyArray<ServiceOrder["status"]> = ["ask", "held"]): Promise<ServiceOrder[]> {
  return ((await must(orders().select("*").in("status", [...states]).order("created_at", { ascending: false }).limit(100))) ?? []) as ServiceOrder[];
}

/** The customer said yes to a repair that is paid afterwards. */
export async function acceptOrder(id: string, via: string): Promise<ServiceOrder | null> {
  const o = (await must(orders().update({ status: "accepted", accepted_at: new Date().toISOString(), reminders: 0 }).eq("id", id).eq("status", "sent").select("*").maybeSingle())) as ServiceOrder | null;
  if (!o) return null;
  await tell(o, "accepted", `Answer by ${via}`);
  await noteInSheet(o, `said yes to ${o.number}`).catch((e: unknown) => recordFailure("leads sheet: yes", e));
  return o;
}
/** The founder has finished the work: the customer gets a short report and the page with the payment. */
export async function markRepaired(id: string, report: Report = {}): Promise<{ order: ServiceOrder; way: string | null } | null> {
  const before = await orderById(id), kept = Object.fromEntries(Object.entries(report).filter(([, v]) => v));
  if (!before) return null;
  const o = (await must(orders().update({ status: "repaired", repaired_at: new Date().toISOString(), reminders: 0, report: { ...before.report, ...kept } }).eq("id", id).eq("kind", "repair").in("status", ["accepted", "sent"]).select("*").maybeSingle())) as ServiceOrder | null;
  if (!o) return null;
  const way = await deliver(o, "repaired").catch(async (e: unknown) => { await recordFailure("order: repaired", e); return null; });
  if (!way) await tell(o, "failed", `The website is noted as repaired, but the customer was not told.\nLink: ${orderUrl(o)}`);
  await noteInSheet(o, `repaired${way ? `, payment page sent by ${way}` : ""}`).catch((e: unknown) => recordFailure("leads sheet: repaired", e));
  return { order: o, way };
}

export interface Details { name: string; email: string; phone: string; company?: string; gstin?: string; address?: string; city?: string; state?: string; postalCode?: string }
export async function saveDetails(o: ServiceOrder, d: Details): Promise<ServiceOrder> {
  const billing = Object.fromEntries((["address", "city", "state", "postalCode", "gstin"] as const).map((k) => [k, d[k]?.trim()]).filter(([, v]) => v));
  return (await must(orders().update({ customer_name: d.name, customer_email: d.email.toLowerCase(), customer_phone: d.phone, company_name: d.company?.trim() || null, billing }).eq("id", o.id).select("*").single())) as ServiceOrder;
}
/** Opens the payment for what is due now. The same part is never charged twice: an unpaid payment is used again. */
export async function payOrder(order: ServiceOrder, d: Details, ipHash?: string): Promise<{ paymentSessionId: string; mode: "sandbox" | "production" }> {
  if (!isCashfreeConfigured()) throw new CheckoutError("Online payments are not available at the moment. Please press “Problem?” and we help you.", 503);
  const done = await oneAtATime(`order-pay:${order.id}`);
  if (!done) throw new CheckoutError("Your payment is being opened already. Please wait a moment.", 409);
  try {
    const o = await saveDetails(order, d), want = due(o);
    if (!want) throw new CheckoutError("There is nothing to pay at the moment.", 409);
    if (o.kind === "meeting" && o.booking_id) {
      const { data: b } = await supabaseAdmin.from("bookings").select("id, slot_time, status").eq("id", o.booking_id).maybeSingle();
      const check = b?.slot_time ? await bookingCheck(d.email.toLowerCase(), b.slot_time) : null;
      if (!b || Date.parse(b.slot_time) < Date.now() || check?.kind === "taken" || check?.kind === "held") throw new CheckoutError("This time is no longer available. Please write “change meeting” in the chat and choose another time.", 409);
      await must(supabaseAdmin.from("bookings").update({ name: d.name, email: d.email.toLowerCase(), phone: d.phone, company: d.company || null, updated_at: new Date().toISOString() }).eq("id", b.id));
    }
    const slug = o.kind === "meeting" ? `meeting-${o.number}`.toLowerCase() : `${o.number}-${want.part}`.toLowerCase();
    const earlier = ((await must(supabaseAdmin.from("payment_orders").select("*").eq("item_slug", slug).order("created_at", { ascending: false }).limit(10))) ?? []) as PaymentOrderRow[];
    if (earlier.some((p) => p.status === "paid" || p.status === "review" || p.paid_at)) throw new CheckoutError("We have received your payment already. Thank you.", 409);
    const customer = { name: d.name, email: d.email, phone: d.phone, company: d.company, gstin: d.gstin }, reuse = earlier.find((p) => p.total_paise === want.paise && p.status !== "cancelled");
    const gst = GST_REGISTERED ? want.paise - Math.round(want.paise / 1.18) : 0;
    const name = o.kind === "repair" ? `${o.title}${want.part === "first" ? ": first half" : want.part === "rest" ? ": second half" : ""}` : o.title;
    const payment = reuse
      ? ((await must(supabaseAdmin.from("payment_orders").update({ customer_name: d.name, customer_email: d.email.toLowerCase(), customer_phone: d.phone, company_name: d.company || null, gstin: d.gstin?.toUpperCase() || null, billing: o.billing }).eq("id", reuse.id).select("*").single())) as PaymentOrderRow)
      : await createPaymentOrder({ purpose: o.kind === "meeting" ? "consultation" : o.kind === "repair" ? "website_repair" : "custom_payment", itemSlug: slug, itemName: name.slice(0, 200), itemOptions: { serviceOrderId: o.id, part: want.part, orderToken: o.token }, basePaise: want.paise - gst, gstPaise: gst, totalPaise: want.paise, customer, billing: o.billing, requirements: { summary: o.work }, links: { bookingId: o.booking_id ?? undefined }, ipHash });
    const { paymentSessionId } = await ensureCashfreeCheckout(payment);
    return { paymentSessionId, mode: getCashfreeMode() };
  } finally {
    await done();
  }
}
export const serviceOrderOf = (p: Pick<PaymentOrderRow, "item_options">) => (p.item_options as { serviceOrderId?: string } | null)?.serviceOrderId ?? null;

/** A payment for an order has arrived. Safe to run twice. Returns the next steps for the email with the invoice. */
export async function recordOrderPayment(p: PaymentOrderRow): Promise<{ nextSteps: string; actionLabel: string; actionUrl: string } | null> {
  const id = serviceOrderOf(p), before = id ? await orderById(id) : null;
  if (!before) return null;
  const part = (p.item_options as { part?: string }).part, at = p.paid_at ?? new Date().toISOString(), amount = formatPaise(p.total_paise), first = part === "first";
  const patch = first ? { first_paid_at: at, accepted_at: before.accepted_at ?? at, reminders: 0, ...(before.status === "repaired" ? {} : { status: "accepted" }) } : { paid_at: at, status: "paid" };
  const o = (await must(orders().update(patch).eq("id", before.id).is(first ? "first_paid_at" : "paid_at", null).select("*").maybeSingle())) as ServiceOrder | null;
  const answer = { nextSteps: first ? "Your order has started. Please open your order page and let us into your website: the short steps for your hosting company stand there. Never send a password. We tell you as soon as everything works, and you pay the second half after that, on the same page." : before.kind === "meeting" ? "Your fee is paid and your time is confirmed. The invitation with the Google Meet link comes in a separate email." : "Everything is paid. Thank you for your trust. If you need anything, press “Problem?” on your order page or answer this email.", actionLabel: "Open your order", actionUrl: orderUrl(before) };
  if (!o) return answer;
  if (o.chat_id && o.kind !== "meeting") {
    const { sendCard } = await import("@/lib/omnichannel/channels");
    const c = chatText(first ? "first" : "paid", o, await languageOf(o), amount);
    await sendCard(o.channel as "whatsapp", o.chat_id, { ...c, url: c.button ? orderUrl(o) : undefined }).catch(() => false);
  }
  if (o.kind !== "meeting" && o.lead_id) {
    const { data: l } = await supabaseAdmin.from("outreach_leads").select("paid_paise").eq("id", o.lead_id).maybeSingle();
    const today = indiaToday();
    await noteInSheet(o, `paid ${amount} for ${o.number}${first ? " (first half)" : ""}`, { paid_on: today, paid_paise: Number(l?.paid_paise ?? 0) + p.total_paise, ...(first ? {} : { again_on: addDays(today, CARE_AFTER_DAYS) }) }).catch((e: unknown) => recordFailure("leads sheet: payment", e));
  }
  if (first) await tell(o, "first");
  else if (o.kind !== "meeting") {
    await tell(o, "paid", o.kind === "repair" ? "I ask for stars tomorrow, and remind you in 30 days to offer website care." : "");
    // A day later the customer is asked how it was.
    if (o.kind === "repair") await publishJsonJob("/api/jobs/order", { id: o.id, step: "stars" }, { notBefore: Date.now() + 86_400_000, deduplicationId: `order-${o.id}-stars` }).catch(() => undefined);
  }
  return answer;
}
/** One question after the work: stars on our page. Never a second time. */
export async function askForStars(id: string): Promise<boolean> {
  const o = await orderById(id);
  if (!o || o.status !== "paid" || o.stars || o.kind !== "repair") return false;
  if (o.chat_id && o.channel !== "email" && o.channel !== "admin") {
    const { sendCard } = await import("@/lib/omnichannel/channels");
    if (await sendCard(o.channel, o.chat_id, { ...chatText("stars", o, await languageOf(o)), url: orderUrl(o) })) return true;
  }
  if (!o.customer_email) return false;
  const [{ sendEmail }, { default: ServiceOrderEmail }] = await Promise.all([import("@/lib/email/send-email"), import("@/emails/service-order-email")]);
  return (await sendEmail({ to: o.customer_email, from: "vikash", replyTo: "hello", subject: "How was our work?", category: "transactional", eventType: "service-order", templateKey: "service-order", idempotencyKey: `order:${o.id}:stars`, react: React.createElement(ServiceOrderEmail, { name: o.company_name ? `${o.company_name} team` : o.customer_name, title: "How was our work?", paragraphs: ["Your website repair is finished and paid. Thank you!", "How was it? It takes one minute to give us 1 to 5 stars and a few words. It helps us to get better.", ...(o.access_removed_at ? [] : ["Please also take our access back. The steps stand on the same page."])], facts: [], button: "Give your stars", url: orderUrl(o), number: o.number }) })).success;
}

/** What a business answers to our letter: a yes starts the quotation or the work by itself. Null: a person or the assistant answers. */
export async function onAnswer(leadId: string, text: string, from: { channel: OrderChannel; chatId?: string | null }): Promise<{ text: string; button?: string; url?: string } | null> {
  const answer = readAnswer(text), language = detectLanguage(ownWords(text)) ?? "english";
  const open = (await must(orders().select("*").eq("lead_id", leadId).in("kind", ["repair", "project"]).not("status", "in", "(paid,stopped)").order("created_at", { ascending: false }).limit(1).maybeSingle())) as ServiceOrder | null;
  const working = open?.status === "accepted" || open?.status === "repaired";
  if (answer === "No" && !working) {
    if (open) await stopOrder(open.id);
    return chatText("no", null, language);
  }
  if (answer === "Later" && !working) return chatText("later", null, language, showDay(addDays(indiaToday(), 30)));
  if (!clearYes(text)) return null;
  if (!open) {
    // Somebody who came to us with our form or a chat: the founder looks at the website first and sends the price himself.
    if (/^(chat|web|meeting)-/.test(leadId)) return null;
    const lead = (await must(supabaseAdmin.from("outreach_leads").select("*").eq("id", leadId).maybeSingle())) as Lead | null;
    return lead && !lead.paid_on && (await quoteForLead(lead, from)) ? chatText("wait", null, language) : null;
  }
  // The chat where the last yes came from gets the next messages.
  if (from.chatId && (open.channel !== from.channel || open.chat_id !== from.chatId)) await orders().update({ channel: from.channel, chat_id: from.chatId }).eq("id", open.id);
  if (open.status === "held" || open.status === "ask") return chatText("wait", null, language);
  if (due(open)) {
    if (from.channel === "email") await deliverMail({ ...open, channel: "email" }, "remind", orderUrl(open)).catch((e: unknown) => recordFailure("order: link again", e));
    return { ...chatText("again", open, language), url: orderUrl(open) };
  }
  if (open.status !== "sent") return null;
  if (open.kind === "project") {
    if (from.channel === "email") await deliverMail({ ...open, channel: "email" }, "remind", orderUrl(open)).catch((e: unknown) => recordFailure("order: link again", e));
    return { text: language === "english" ? "Great! Please accept the quotation on this page. The agreement and the first payment come after that, step by step." : "Super! Indha page-la quotation-a accept pannunga. Agreement-um first payment-um adutha adutha step-a varum.", button: language === "english" ? "Open the quotation" : "Open pannunga", url: orderUrl(open) };
  }
  const started = await acceptOrder(open.id, WAY[from.channel]);
  if (started && from.channel === "email") await deliverMail({ ...started, channel: "email" }, "started", orderUrl(started)).catch((e: unknown) => recordFailure("order: started", e));
  return started ? { ...chatText("started", started, language), url: orderUrl(started) } : null;
}

/** What the assistant knows about a business that we wrote to, so that it answers questions correctly. */
export async function leadFacts(leadId: string): Promise<string> {
  const l = (await must(supabaseAdmin.from("outreach_leads").select("*").eq("id", leadId).maybeSingle())) as Lead | null;
  if (!l) return "";
  const o = (await must(orders().select("*").eq("lead_id", leadId).order("created_at", { ascending: false }).limit(1).maybeSingle())) as ServiceOrder | null;
  if (l.id.startsWith("chat-") && !o) return "";
  return [
    `THIS PERSON answers for the business "${l.name}"${l.website ? ` (${l.website})` : ""}. ${/^(chat|web|meeting)-/.test(l.id) ? "They asked us to repair a fault on their website." : "Vikash Saravanan wrote to them about a fault on their website."}`,
    `Fault: ${l.fault ?? "-"}. ${l.seen ?? ""} ${l.effect ?? ""}`.trim(),
    `Repair: ${o?.work ?? l.work_now ?? "-"}. Time: ${o?.duration ?? l.duration ?? "-"}. Fixed price: ${o ? o.price_text || formatPaise(o.total_paise) : l.price_now ?? "-"}. ${o ? founderNoteState(o) : "They pay below ₹5,000 after the repair, from ₹5,000 one half before and one half after."}`,
    o && ["sent", "accepted", "repaired"].includes(o.status) ? `Their page with all details: ${orderUrl(o)}` : "",
    "Answer their question from these facts in two to four short sentences. Never promise another price, a discount or another date. If they want to start, ask them to answer YES. If you do not know something, say that Vikash answers it personally. Do not start the normal sales questions.",
  ].filter(Boolean).join("\n");
}
const founderNoteState = (o: ServiceOrder) => (o.status === "accepted" ? (o.access_at ? "They have said yes and let us in; the work is running." : "They have said yes. We wait for the access to their website: the steps for their hosting company stand on their page. Never ask for a password and never accept one.") : o.status === "repaired" ? "The repair is finished; the payment is open." : o.status === "paid" ? "Everything is finished and paid." : "");

/** Everything that is due and that the timer has missed, and the friendly reminders. */
export async function runOrders(now = new Date()): Promise<string> {
  let sent = 0, reminded = 0, told = 0;
  for (const o of await openOrders(["held"])) if (o.send_at && Date.parse(o.send_at) <= now.getTime() && (await sendOrder(o.id, "timer")) === "sent") sent++;
  for (const o of await openOrders(["sent", "repaired"])) {
    if (o.kind === "meeting") {
      const { data: b } = await supabaseAdmin.from("bookings").select("slot_time").eq("id", o.booking_id ?? "00000000-0000-0000-0000-000000000000").maybeSingle();
      if (!b || Date.parse(b.slot_time) < now.getTime()) await stopOrder(o.id);
      continue;
    }
    const step = reminderStep(o, now);
    if (!step) continue;
    const mine = (await must(orders().update({ reminders: o.reminders + 1, reminded_at: now.toISOString() }).eq("id", o.id).eq("reminders", o.reminders).in("status", ["sent", "repaired"]).select("*").maybeSingle())) as ServiceOrder | null;
    if (!mine) continue;
    if (step === "remind") reminded += (await deliver(mine, "remind").catch(() => null)) ? 1 : 0;
    else { await tell(mine, "silent"); told++; }
  }
  const locked = await (await import("./repair")).remindAccess(now);
  return `${sent} sent, ${reminded} reminded, ${locked} asked for access, ${told} given to the founder`;
}
/** The reminder for a meeting in the chat where it was arranged, next to the email. */
export async function remindMeetingChat(bookingId: string, link: string | null, when: string, name: string): Promise<void> {
  const o = (await must(orders().select("*").eq("booking_id", bookingId).not("chat_id", "is", null).order("created_at", { ascending: false }).limit(1).maybeSingle())) as ServiceOrder | null;
  if (!o?.chat_id || o.channel === "email" || o.channel === "admin" || !link) return;
  const { sendCard } = await import("@/lib/omnichannel/channels"), ta = (await languageOf(o)) !== "english";
  if (await sendCard(o.channel, o.chat_id, { text: ta ? `Reminder: unga meeting ${when}. Google Meet-la join pannunga.` : `A reminder: your meeting is on ${when}. Please join on Google Meet.`, button: "Open Google Meet", url: link })) return;
  const code = /meet\.google\.com\/([a-z-]+)/.exec(link)?.[1];
  if (o.channel === "whatsapp" && code) await (await import("@/lib/omnichannel/templates")).sendTemplate(o.chat_id, "meeting", [name, when], code);
}
/** The meeting is confirmed: the same message as the email, in the chat where it was arranged. */
export async function tellMeetingChat(bookingId: string, link: string, when: string): Promise<void> {
  const o = (await must(orders().select("*").eq("booking_id", bookingId).not("chat_id", "is", null).order("created_at", { ascending: false }).limit(1).maybeSingle())) as ServiceOrder | null;
  if (!o?.chat_id || o.channel === "email" || o.channel === "admin") return;
  const { sendCard } = await import("@/lib/omnichannel/channels");
  const fresh = { ...o, facts: o.facts.map(([k, v]): [string, string] => (k === "Date and time" ? [k, when] : k === "Place" ? [k, "Google Meet"] : [k, v])) };
  await must(orders().update({ facts: fresh.facts }).eq("id", o.id));
  await sendCard(o.channel, o.chat_id, { ...chatText("confirmed", fresh, await languageOf(o)), url: link });
}

/**
 * A project goes on: its chat hears about it with the next link, and the sheet too. The chat is the one of its quotation,
 * or the one that opened the project (metadata.chat). A chat does not prove an email address, so the links are the plain ones.
 */
export async function projectNews(at: { quotationId?: string; engagementId?: string }, what: "accepted" | "signed" | "paid" | "milestone", paise = 0, step = "", slug = ""): Promise<void> {
  if (!isSupabaseLive()) return;
  try {
    let id = at.quotationId ?? null, projectId = at.engagementId ?? null;
    if (!id && projectId) id = (await must(supabaseAdmin.from("quotations").select("id").eq("engagement_id", projectId).order("created_at", { ascending: false }).limit(1).maybeSingle()))?.id ?? null;
    if (!projectId && id) projectId = (await must(supabaseAdmin.from("quotations").select("engagement_id").eq("id", id).maybeSingle()))?.engagement_id ?? null;
    const o = id ? ((await must(orders().select("*").eq("quotation_id", id).maybeSingle())) as ServiceOrder | null) : null;
    const today = indiaToday(), amount = paise ? formatPaise(paise) : "";
    if (o) {
      if (what === "paid") {
        const { data: l } = o.lead_id ? await supabaseAdmin.from("outreach_leads").select("paid_paise").eq("id", o.lead_id).maybeSingle() : { data: null };
        await noteInSheet(o, `paid ${amount} for the project`, { paid_on: today, paid_paise: Number(l?.paid_paise ?? 0) + paise });
      } else if (what !== "milestone") await noteInSheet(o, what === "accepted" ? "quotation accepted" : "agreement signed", what === "accepted" ? { answer: "Send it", answer_on: today } : {});
      if (what === "accepted" && o.status === "sent") await must(orders().update({ status: "accepted", accepted_at: new Date().toISOString() }).eq("id", o.id));
    }
    const p = projectId ? ((await must(supabaseAdmin.from("client_engagements").select("engagement_ref, company_name, contact_name, project_title, metadata").eq("id", projectId).maybeSingle())) as { engagement_ref: string; company_name: string; contact_name: string; project_title: string; metadata: { chat?: { channel: OrderChannel; chatId: string } } | null } | null) : null;
    const own = p?.metadata?.chat, chat = o?.chat_id && o.channel !== "email" && o.channel !== "admin" ? { channel: o.channel, id: o.chat_id } : own?.chatId ? { channel: own.channel, id: own.chatId } : null;
    if (!p || !chat || chat.channel === "email" || chat.channel === "admin") return;
    const ref = p.engagement_ref, name = p.company_name || p.contact_name, second = what === "paid" && slug === "handover";
    const ta = (await languageOf({ channel: chat.channel, chat_id: chat.id } as ServiceOrder)) !== "english", { sendCard } = await import("@/lib/omnichannel/channels"), page = `${siteUrl()}/client/projects/${ref}`, url = slug ? `${page}/${slug}` : page;
    const card = {
      accepted: { text: ta ? "Nandri! Quotation accept aagiduchu. Adutha step: agreement-a inga online-la sign pannunga." : "Thank you for accepting the quotation. The next step is the agreement. You can sign it online here.", button: "Sign the agreement", url },
      signed: { text: ta ? "Nandri! Agreement sign aagiduchu. Adutha step first half payment, unga project page-la irukku." : "Thank you, the agreement is signed. The advance payment is open on your project page.", button: "Open my project", url },
      paid: second
        // Everything is paid and the project is done: the one moment where asking for a review is fair.
        ? { text: `${ta ? `Nandri, ${amount} vandhuduchu. Ellam pay aagiduchu. Handover unga project page-la irukku.` : `Thank you, we have received ${amount}. Everything is paid. The handover is on your project page.`}${COMPANY.googleReviewUrl ? `\n\n${ta ? "Neenga happy-ah irundha, Google-la oru review podunga. Namma next customer-ku romba help aagum." : "If you are happy with the work, a few words on Google would help the next business find us."}\n${COMPANY.googleReviewUrl}` : ""}`, button: "Open my project", url }
        : { text: ta ? `Nandri, ${amount} vandhuduchu. Unga project start aagiduchu. Invoice-um receipt-um unga email-ku varum.` : `Thank you, we have received ${amount}. Your project has started. The invoice and the receipt come to your email address.`, button: "Open my project", url },
      milestone: { text: ta ? `Unga project-la oru step ready: **${step}**. Paathu, ellam sari-nu sollunga.` : `There is news in your project: **${step}**. Please have a look.`, button: "Open my project", url },
    }[what];
    if (await sendCard(chat.channel, chat.id, card)) return;
    if (chat.channel !== "whatsapp") return;
    // The templates at Meta hold the address /engagement/<ref>. It leads to the project for ever.
    const { sendTemplate } = await import("@/lib/omnichannel/templates");
    if (what === "accepted") await sendTemplate(chat.id, "agreement", [name, p.project_title], `${ref}/sow`);
    else if (what === "paid" && !second) await sendTemplate(chat.id, "started", [name, amount, p.project_title], ref);
    else if (what !== "signed") await sendTemplate(chat.id, "milestone", [name, step || "the handover"], ref);
  } catch (e) {
    await recordFailure(`project news: ${what}`, e);
  }
}

/** Monthly and yearly care plans that end within five days: one email with the link to go on. */
export async function remindCarePlans(now = new Date()): Promise<string> {
  const rows = ((await must(supabaseAdmin.from("payment_orders").select("*").eq("status", "paid").eq("purpose", "maintenance").gte("paid_at", new Date(now.getTime() - 366 * 86_400_000).toISOString()).order("paid_at", { ascending: false }).limit(500))) ?? []) as PaymentOrderRow[];
  let sent = 0;
  const seen = new Set<string>();
  for (const p of rows) {
    // The newest payment of a client for the same plan counts: somebody who has paid again gets no reminder.
    const key = `${p.customer_email}:${p.item_slug}`;
    if (seen.has(key) || !p.paid_at) continue;
    seen.add(key);
    const yearly = /annual|year/i.test(`${(p.item_options as { cycle?: string }).cycle ?? ""} ${p.item_name}`), end = Date.parse(p.paid_at) + (yearly ? 365 : 30) * 86_400_000, days = (end - now.getTime()) / 86_400_000;
    if (days > 5 || days < 0) continue;
    const [{ sendEmail }, { default: ServiceOrderEmail }] = await Promise.all([import("@/lib/email/send-email"), import("@/emails/service-order-email")]);
    const until = showDay(indiaToday(new Date(end)));
    const r = await sendEmail({ to: p.customer_email, from: "hello", subject: `Your care plan ends on ${until}`, category: "transactional", eventType: "service-order", templateKey: "service-order", idempotencyKey: `care-end:${p.id}`, react: React.createElement(ServiceOrderEmail, { name: p.company_name ? `${p.company_name} team` : p.customer_name, title: "Your care plan ends soon", paragraphs: [`Your plan “${p.item_name}” ends on ${until}.`, "To keep updates, backups and support without a break, please renew it on our website.", "Do you have a question? Just answer this email."], facts: [{ label: "Plan", value: p.item_name }, { label: "Ends on", value: until }], button: "Renew the plan", url: `${siteUrl()}/maintenance`, number: p.order_reference }) });
    const { sendTemplate } = await import("@/lib/omnichannel/templates"), digits = p.customer_phone.replace(/\D/g, "");
    if (digits.length >= 10) await sendTemplate(digits.length === 10 ? `91${digits}` : digits, "care", [p.company_name || p.customer_name, p.item_name, until]);
    if (r.success) sent++;
  }
  return `${sent} care plans reminded`;
}
