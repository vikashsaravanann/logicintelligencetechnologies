/** The columns of Admin › Leads Sheet: what stands in a cell, and what may be typed into it. */
import { ANSWERS, PRIORITIES, WAYS, nextStep, showDay, type Lead } from "./logic";

export type ColumnKind = "auto" | "text" | "long" | "date" | "money" | "choice" | "yesno";
export type Value = string | number | boolean | null;
export interface Column {
  key: string; title: string; width: number; kind: ColumnKind;
  /** The database column. Columns without one are calculated. */
  field?: keyof Lead & string;
  options?: readonly string[];
  /** Yellow head: the columns for the daily work. */
  daily?: boolean;
  hint?: string;
}
export const COLUMNS: readonly Column[] = [
  { key: "no", title: "No.", width: 58, kind: "auto" },
  { key: "name", title: "Business", width: 230, kind: "text", field: "name" },
  { key: "step", title: "Next step", width: 196, kind: "auto", hint: "Calculated from the dates and answers" },
  { key: "due", title: "Due", width: 108, kind: "auto", hint: "Calculated from the dates and answers" },
  { key: "email", title: "Email", width: 238, kind: "text", field: "email" },
  { key: "phone", title: "Phone", width: 150, kind: "text", field: "phone" },
  { key: "whatsapp", title: "WhatsApp", width: 150, kind: "text", field: "whatsapp" },
  { key: "looked_on", title: "Looked again on", width: 128, kind: "date", field: "looked_on", daily: true },
  { key: "still_there", title: "Still there?", width: 98, kind: "yesno", field: "still_there", options: ["Yes", "No"], daily: true },
  { key: "first_on", title: "First message", width: 122, kind: "date", field: "first_on", daily: true },
  { key: "way", title: "Way", width: 104, kind: "choice", field: "way", options: WAYS, daily: true },
  { key: "second_on", title: "Second message", width: 128, kind: "date", field: "second_on", daily: true },
  { key: "third_on", title: "Last message", width: 122, kind: "date", field: "third_on", daily: true },
  { key: "answer", title: "Answer", width: 122, kind: "choice", field: "answer", options: ANSWERS, daily: true },
  { key: "answer_on", title: "Answer on", width: 118, kind: "date", field: "answer_on", daily: true },
  { key: "quote_on", title: "Quotation on", width: 118, kind: "date", field: "quote_on", daily: true },
  { key: "quote_paise", title: "Quotation ₹", width: 116, kind: "money", field: "quote_paise", daily: true },
  { key: "paid_on", title: "Paid on", width: 118, kind: "date", field: "paid_on", daily: true },
  { key: "paid_paise", title: "Paid ₹", width: 110, kind: "money", field: "paid_paise", daily: true },
  { key: "again_on", title: "Talk again on", width: 122, kind: "date", field: "again_on", daily: true },
  { key: "notes", title: "Notes", width: 260, kind: "long", field: "notes", daily: true },
  { key: "fault", title: "Fault", width: 270, kind: "text", field: "fault" },
  { key: "seen", title: "What I saw", width: 340, kind: "long", field: "seen" },
  { key: "price_now", title: "Price", width: 96, kind: "text", field: "price_now" },
  { key: "duration", title: "Time", width: 92, kind: "text", field: "duration" },
  { key: "price_all", title: "All repairs", width: 104, kind: "text", field: "price_all" },
  { key: "contact", title: "Ask for", width: 220, kind: "text", field: "contact" },
  { key: "language", title: "Language", width: 150, kind: "text", field: "language" },
  { key: "best_time", title: "Best time to call", width: 160, kind: "text", field: "best_time" },
  { key: "priority", title: "Priority", width: 112, kind: "choice", field: "priority", options: PRIORITIES },
  { key: "trade", title: "Trade", width: 150, kind: "text", field: "trade" },
  { key: "town", title: "Town", width: 168, kind: "text", field: "town" },
  { key: "region", title: "Region", width: 190, kind: "text", field: "region" },
  { key: "website", title: "Website", width: 210, kind: "text", field: "website" },
  { key: "story", title: "About them", width: 320, kind: "long", field: "story" },
  { key: "checked_on", title: "First check", width: 112, kind: "date", field: "checked_on" },
  { key: "recheck_on", title: "Automatic check", width: 118, kind: "auto", field: "recheck_on" },
  { key: "recheck", title: "Result", width: 112, kind: "auto", field: "recheck" },
];

/** A, B, … Z, AA, AB */
export function letter(i: number): string {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
/** What the cell shows. */
export function show(l: Lead, c: Column, today: string): string {
  if (c.key === "no") return String(l.no);
  if (c.key === "step") return nextStep(l, today).text;
  if (c.key === "due") return showDay(nextStep(l, today).due);
  const v = c.field ? (l[c.field] as Value) : null;
  if (v === null || v === undefined || v === "") return "";
  if (c.kind === "date" || c.key === "recheck_on") return showDay(String(v));
  if (c.kind === "money") return `₹${rupees.format(Number(v) / 100)}`;
  if (c.kind === "yesno") return v ? "Yes" : "No";
  return String(v);
}
/** For sorting: dates and numbers in their natural order, empty cells always last. */
export function sortValue(l: Lead, c: Column, today: string): string | number | null {
  if (c.key === "no") return l.no;
  if (c.key === "due") return nextStep(l, today).due;
  if (c.kind === "money") return c.field ? (l[c.field] as number | null) : null;
  if (c.kind === "date" || c.key === "recheck_on") return c.field ? (l[c.field] as string | null) : null;
  return show(l, c, today).toLowerCase() || null;
}
/** The text with which editing begins. */
export function editText(l: Lead, c: Column): string {
  const v = c.field ? (l[c.field] as Value) : null;
  if (v === null || v === undefined) return "";
  if (c.kind === "money") return String(Number(v) / 100);
  if (c.kind === "yesno") return v ? "Yes" : "No";
  return String(v);
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** Understands "today", "28 Dec 2026", "28 Dec", "28/12/2026", "28.12.", "2026-12-28". */
export function parseDay(text: string, today: string): string | null {
  const t = text.trim().toLowerCase();
  if (t === "today") return today;
  const year = Number(today.slice(0, 4));
  let y: number, m: number, d: number;
  let q = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:t.*)?$/.exec(t);
  if (q) [y, m, d] = [Number(q[1]), Number(q[2]), Number(q[3])];
  else if ((q = /^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?\.?$/.exec(t))) [d, m, y] = [Number(q[1]), Number(q[2]), q[3] ? Number(q[3]) : year];
  else if ((q = /^(\d{1,2})\.?\s*([a-z]{3})[a-z]*\.?,?\s*(\d{2,4})?$/.exec(t))) [d, m, y] = [Number(q[1]), MONTHS.indexOf(q[2]) + 1, q[3] ? Number(q[3]) : year];
  else return null;
  if (y < 100) y += 2000;
  const out = new Date(Date.UTC(y, m - 1, d));
  if (!m || out.getUTCMonth() !== m - 1 || out.getUTCDate() !== d || y < 2020 || y > 2100) return null;
  return out.toISOString().slice(0, 10);
}

export type Parsed = { ok: true; value: Value } | { ok: false; why: string };
/** Turns typed or pasted text into the value for the database, or says what is wrong with it. */
export function parse(c: Column, text: string, today: string): Parsed {
  const t = text.trim();
  if (!c.field || c.kind === "auto") return { ok: false, why: `"${c.title}" is calculated and cannot be changed.` };
  if (!t) return c.field === "name" || c.field === "region" || c.field === "priority" ? { ok: false, why: `"${c.title}" cannot be empty.` } : { ok: true, value: null };
  if (c.kind === "date") {
    const day = parseDay(t, today);
    return day ? { ok: true, value: day } : { ok: false, why: `"${t}" is not a date. Write for example 28 Dec 2026.` };
  }
  if (c.kind === "money") {
    const n = Number(t.replace(/[₹,\s]/g, ""));
    return Number.isFinite(n) && n >= 0 && n < 1e9 ? { ok: true, value: Math.round(n * 100) } : { ok: false, why: `"${t}" is not an amount. Write for example 1999.` };
  }
  if (c.options) {
    const hit = c.options.find((o) => o.toLowerCase() === t.toLowerCase());
    if (!hit) return { ok: false, why: `Choose one of these: ${c.options.join(", ")}.` };
    return { ok: true, value: c.kind === "yesno" ? hit === "Yes" : hit };
  }
  if (c.field === "email") {
    const mail = t.toLowerCase().replace(/^mailto:/, "");
    return /^[^@\s,;]+@[^@\s,;]+\.[a-z]{2,}$/.test(mail) ? { ok: true, value: mail } : { ok: false, why: `"${t}" is not an email address.` };
  }
  return t.length > 4000 ? { ok: false, why: "This text is too long (at most 4,000 letters)." } : { ok: true, value: c.kind === "long" ? t : t.replace(/\s*\n\s*/g, " ") };
}

/** Some answers fill in their own date, so that nothing has to be typed twice. */
export function alongWith(l: Lead, field: string, value: Value, today: string): Partial<Record<keyof Lead, Value>> {
  if (field === "answer" && value && !l.answer_on) return { answer_on: today };
  if (field === "answer" && !value) return { answer_on: null };
  if (field === "still_there" && value !== null && !l.looked_on) return { looked_on: today };
  if (field === "quote_paise" && value && !l.quote_on) return { quote_on: today };
  if (field === "paid_paise" && value && !l.paid_on) return { paid_on: today };
  return {};
}

export function csv(leads: Lead[], columns: readonly Column[], today: string): string {
  // A cell that begins with = + - @ would be run as a formula by Excel.
  const cell = (s: string) => `"${(/^[=+\-@\t]/.test(s) && !/^\+[\d ()-]+$/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  return `\uFEFF${[columns.map((c) => cell(c.title)), ...leads.map((l) => columns.map((c) => cell(show(l, c, today))))].map((r) => r.join(",")).join("\r\n")}`;
}
