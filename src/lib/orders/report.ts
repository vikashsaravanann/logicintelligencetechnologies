import "server-only";
import { formatPaise } from "@/config/catalog";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { clientSteps, readProjects } from "@/lib/admin/projects";
import { MY_TURN, sinceText, stepLabel } from "@/lib/admin/projects-pure";
import { recordFailure } from "@/lib/ops/failure";
import { addDays, indiaToday, nextStep, showDay, todayList, type Lead } from "@/lib/leads-sheet/logic";
import { mondayLessons } from "@/lib/omnichannel/founder-lessons";
import { slotTitle } from "@/lib/omnichannel/chat-flows-pure";
import { stateText, type ServiceOrder } from "./rules";
import { istTime, openOrders, orderUrl } from "./service";

export type ReportKind = "today" | "answers" | "payments" | "meetings" | "orders" | "tickets" | "lead";
const dayStart = (day: string) => new Date(`${day}T00:00:00+05:30`).toISOString();
const phoneOf = (l: Pick<Lead, "whatsapp" | "phone">) => l.whatsapp || l.phone;
const codeOf = (o: ServiceOrder) => o.number.split("-").at(-1);

async function sheet(): Promise<Lead[]> {
  return ((await must(supabaseAdmin.from("outreach_leads").select("id, no, name, town, country, email, phone, whatsapp, contact, website, fault, price_now, work_now, duration, priority, archived, checked_on, looked_on, still_there, recheck, recheck_on, first_on, second_on, third_on, answer, answer_on, quote_on, paid_on, again_on, notes, say_en, say_tanglish").eq("archived", false).order("no").limit(3000))) ?? []) as unknown as Lead[];
}
const lineOf = (l: Lead, today: string) => `- **${l.name}**${phoneOf(l) ? `, ${phoneOf(l)}` : ""}: ${nextStep(l, today).text}`;
const orderLine = (o: ServiceOrder) => `- **${codeOf(o)} ${o.company_name || o.customer_name}**, ${o.price_text || formatPaise(o.total_paise)}: ${stateText(o, istTime)}`;

async function paid(from: string) {
  const rows = (await must(supabaseAdmin.from("payment_orders").select("total_paise, item_name, customer_name, company_name, paid_at").eq("status", "paid").gte("paid_at", from).order("paid_at", { ascending: false }).limit(200))) ?? [];
  return { rows, sum: rows.reduce((n: number, r: { total_paise: number }) => n + r.total_paise, 0) };
}
async function meetings(from: string, to: string) {
  return (await must(supabaseAdmin.from("bookings").select("name, company, notes, consultation_type, slot_time, status, calendar_event_id").in("status", ["Pending", "Scheduled", "Rescheduled"]).gte("slot_time", from).lt("slot_time", to).order("slot_time").limit(50))) ?? [];
}
const meetingLine = (b: { name: string; company: string | null; notes: string | null; consultation_type: string | null; slot_time: string; calendar_event_id: string | null }) => `- **${slotTitle(b.slot_time)}**, ${b.name}${b.company ? ` (${b.company})` : ""}: ${(b.notes || b.consultation_type || "Meeting").slice(0, 90)}${b.calendar_event_id?.startsWith("https://") ? `\n${b.calendar_event_id}` : ""}`;

/** One business with everything that matters on the phone. */
export async function leadText(l: Lead): Promise<string> {
  const o = (await must(supabaseAdmin.from("service_orders").select("*").eq("lead_id", l.id).order("created_at", { ascending: false }).limit(1).maybeSingle())) as ServiceOrder | null;
  return [
    `**${l.name}**, row ${l.no}${l.town ? `, ${l.town}` : ""}`,
    `- Next: ${nextStep(l, indiaToday()).text}`,
    l.contact ? `- Ask for: ${l.contact}` : "", phoneOf(l) ? `- Phone: ${phoneOf(l)}` : "", l.email ? `- Email: ${l.email}` : "", l.website ? `- Website: ${l.website}` : "",
    `- Wrong: ${l.fault ?? "not written down"}`, `- Price: ${l.price_now ?? "none"}${l.duration ? `, ${l.duration}` : ""}. ${l.work_now ?? ""}`,
    o ? `- Order ${codeOf(o)}: ${stateText(o, istTime)}\n${orderUrl(o)}` : "",
    l.answer ? `- Answer: ${l.answer}${l.answer_on ? `, ${showDay(l.answer_on)}` : ""}` : "", l.notes ? `- Last note: ${l.notes.split("\n")[0].slice(0, 240)}` : "",
    l.country === "IN" && (l.say_tanglish || l.say_en) ? `\nSay on the phone: “${l.say_tanglish || l.say_en}”` : "",
  ].filter(Boolean).join("\n");
}

export async function report(what: Exclude<ReportKind, "lead">, days?: number | null): Promise<string> {
  const today = indiaToday();
  switch (what) {
    case "today": {
      const { due, next } = todayList(await sheet(), today, 6);
      return [`**Today: ${due.length} due**`, ...(due.length ? due.slice(0, 15).map((l) => lineOf(l, today)) : ["Nothing is due."]), "", "**Next new businesses**", ...next.map((l) => lineOf(l, today))].join("\n");
    }
    case "answers": {
      const from = addDays(today, 1 - (days ?? 1)), rows = (await sheet()).filter((l) => l.answer && l.answer !== "Came back" && l.answer_on && l.answer_on >= from).sort((a, b) => b.answer_on!.localeCompare(a.answer_on!));
      return [`**${rows.length} ${rows.length === 1 ? "answer" : "answers"}${days && days > 1 ? ` in ${days} days` : " today"}**`, ...rows.slice(0, 20).map((l) => `- **${l.name}**${phoneOf(l) ? `, ${phoneOf(l)}` : ""}: ${l.answer}. ${(l.notes ?? "").split("\n")[0].slice(0, 160)}`)].join("\n");
    }
    case "payments": {
      const { rows, sum } = await paid(dayStart(addDays(today, 1 - (days ?? 7))));
      return [`**${formatPaise(sum)} in ${days ?? 7} ${(days ?? 7) === 1 ? "day" : "days"}**`, ...(rows.length ? rows.slice(0, 20).map((r: { total_paise: number; item_name: string; customer_name: string; company_name: string | null; paid_at: string }) => `- **${formatPaise(r.total_paise)}**, ${r.company_name || r.customer_name}: ${r.item_name}, ${showDay(indiaToday(new Date(r.paid_at)))}`) : ["No payment in this time."])].join("\n");
    }
    case "meetings": {
      const rows = await meetings(new Date().toISOString(), dayStart(addDays(today, (days ?? 2) + 0)));
      return [`**${rows.length} ${rows.length === 1 ? "meeting" : "meetings"} until ${showDay(addDays(today, (days ?? 2) - 1))}**`, ...(rows.length ? rows.map(meetingLine) : ["No meeting."])].join("\n");
    }
    case "tickets": {
      const rows = (await must(supabaseAdmin.from("support_tickets").select("ticket_ref, subject, requester_name, created_at").in("status", ["Open", "In Progress"]).order("created_at").limit(20))) ?? [];
      return [`**${rows.length} open ${rows.length === 1 ? "ticket" : "tickets"}**`, ...(rows.length ? rows.map((t: { ticket_ref: string; subject: string; requester_name: string | null; created_at: string }) => `- **${t.ticket_ref}**, ${t.requester_name ?? "Client"}: ${t.subject}, since ${showDay(indiaToday(new Date(t.created_at)))}`) : ["Everything is answered."])].join("\n");
    }
    default: {
      const rows = await openOrders(["ask", "held", "accepted", "repaired", "sent"]);
      return [`**${rows.length} open ${rows.length === 1 ? "order" : "orders"}**`, ...(rows.length ? rows.slice(0, 25).map(orderLine) : ["No order is open."])].join("\n");
    }
  }
}

/** A part of the report that must never stop the rest of it. */
const safely = <T>(area: string, work: Promise<T[]>): Promise<T[]> => work.catch(async (error) => { await recordFailure(`report: ${area}`, error); return []; });

/** 9:00: what to do today. 20:00: what came in. */
export async function dailyReport(when: "morning" | "evening"): Promise<{ title: string; lines: string[] }> {
  const today = indiaToday(), [leads, open] = await Promise.all([sheet(), openOrders(["ask", "held", "accepted", "repaired", "sent"])]);
  if (when === "morning") {
    const mine = (await safely("projects", readProjects())).filter((p) => p.turn === "mine"), now = new Date();
    const { due, next } = todayList(leads, today, 5), meet = await meetings(dayStart(today), dayStart(addDays(today, 1))), work = open.filter((o) => o.status === "accepted" || o.status === "ask");
    return { title: `☀️ Good morning, Vikash. ${due.length + work.length + mine.length + meet.length ? "Your day:" : "Nothing is due today."}`, lines: [
      ...(meet.length ? ["", `**Meetings: ${meet.length}**`, ...meet.map(meetingLine)] : []),
      ...(work.length + mine.length ? ["", `**Your turn: ${work.length + mine.length}**`, ...mine.slice(0, 10).map((p) => `- **${p.business}**, ${stepLabel(p.step)}: ${MY_TURN[p.step.key]}, ${sinceText(p.since, now)}`), ...work.slice(0, 10).map(orderLine)] : []),
      "", `**To write or call: ${due.length}**`, ...due.slice(0, 10).map((l) => lineOf(l, today)),
      "", "**Next new businesses**", ...next.map((l) => lineOf(l, today)),
      ...(await mondayLessons()),
    ] };
  }
  const start = dayStart(today), money = await paid(start), answers = leads.filter((l) => l.answer && l.answer !== "Came back" && l.answer_on === today);
  const [steps, { count: letters }, { count: enquiries }, tomorrow] = await Promise.all([
    safely("steps of clients", clientSteps(start)),
    supabaseAdmin.from("outreach_lead_messages").select("id", { count: "exact", head: true }).eq("status", "sent").gte("created_at", start),
    supabaseAdmin.from("contact_leads").select("id", { count: "exact", head: true }).gte("created_at", start),
    meetings(dayStart(addDays(today, 1)), dayStart(addDays(today, 2))),
  ]);
  return { title: "🌙 Your day in numbers", lines: [
    `- Letters sent: ${letters ?? 0}`, `- Answers: ${answers.length}`, `- New enquiries: ${enquiries ?? 0}`, `- Paid: ${formatPaise(money.sum)} (${money.rows.length})`,
    ...(answers.length ? ["", "**Answers**", ...answers.slice(0, 8).map((l) => `- **${l.name}**: ${l.answer}`)] : []),
    ...(steps.length ? ["", `**Steps that clients finished: ${steps.length}**`, ...steps.slice(0, 10).map((s) => `- **${s.business}**: ${s.step}`)] : []),
    ...(open.length ? ["", `**Open orders: ${open.length}**`, ...open.slice(0, 10).map(orderLine)] : []),
    ...(tomorrow.length ? ["", "**Meetings tomorrow**", ...tomorrow.map(meetingLine)] : []),
  ] };
}
