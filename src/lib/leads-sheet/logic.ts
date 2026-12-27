/**
 * Admin › Leads Sheet: the rules behind the sheet. Pure functions, used by the
 * page, the send route and the tests. The businesses themselves live only in the
 * database (outreach_leads), never in this repository.
 */
import { COMPANY } from "@/config/company";
import { typicalTime } from "@/config/repair-details";
import type { Intake } from "@/config/website-intake";
import { REPAIR_PAY_AFTER_BELOW_PAISE, repairUsd } from "@/config/website-repair";

export const ANSWERS = ["Send it", "Later", "Other answer", "No", "Came back"] as const;
export const WAYS = ["Email", "Form", "WhatsApp", "Phone"] as const;
export const PRIORITIES = ["Top twenty", "Write first", "Write next", "Own lead"] as const;
/** More emails than this on one day can bring a young address into the spam folder. */
export const DAILY_EMAILS = 40;

export interface Lead {
  id: string; no: number; page: number | null; priority: (typeof PRIORITIES)[number]; region: string; country: string;
  name: string; trade: string | null; town: string | null; website: string | null; url: string | null;
  phone: string | null; phone_source: string | null; whatsapp: string | null; email: string | null; email_source: string | null; route: string | null;
  contact: string | null; language: string | null; best_time: string | null; story: string | null;
  fault: string | null; fault_key: string | null; seen: string | null; see_it: string | null; effect: string | null;
  say_en: string | null; say_tanglish: string | null; topic: string | null;
  subject: string | null; message: string[]; follow_subject: string | null; follow_up: string[]; tanglish_subject: string | null; tanglish: string[];
  price_now: string | null; work_now: string | null; duration: string | null; price_all: string | null; work_all: string | null;
  shot: string | null; checked_on: string | null;
  looked_on: string | null; still_there: boolean | null; first_on: string | null; way: string | null; second_on: string | null; third_on: string | null;
  answer: (typeof ANSWERS)[number] | null; answer_on: string | null; quote_on: string | null; quote_paise: number | null;
  paid_on: string | null; paid_paise: number | null; again_on: string | null; notes: string | null;
  recheck_on: string | null; recheck: "Still there" | "Repaired" | "Not clear" | "Does not open" | null; recheck_note: string | null;
  archived: boolean; edited: string[]; updated_at: string;
  /** What the customer wrote in our form "Let us check your website". */
  intake?: Intake | null;
}

export function indiaToday(now: Date = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** "28 Dec 2026" */
export function showDay(day: string | null | undefined): string {
  if (!day) return "";
  return new Date(`${day.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

/** The last day on which somebody saw the fault with their own eyes or the automatic check found it. */
export function lastSeen(l: Lead): string | null {
  const days = [l.checked_on, l.still_there === false ? null : l.looked_on, l.recheck === "Still there" ? l.recheck_on : null].filter((d): d is string => !!d);
  return days.length ? days.sort().at(-1)! : null;
}
/** A message may say "today your website shows …" only while the last look is recent. The automatic check runs on the 1st and the 15th. */
export function isFresh(l: Lead, today: string): boolean {
  const seen = lastSeen(l);
  return !!seen && seen >= addDays(today, -17) && !gone(l);
}
function gone(l: Lead): boolean {
  if (l.still_there === false) return true;
  return l.recheck === "Repaired" && !lookedAfter(l);
}
/** A later look by hand counts more than the automatic check. */
function lookedAfter(l: Lead): boolean {
  return !!(l.looked_on && l.recheck_on && l.looked_on >= l.recheck_on);
}

export type StepKind = "stop" | "client" | "quote" | "price" | "again" | "reply" | "other-way" | "repaired" | "third" | "second" | "first" | "look";
export interface NextStep { kind: StepKind; text: string; due: string | null }

/** What to do next with this business, and when. The same rules as in the book. */
export function nextStep(l: Lead, today: string): NextStep {
  if (l.answer === "No") return { kind: "stop", text: "Stop: never write again", due: null };
  if (l.paid_on) return { kind: "client", text: "Client: offer website care", due: l.again_on };
  if (l.answer === "Later") return { kind: "again", text: "Talk again", due: l.again_on ?? addDays(l.answer_on ?? today, 30) };
  if (l.quote_on) return { kind: "quote", text: "Ask about the quotation", due: l.again_on ?? addDays(l.quote_on, 3) };
  if (l.answer === "Send it") return { kind: "price", text: "Send the picture and the price", due: l.answer_on ?? today };
  // Somebody who came with our form "Please look at my website".
  if (l.intake && l.answer === "Other answer") return { kind: "price", text: "Look at the website, then send the price", due: l.again_on ?? l.answer_on ?? today };
  if (l.answer === "Other answer") return { kind: "reply", text: "Reply to the answer", due: l.again_on ?? l.answer_on ?? today };
  if (l.answer === "Came back") return { kind: "other-way", text: l.phone ? "Email came back: call or use the form" : "Email came back: use the form", due: l.again_on ?? l.answer_on ?? today };
  if (gone(l)) return { kind: "repaired", text: "Fault is gone: no message", due: null };
  if (l.third_on) return { kind: "stop", text: "Three messages sent: stop", due: null };
  if (l.second_on) return { kind: "third", text: "Send the last message", due: l.again_on ?? addDays(l.first_on ?? l.second_on, 12) };
  if (l.first_on) return { kind: "second", text: "Send the second message", due: l.again_on ?? addDays(l.first_on, 5) };
  const open: NextStep = { kind: "look", text: "Open the website and look", due: l.again_on };
  if (l.recheck === "Does not open" && !lookedAfter(l)) return open;
  if (isFresh(l, today)) return { kind: "first", text: "Write the first message", due: l.again_on };
  if (l.recheck === "Not clear" || l.recheck === "Does not open") return open;
  return { kind: "look", text: "Look again, then write", due: l.again_on };
}

const ORDER: Record<Lead["priority"], number> = { "Own lead": 0, "Top twenty": 1, "Write first": 2, "Write next": 3 };
/** Late and due steps first (oldest first), then the best new businesses. */
export function todayList(leads: Lead[], today: string, fresh = 15): { due: Lead[]; next: Lead[] } {
  const open = leads.filter((l) => !l.archived).map((l) => ({ l, s: nextStep(l, today) }));
  const due = open.filter(({ s }) => s.due && s.due <= today && s.kind !== "stop" && s.kind !== "repaired").sort((a, b) => a.s.due!.localeCompare(b.s.due!) || a.l.no - b.l.no).map(({ l }) => l);
  const next = open.filter(({ s }) => !s.due && (s.kind === "first" || s.kind === "look")).sort((a, b) => ORDER[a.l.priority] - ORDER[b.l.priority] || Number(!a.l.email) - Number(!b.l.email) || a.l.no - b.l.no).slice(0, fresh).map(({ l }) => l);
  return { due, next };
}

/** 1 first, 2 second, 3 last message, 4 picture with price. Null: nothing may be sent by email now. */
export type MessageStep = 1 | 2 | 3 | 4;
export function emailStep(l: Lead): MessageStep | null {
  if (!l.email || l.answer === "No" || l.answer === "Came back" || l.paid_on || l.archived) return null;
  if (l.answer) return l.quote_on ? null : 4;
  if (gone(l)) return null;
  if (!l.first_on) return 1;
  if (!l.second_on) return 2;
  return l.third_on ? null : 3;
}
/** The step of a message on WhatsApp: the same order as by email, also without an email address or after an email came back. */
export function chatStep(l: Lead): MessageStep | null {
  return l.answer === "Came back" ? 1 : emailStep({ ...l, email: l.email || "-" });
}
/** What the sheet writes down when a WhatsApp message goes out. The next step and its date follow from this. */
export function chatPatch(l: Lead, today: string): Partial<Omit<Lead, "intake">> | null {
  const step = chatStep(l);
  if (!step) return null;
  if (step === 1) return { first_on: today, way: "WhatsApp", ...(l.answer === "Came back" ? { answer: null, answer_on: null } : {}) };
  return { [STEP_COLUMN[step]]: today, ...(step === 4 && l.quote_paise === null ? { quote_paise: rupeesToPaise(l.price_now) } : {}) };
}

/** Rows that look like the same business: often a name that was overwritten by mistake. */
export function doubles(leads: Lead[]): Array<{ what: "name" | "email" | "website"; value: string; rows: number[] }> {
  const out: Array<{ what: "name" | "email" | "website"; value: string; rows: number[] }> = [];
  for (const what of ["name", "email", "website"] as const) {
    const seen = new Map<string, { value: string; rows: number[] }>();
    for (const l of leads) {
      const value = l[what], key = (value ?? "").toLowerCase().replace(what === "name" ? /[^\p{L}\p{N}]/gu : /\s/g, "");
      if (!value || key.length < 3 || l.archived) continue;
      const entry = seen.get(key) ?? { value, rows: [] };
      entry.rows.push(l.no);
      seen.set(key, entry);
    }
    for (const entry of seen.values()) if (entry.rows.length > 1) out.push({ what, ...entry });
  }
  return out;
}
export const STEP_NAME: Record<MessageStep, string> = { 1: "First message", 2: "Second message", 3: "Last message", 4: "Picture and price" };
/** The date column that a sent message fills in. */
export const STEP_COLUMN: Record<MessageStep, "first_on" | "second_on" | "third_on" | "quote_on"> = { 1: "first_on", 2: "second_on", 3: "third_on", 4: "quote_on" };

/** "₹1,999" → 199900; "$25" → null */
export function rupeesToPaise(text: string | null | undefined): number | null {
  const m = /₹\s?([\d,]+)/.exec(text ?? "");
  return m ? Number(m[1].replace(/,/g, "")) * 100 : null;
}
export function paidAfterwards(price: string | null): boolean {
  const paise = rupeesToPaise(price);
  if (paise !== null) return paise < REPAIR_PAY_AFTER_BELOW_PAISE;
  const usd = /\$\s?([\d,]+)/.exec(price ?? "");
  return !!usd && Number(usd[1].replace(/,/g, "")) < Number(repairUsd(REPAIR_PAY_AFTER_BELOW_PAISE).replace(/[^\d.]/g, ""));
}

export interface Draft { subject: string; paragraphs: string[] }

/** The ready-made text for a step. Everything in it can be changed before sending. */
export function draft(l: Lead, step: MessageStep, tanglish = false): Draft {
  const hello = `Hello ${l.name} team,`;
  const topic = l.topic || "your website";
  if (step === 1) {
    if (tanglish && l.tanglish.length) return { subject: l.tanglish_subject || l.subject || "Unga website", paragraphs: l.tanglish.filter((p) => !/^(Nandri,|Vendaam-na)/.test(p)) };
    return { subject: l.subject || `About ${l.website || "your website"}`, paragraphs: l.message.length ? l.message : [hello, `I looked at ${l.website || "your website"} today. ${l.seen ?? ""}`.trim(), l.effect ?? "", "I can send you a picture of it and tell you what to change. Shall I?"].filter(Boolean) };
  }
  if (step === 2) return { subject: l.follow_subject || `Re: ${l.subject ?? "Your website"}`, paragraphs: l.follow_up.length ? l.follow_up : ["Hello again,", `Last week I wrote to you about ${topic}. It is still the same today.`, "If somebody else looks after your website, I can send the details to that person. Who would that be?"] };
  if (step === 3) return { subject: l.follow_subject || `Re: ${l.subject ?? "Your website"}`, paragraphs: [hello, `This is my last message about ${topic}. If it is useful later, answer "send" at any time, and you will get the picture and the steps.`, "I wish you and your team all the best."] };
  const pay = paidAfterwards(l.price_now) ? "You pay when the repair works, not before." : "You pay one half before the start and the other half when everything works.";
  return {
    subject: `The picture and the price for ${l.website || "your website"}`,
    paragraphs: [hello, `Thank you for your answer. The picture shows ${topic}.`, `${l.work_now || "The repair"} costs ${l.price_now || "the price in our quotation"}.${/^\d/.test(l.duration ?? "") ? ` ${typicalTime(l.duration)}.` : ""} ${pay}`,
      ...(l.price_all && l.work_all ? [`If you want everything repaired at once, it costs ${l.price_all}. ${l.work_all}.`] : []), "Shall I start? I only need a yes from you, and somebody who can give me access to the website."],
  };
}
/** The sentence for a call: only in countries where a first call is normal (India). */
export function callSentence(l: Lead, tanglish: boolean): string | null {
  return (tanglish ? l.say_tanglish : l.say_en) || l.say_en;
}
export const SIGN_OFF = ["Kind regards,", `${COMPANY.founder.name}`, `${COMPANY.founder.title}, ${COMPANY.displayName}`] as const;


/** "+91 98765 43210" → "919876543210" */
export const phoneDigits = (p: string | null | undefined) => (p ?? "").replace(/\D/g, "");

export interface Tally { leads: number; written: number; replies: number; sendIt: number; quoted: number; clients: number; received: number }
export function tally(leads: Lead[]): Tally {
  const t: Tally = { leads: leads.length, written: 0, replies: 0, sendIt: 0, quoted: 0, clients: 0, received: 0 };
  for (const l of leads) {
    if (l.first_on) t.written++;
    if (l.answer && l.answer !== "Came back") t.replies++;
    if (l.answer === "Send it") t.sendIt++;
    if (l.quote_on) t.quoted++;
    if (l.paid_on) t.clients++;
    t.received += l.paid_paise ?? 0;
  }
  return t;
}
export function tallyBy(leads: Lead[], key: (l: Lead) => string | null): Array<{ name: string } & Tally> {
  const groups = new Map<string, Lead[]>();
  for (const l of leads) {
    const k = key(l) || "Other";
    groups.set(k, [...(groups.get(k) ?? []), l]);
  }
  return [...groups].map(([name, ls]) => ({ name, ...tally(ls) })).sort((a, b) => b.received - a.received || b.replies - a.replies || b.leads - a.leads);
}

/** The seven Friday numbers, week by week (weeks begin on Monday). */
export interface Week { from: string; looked: number; sent: number; cameBack: number; replies: number; sendIt: number; quotes: number; clients: number; received: number }
export function weeks(leads: Lead[], today: string, count = 12): Week[] {
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const thisMonday = addDays(today, -weekday);
  return Array.from({ length: count }, (_, i) => {
    const from = addDays(thisMonday, -7 * i);
    const to = addDays(from, 7);
    const inWeek = (d: string | null) => !!d && d >= from && d < to;
    const w: Week = { from, looked: 0, sent: 0, cameBack: 0, replies: 0, sendIt: 0, quotes: 0, clients: 0, received: 0 };
    for (const l of leads) {
      if (inWeek(l.looked_on)) w.looked++;
      for (const d of [l.first_on, l.second_on, l.third_on]) if (inWeek(d)) w.sent++;
      if (inWeek(l.answer_on)) {
        if (l.answer === "Came back") w.cameBack++;
        else if (l.answer) w.replies++;
        if (l.answer === "Send it") w.sendIt++;
      }
      if (inWeek(l.quote_on)) w.quotes++;
      if (inWeek(l.paid_on)) {
        w.clients++;
        w.received += l.paid_paise ?? 0;
      }
    }
    return w;
  });
}
