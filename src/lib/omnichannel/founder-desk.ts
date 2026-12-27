import "server-only";
import { CHAT_MEETING_TYPE } from "@/config/booking";
import { formatPaise } from "@/config/catalog";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { suppressEmail } from "@/lib/email/suppression";
import { insertLead } from "@/lib/forms/persist";
import { getConsultationDurationMinutes, slotProblem } from "@/lib/calendar/consultation-ics";
import { addDays, indiaToday, showDay, type Lead } from "@/lib/leads-sheet/logic";
import { founderOrder, pickOrders, price, type OrderChannel, type ServiceOrder } from "@/lib/orders/rules";
import { leadText, report } from "@/lib/orders/report";
import { askBigger, cannotRepair, giveAccess } from "@/lib/orders/repair";
import { markRepaired, openOrders, orderUrl, paymentPage, quoteForLead, sendOrder, stopOrder } from "@/lib/orders/service";
import { siteUrl } from "@/lib/payments/checkout";
import { sendCard, whatsAppOpen, type InboundMessage } from "./channels";
import { slotTitle } from "./chat-flows-pure";
import { isNo, isYes, matchPeople, waNumber, type FounderPlan, type PersonRow } from "./founder-actions-pure";

/**
 * The founder's desk in his own chat: STOP, SEND and REPAIRED for orders, one "yes" before anything goes to
 * another person, and the actions for the leads sheet, payment pages, meetings and reports.
 */
interface Question { flow: "confirm"; plan: FounderPlan; at: string }
const chats = () => supabaseAdmin.from("channel_chats");
const setQuestion = async (msg: InboundMessage, q: Question | null) => must(chats().update({ pending: q }).eq("channel", msg.channel).eq("chat_id", msg.chatId));
const code = (o: ServiceOrder) => o.number.split("-").at(-1);
const who = (o: ServiceOrder) => o.company_name || o.customer_name;
const list = (rows: ServiceOrder[]) => rows.slice(0, 10).map((o) => `- ${code(o)}: ${who(o)}, ${price(o)}`).join("\n");

const HELP = [
  "**What you can write or say here**",
  "- Leads today. Who answered? Payments this week. Meetings tomorrow. Open orders. Open tickets.",
  "- Open Ravi Stores (everything about one business)",
  "- Quotation for Ravi Stores. Or: quotation for Ravi Stores 6,999",
  "- Ravi Stores said yes. Or: said no. Or: talk again with Ravi Stores on Friday",
  "- STOP holds a quotation. SEND 1001 sends it.",
  "- ACCESS 1001: you are in the website, the time starts. REPAIRED 1001: what you changed. The customer gets the report and the payment page.",
  "- BIGGER 1001 2,999, 3 hours: the reason. The customer decides about the new price. CANNOT 1001: the reason. Then they pay nothing.",
  "- Payment page for Ravi, 5,000 for a logo, 90000 00001",
  "- Meeting with Ravi on Tuesday at 3, ravi@example.com",
  "- New project for Ravi Stores: website, 25,000. Send the agreement to Ravi Stores.",
  "- Answer ticket SUP-…: your words. Send an email to Ravi: your words.",
  "",
  "Voice messages work the same way. Before anything goes to another person, I ask you for one yes.",
].join("\n");

/** Asks for one yes and remembers what it is for. */
export async function askYes(msg: InboundMessage, plan: FounderPlan, text: string): Promise<string> {
  await setQuestion(msg, { flow: "confirm", plan, at: new Date().toISOString() });
  return `${text}\n\nAnswer **YES** or **NO**.`;
}
export async function runFounderDesk(msg: InboundMessage): Promise<string | null> {
  const text = msg.text.trim();
  const { data } = await chats().select("pending").eq("channel", msg.channel).eq("chat_id", msg.chatId).maybeSingle();
  const q = data?.pending as Question | null, waiting = q?.flow === "confirm" && Date.now() - Date.parse(q.at) < 60 * 60_000 ? q : null;
  if (waiting && isYes(text)) {
    await setQuestion(msg, null);
    const { execute } = await import("./founder-actions");
    return execute(waiting.plan, msg);
  }
  if (waiting && isNo(text)) {
    await setQuestion(msg, null);
    return "All right. Nothing was sent.";
  }
  if (/^(help|commands?|what can (i|you) (do|say))[\s?.!]*$/i.test(text)) return HELP;
  const c = founderOrder(text);
  if (!c) return null;
  if (c.act === "stop") {
    const hit = pickOrders(await openOrders(["held", "ask"]), c.name);
    if (!hit.length) return c.name ? null : "Nothing is waiting to go out.";
    for (const o of hit) await stopOrder(o.id);
    return `**Stopped, nothing goes out:**\n${list(hit)}\n\nAnswer SEND ${code(hit[0])} to send it after all.`;
  }
  if (c.act === "send") {
    const hit = pickOrders(await openOrders(c.name ? ["held", "ask", "stopped"] : ["held", "ask"]), c.name);
    if (!hit.length) return c.name ? null : "Nothing is waiting to go out.";
    return hit.length === 1 ? release(hit[0]) : `**Which one?**\n${list(hit)}\n\nAnswer SEND and the number.`;
  }
  const hit = pickOrders((await openOrders(["accepted", "sent"])).filter((o) => o.kind === "repair"), c.name);
  if (!hit.length) return c.name && c.act === "repaired" && !c.note ? null : "No repair is open for this name or number.";
  if (hit.length > 1) return `**Which one?**\n${list(hit)}\n\nPlease write it again with the number.`;
  const o = hit[0];
  if (c.act === "access") return (await giveAccess(o, "founder")) ? `🔑 **Noted: you are in the website of ${who(o)}.** The time starts now.\nSave a copy first. When it works, answer REPAIRED ${code(o)}: what you changed.` : o.access_at ? "The access is noted already." : `**${who(o)} has not said yes yet.** ${orderUrl(o)}`;
  if (c.act === "cannot") {
    if (!c.note) return `Please write the reason too: CANNOT ${code(o)}: the reason in one sentence.`;
    const r = await cannotRepair(o.id, c.note);
    return !r ? "This order is not open any more." : `↩️ **${who(o)} ${r.way ? `is told by ${r.way}` : "could not be reached. Please tell them yourself"}: not repaired, nothing to pay.**${o.first_paid_at ? `\nPlease send ${formatPaise(o.first_paise)} back in Admin → Payments.` : ""}`;
  }
  if (c.act === "bigger") {
    const r = await askBigger(o.id, { paise: c.rupees * 100, hours: c.hours, reason: c.note });
    return typeof r === "string" ? `**Not sent.** ${r}` : r.way ? `✋ **${who(o)} is asked for ${formatPaise(c.rupees * 100)}, by ${r.way}.** Please stop the work until they answer. I tell you at once.` : `**I could not reach ${who(o)}.** Please send this link yourself:\n${orderUrl(o)}`;
  }
  if (c.note || /\d{3,}$/.test(c.name)) return finish(o.id, c.note);
  return askYes(msg, { action: "lead_repaired", name: code(hit[0])! }, `**Is the repair for ${who(hit[0])} finished?**\nI tell them, and send the page with the payment.`);
}
async function release(o: ServiceOrder): Promise<string> {
  const r = await sendOrder(o.id, "founder");
  return r === "sent" ? `✅ **Sent to ${who(o)}**\n${price(o)}\n${orderUrl(o)}` : r === "failed" ? `**It could not be sent to ${who(o)}.** Here is the link for you:\n${orderUrl(o)}` : `**${who(o)}** is no longer waiting. It was sent or paid already.`;
}
async function finish(id: string, changed?: string): Promise<string> {
  const r = await markRepaired(id, changed ? { changed } : {});
  if (!r) return "This order is not open any more.";
  return r.way ? `✅ **${who(r.order)} is told that the website works.**\nThe page with the payment went out by ${r.way}.` : `**Noted as repaired, but I could not reach ${who(r.order)}.** Please send this link yourself:\n${orderUrl(r.order)}`;
}

/** Rows of the leads sheet that he means: a row number or a part of the name. */
async function leadsNamed(name: string): Promise<Lead[]> {
  const no = /^(?:row|no\.?|number|#)?\s*(\d{1,4})$/i.exec(name.trim())?.[1];
  if (no) return ((await must(supabaseAdmin.from("outreach_leads").select("*").eq("no", Number(no)).limit(2))) ?? []) as Lead[];
  const rows = (await must(supabaseAdmin.from("outreach_leads").select("id, name, created_at").limit(3000))) ?? [];
  const ids = matchPeople(rows.map((r: { id: string; name: string; created_at: string }): PersonRow => ({ ...r, email: null, phone: null, source: null })), name).map((r) => r.id).slice(0, 8);
  return ids.length ? (((await must(supabaseAdmin.from("outreach_leads").select("*").in("id", ids))) ?? []) as Lead[]) : [];
}
async function oneLead(name: string): Promise<Lead | string> {
  const hit = await leadsNamed(name);
  if (hit.length === 1) return hit[0];
  return hit.length ? `**Which one?**\n${hit.map((l) => `- Row ${l.no}: ${l.name}${l.town ? `, ${l.town}` : ""}`).join("\n")}\n\nPlease say it again with the row number.` : `**I do not find "${name}" in the leads sheet.**`;
}
/** The best way to reach somebody: WhatsApp while the 24 hours are open, else email, else the link for the founder. */
async function wayTo(phone: string | null, email: string | null): Promise<{ channel: OrderChannel; chatId: string | null; words: string }> {
  const wa = waNumber(phone);
  if (wa && (await whatsAppOpen(wa))) return { channel: "whatsapp", chatId: wa, words: "on WhatsApp" };
  return email ? { channel: "email", chatId: null, words: `by email to ${email}` } : { channel: "admin", chatId: null, words: "as a link that you send yourself" };
}
type Desk = Extract<FounderPlan, { action: "lead_answer" | "lead_quote" | "lead_repaired" | "payment_page" | "book_meeting" | "create_engagement" | "send_agreement" | "answer_ticket" | "report" }>;
export const isDesk = (p: FounderPlan): p is Desk => ["lead_answer", "lead_quote", "lead_repaired", "payment_page", "book_meeting", "create_engagement", "send_agreement", "answer_ticket", "report"].includes(p.action);
const openOrderOf = async (leadId: string) => (await openOrders(["ask", "held", "sent", "accepted", "repaired"])).find((o) => o.lead_id === leadId && o.kind === "repair") ?? null;

/** What will happen, in words, before the yes. A plain text means: this is not possible, and why. */
export async function previewDesk(p: Desk): Promise<{ ask: string; plan: FounderPlan } | string> {
  if (p.action === "payment_page") {
    const known = p.email || p.phone ? null : await oneLead(p.name), lead = known && typeof known !== "string" ? known : null;
    const plan = { ...p, email: p.email ?? lead?.email ?? null, phone: p.phone ?? lead?.whatsapp ?? lead?.phone ?? null };
    return { plan, ask: `**Payment page for ${p.name}**\n- ${formatPaise(Math.round(p.amount_rupees * 100))} for ${p.what}\n- It goes out ${(await wayTo(plan.phone, plan.email)).words}` };
  }
  if (p.action === "book_meeting") {
    const slot = new Date(`${p.date}T${p.time}:00+05:30`).toISOString();
    if (Date.parse(slot) < Date.now()) return "This time is over already. Please say another one.";
    const lead = p.email ? null : await oneLead(p.name), email = p.email ?? (lead && typeof lead !== "string" ? lead.email : null);
    if (!email) return `**Please send me the email address of ${p.name}.** The invitation goes there.`;
    const note = slotProblem(slot, "Asia/Kolkata");
    return { plan: { ...p, email }, ask: `**Meeting with ${p.name}**\n- ${slotTitle(slot)}, 30 minutes on Google Meet, without a fee\n- Topic: ${p.topic || "your project"}\n- Invitation to ${email}${note ? "\n- This is a weekend." : ""}` };
  }
  if (p.action === "create_engagement") {
    const known = p.email ? null : await oneLead(p.company || p.name), lead = known && typeof known !== "string" ? known : null, email = p.email ?? lead?.email;
    if (!email) return `**Please send me the email address of ${p.name}.** The client signs in with it and sees the project there.`;
    const plan = { ...p, email, phone: p.phone ?? lead?.whatsapp ?? lead?.phone ?? null, company: p.company ?? lead?.name ?? null };
    return { plan, ask: `**New project for ${plan.company || p.name}**\n- ${p.project}${p.amount_rupees ? `, ${formatPaise(Math.round(p.amount_rupees * 100))}` : ""}\n- Contact: ${p.name}, ${email}\n- The client gets the invitation to the project page by email` };
  }
  if (p.action === "send_agreement") {
    const e = await engagementNamed(p.name);
    if (typeof e === "string") return e;
    return { plan: { ...p, name: e.engagement_ref }, ask: `**Agreement for ${e.company_name}**\n- ${e.project_title || e.engagement_ref}\n- The link to read and sign goes out ${(await wayTo(e.contact_phone, e.contact_email)).words}` };
  }
  if (p.action === "answer_ticket") {
    const t = await ticketNamed(p.ticket);
    return typeof t === "string" ? t : { plan: { ...p, ticket: t.ticket_ref }, ask: `**Answer to ${t.ticket_ref}** (${t.requester_name || t.requester_email}: ${t.subject})\n\n${p.text}` };
  }
  const lead = p.action === "report" ? null : /^\d{4,}$/.test(p.name) ? pickOrders(await openOrders(["ask", "held", "sent", "accepted", "repaired"]), p.name)[0]?.lead_id ?? null : await oneLead(p.name);
  if (typeof lead === "string" && !/^\d{4,}$/.test("name" in p ? p.name ?? "" : "")) return lead;
  const l = (typeof lead === "string" ? await must(supabaseAdmin.from("outreach_leads").select("*").eq("id", lead).maybeSingle()) : lead) as Lead | null;
  if (!l) return "I do not find this business in the leads sheet.";
  const o = await openOrderOf(l.id);
  if (p.action === "lead_quote") {
    if (o && ["sent", "accepted", "repaired"].includes(o.status)) return `**${l.name} has a quotation already:** ${price(o)}.\n${orderUrl(o)}`;
    const way = await wayTo(l.whatsapp || l.phone, l.email);
    return { plan: { ...p, name: String(l.no) }, ask: `**Quotation for ${l.name}**\n- ${p.work || l.work_now}\n- ${p.amount_rupees ? formatPaise(Math.round(p.amount_rupees * 100)) : l.price_now}\n- It goes out ${way.words}` };
  }
  if (p.action === "lead_repaired") return o && ["sent", "accepted"].includes(o.status) ? { plan: { ...p, name: code(o)! }, ask: `**Is the repair for ${l.name} finished?**\nI tell them, and send the page with the payment.` } : `**There is no running order for ${l.name}.** Say "quotation for ${l.name}" first.`;
  return { plan: { ...p, name: String(l.no) } as FounderPlan, ask: `**${l.name} said no?**\nThen nobody writes to them again.` };
}

interface Engagement { id: string; engagement_ref: string; company_name: string; contact_name: string; contact_email: string; contact_phone: string | null; project_title: string | null }
async function engagementNamed(name: string): Promise<Engagement | string> {
  const rows = ((await must(supabaseAdmin.from("client_engagements").select("id, engagement_ref, company_name, contact_name, contact_email, contact_phone, project_title, created_at").order("created_at", { ascending: false }).limit(500))) ?? []) as Array<Engagement & { created_at: string }>;
  const exact = rows.find((r) => r.engagement_ref.toLowerCase() === name.toLowerCase());
  if (exact) return exact;
  const words = name.toLowerCase().split(/\s+/), hit = rows.filter((r) => words.every((w) => `${r.company_name} ${r.contact_name} ${r.project_title}`.toLowerCase().includes(w)));
  return hit.length === 1 ? hit[0] : hit.length ? `**Which project?**\n${hit.slice(0, 8).map((r) => `- ${r.engagement_ref}: ${r.company_name}, ${r.project_title ?? ""}`).join("\n")}` : `**There is no project for "${name}".** Say "create a project for ${name}" first.`;
}
interface Ticket { id: string; ticket_ref: string; subject: string; requester_name: string | null; requester_email: string | null; page_url: string | null; message: string | null }
async function ticketNamed(ref: string): Promise<Ticket | string> {
  const t = (await must(supabaseAdmin.from("support_tickets").select("id, ticket_ref, subject, requester_name, requester_email, page_url, message").ilike("ticket_ref", `%${ref.replace(/[^\w-]/g, "")}`).order("created_at", { ascending: false }).limit(2))) as Ticket[] | null;
  return t?.length === 1 ? t[0] : t?.length ? "**Two tickets end like this.** Please send the full number." : `**I do not find the ticket ${ref}.** Say "open tickets" to see the numbers.`;
}

export async function executeDesk(p: Desk, msg: InboundMessage): Promise<string> {
  if (p.action === "create_engagement") {
    const { createEngagement } = await import("@/lib/engagements/db");
    const r = await createEngagement({ companyName: p.company || p.name, contactName: p.name, contactEmail: p.email!, contactPhone: p.phone, projectTitle: p.project, budgetRange: p.amount_rupees ? String(p.amount_rupees) : null, notes: "Created by the founder on WhatsApp", sendEmailImmediately: true });
    return r.success && r.engagement ? `✅ **The project ${r.engagement.engagement_ref} is open.**\n${r.emailDispatched === false ? "The invitation could not be emailed; please send it from Admin → Engagements." : `The invitation is on its way to ${p.email}.`}\n${siteUrl()}/admin/engagements` : `**The project was not created.** ${r.error ?? "Please try again."}`;
  }
  if (p.action === "send_agreement") {
    const e = await engagementNamed(p.name);
    if (typeof e === "string") return e;
    const url = `${siteUrl()}/engagement/${e.engagement_ref}/sow`, way = await wayTo(e.contact_phone, e.contact_email), text = "Your agreement is ready. You can read it and sign it online. It takes a few minutes.";
    let ok = false;
    if (way.channel === "whatsapp") ok = await sendCard("whatsapp", way.chatId!, { text: `**Agreement for ${e.project_title || "your project"}**\n${text}`, button: "Open the agreement", url });
    if (!ok) {
      const [{ sendEmail }, { default: ServiceOrderEmail }, { createElement }] = await Promise.all([import("@/lib/email/send-email"), import("@/emails/service-order-email"), import("react")]);
      ok = (await sendEmail({ to: e.contact_email, from: "vikash", replyTo: "hello", subject: `Agreement for ${e.project_title || "your project"}`, category: "transactional", eventType: "service-order", templateKey: "service-order", idempotencyKey: `founder-agreement:${msg.externalId}`, react: createElement(ServiceOrderEmail, { name: e.contact_name, title: "Your agreement is ready", paragraphs: [text, "The work starts after both sides have signed and the first half is paid."], facts: [{ label: "Project", value: e.project_title || e.engagement_ref }], button: "Open the agreement", url, number: e.engagement_ref }) })).success;
    }
    return ok ? `✅ **The agreement went out to ${e.contact_name}.**\n${url}` : `**It could not be sent.** Please send this link yourself:\n${url}`;
  }
  if (p.action === "answer_ticket") {
    const t = await ticketNamed(p.ticket);
    if (typeof t === "string") return t;
    await must(supabaseAdmin.from("support_ticket_messages").insert({ ticket_id: t.id, sender_type: "agent", sender_name: "Vikash Saravanan", message: p.text }));
    const wa = /WhatsApp \+(\d{11,15})/.exec(t.message ?? "")?.[1] ?? null, mail = t.requester_email && !t.requester_email.endsWith(".invalid") ? t.requester_email : null;
    let ok = wa ? await sendCard("whatsapp", wa, { text: `**Answer to your ticket ${t.ticket_ref}**\n\n${p.text}` }) : false;
    if (mail) {
      const [{ sendEmail }, { default: OperationalNoticeEmail }, { createElement }] = await Promise.all([import("@/lib/email/send-email"), import("../../../emails/operational-notice-email"), import("react")]);
      ok = (await sendEmail({ to: mail, from: "hello", subject: `Answer to your ticket ${t.ticket_ref}`, react: createElement(OperationalNoticeEmail, { title: `Answer to your ticket ${t.ticket_ref}`, text: p.text }), category: "transactional", idempotencyKey: `founder-ticket:${msg.externalId}` })).success || ok;
    }
    await supabaseAdmin.from("support_tickets").update({ status: "Waiting on Client" }).eq("id", t.id).in("status", ["Open", "In Progress"]);
    return ok ? `✅ **Your answer to ${t.ticket_ref} is sent.**` : `**Your answer is saved in ${t.ticket_ref}, but it could not be delivered.** Please call or write an email.`;
  }
  if (p.action === "report") {
    if (p.what !== "lead") return report(p.what, p.days);
    const l = p.name ? await oneLead(p.name) : "**Which business?**";
    return typeof l === "string" ? l : leadText(l);
  }
  if (p.action === "lead_repaired") {
    const hit = pickOrders(await openOrders(["accepted", "sent"]), p.name);
    return hit.length === 1 ? finish(hit[0].id, p.changed ?? undefined) : "This order is not open any more.";
  }
  if (p.action === "payment_page") {
    const way = await wayTo(p.phone ?? null, p.email ?? null);
    const o = await paymentPage({ name: p.name, email: p.email, phone: p.phone, paise: Math.round(p.amount_rupees * 100), what: p.what, channel: way.channel, chatId: way.chatId });
    const sent = await sendOrder(o.id, "founder");
    return `${sent === "sent" && way.channel !== "admin" ? `✅ **Sent ${way.words}**` : "✅ **The payment page is ready.** Please send this link:"}\n${price(o)} for ${p.what}\n${orderUrl(o)}`;
  }
  if (p.action === "book_meeting") {
    const slot = new Date(`${p.date}T${p.time}:00+05:30`).toISOString();
    const stored = await insertLead("bookings", { name: p.name, email: p.email!.toLowerCase(), phone: p.phone || null, consultation_type: CHAT_MEETING_TYPE, slot_time: slot, duration_minutes: getConsultationDurationMinutes(CHAT_MEETING_TYPE), timezone: "Asia/Kolkata", notes: p.topic || null, status: "Pending" });
    if (!stored.ok) return `**The meeting was not saved.** ${stored.message}`;
    const { autoScheduleConsultation } = await import("@/lib/bookings/auto-meet");
    const r = await autoScheduleConsultation(stored.id);
    return r.ok ? `✅ **Meeting with ${p.name}: ${slotTitle(slot)}**\nThe invitation is on its way.\n${r.link}` : `**The meeting is saved, but there is no Meet link yet.** Reply with a Google Meet link, and I send the invitation.`;
  }
  const l = await oneLead(p.name);
  if (typeof l === "string") return l;
  if (p.action === "lead_quote") {
    const open = await openOrderOf(l.id);
    if (open && ["ask", "held"].includes(open.status)) return release(open);
    const way = await wayTo(l.whatsapp || l.phone, l.email);
    const o = await quoteForLead(l, way, { sendNow: true, pricePaise: p.amount_rupees ? Math.round(p.amount_rupees * 100) : undefined, work: p.work ?? undefined });
    return o ? release(o) : `**No quotation for ${l.name}:** the price or the work is missing in the sheet, or an order is open already.`;
  }
  const today = indiaToday(), note = (t: string) => `${showDay(today)}, phone: ${t}${l.notes ? `\n${l.notes}` : ""}`.slice(0, 4000);
  const set = (patch: Record<string, unknown>) => must(supabaseAdmin.from("outreach_leads").update({ first_on: l.first_on ?? today, way: l.way ?? "Phone", answer_on: today, ...patch }).eq("id", l.id));
  if (p.answer === "no") {
    await set({ answer: "No", notes: note("said no") });
    if (l.email) await suppressEmail(l.email, "manual", "answer-no");
    const o = await openOrderOf(l.id);
    if (o) await stopOrder(o.id);
    return `✅ **Noted: ${l.name} said no.** Nobody writes to them again.`;
  }
  if (p.answer === "later") {
    const on = p.again_on ?? addDays(today, 30);
    await set({ answer: "Later", again_on: on, notes: note(`talk again on ${showDay(on)}`) });
    return `✅ **Noted: talk to ${l.name} again on ${showDay(on)}.** It comes into your list on that day.`;
  }
  await set({ answer: "Send it", notes: note("said yes") });
  const next = await previewDesk({ action: "lead_quote", name: String(l.no) });
  return typeof next === "string" ? `✅ **Noted: ${l.name} said yes.**\n${next}` : askYes(msg, next.plan, `✅ Noted: ${l.name} said yes. Shall I send this now?\n\n${next.ask}`);
}
