/** What the founder writes about projects in his own chat: the orders, the words for the planner, and small helpers. No network here. */
import { z } from "zod";
import { linesToRows } from "@/lib/admin/projects-pure";
import type { ProjectKind } from "@/lib/projects/answers";
import type { ProgressRow } from "@/lib/projects/view";

const NAME = z.string().trim().min(1).max(120), TEXT = z.string().trim().min(2).max(2000);
const LIST = z.array(z.string().trim().min(1).max(300)).max(30).nullish();
export const PROJECT_PLANS = [
  z.object({ action: z.literal("project_list") }),
  z.object({ action: z.literal("project_open"), name: NAME }),
  z.object({ action: z.literal("project_approve"), name: NAME, step: z.enum(["requirements", "agreement", "onboarding"]).nullish() }),
  z.object({ action: z.literal("project_ask"), name: NAME, text: TEXT }),
  z.object({ action: z.literal("project_progress"), name: NAME, percent: z.number().int().min(0).max(100).nullish(), note: z.string().trim().max(2000).nullish(), done: LIST, next: LIST, link: z.string().trim().max(400).nullish() }),
  z.object({ action: z.literal("project_ready"), name: NAME, link: z.string().trim().max(400).nullish(), note: z.string().trim().max(2000).nullish() }),
  z.object({ action: z.literal("project_handover"), name: NAME, items: z.array(z.string().trim().min(1).max(500)).min(1).max(30), note: z.string().trim().max(2000).nullish() }),
  z.object({ action: z.literal("project_finish"), name: NAME }),
  z.object({ action: z.literal("project_price"), name: NAME, amount_rupees: z.number().min(1).max(1_000_000), reason: z.string().trim().min(3).max(1000) }),
  z.object({ action: z.literal("project_new"), name: NAME, company: z.string().trim().max(160).nullish(), email: z.string().trim().email().max(254).nullish(), phone: z.string().trim().max(20).nullish(), project: z.string().trim().min(2).max(160), wish: z.string().trim().max(2000).nullish() }),
  z.object({ action: z.literal("project_message"), name: NAME, text: TEXT }),
  z.object({ action: z.literal("project_remind"), name: NAME }),
  z.object({ action: z.literal("project_delete"), name: NAME }),
] as const;
/** `sure` is set by us after the first of two questions, never by the planner: the schema drops it. */
export type ProjectPlan = z.infer<(typeof PROJECT_PLANS)[number]> & { sure?: true; pictures?: Picture[] };
export interface Picture { kind: "image" | "document" | "audio" | "video" | "sticker" | "other"; id?: string; url?: string; mime?: string; filename?: string }
export const isProjectPlan = (p: { action: string }): p is ProjectPlan => p.action.startsWith("project_");
/** Looking needs no yes. Everything else reaches a client, or takes something away. */
export const projectNeedsYes = (action: string): boolean => action.startsWith("project_") && action !== "project_list" && action !== "project_open";

export const PROJECT_PROMPT = [
  "A PROJECT is the work for a client who has his own project page with nine steps: requirements, quotation, agreement, advance payment, onboarding, development, delivery, final payment, handover. For projects use only these actions:",
  '{"action":"project_list"}  — which projects are running, whose turn it is.',
  '{"action":"project_open","name":string}  — everything about one project, or how it stands.',
  '{"action":"project_approve","name":string,"step":"requirements"|"agreement"|"onboarding"|null}  — a step that waits for him is fine.',
  '{"action":"project_ask","name":string,"text":string}  — the client should change or send something. "text" is the full polite sentence to the client in English.',
  '{"action":"project_progress","name":string,"percent":number|null,"note":string|null,"done":string[]|null,"next":string[]|null,"link":string|null}  — news about the work. "done": finished parts, "next": what comes next, each two to five words. "note": one or two friendly sentences to the client in English with the same facts.',
  '{"action":"project_ready","name":string,"link":string|null,"note":string|null}  — the work is ready, the client can check it.',
  '{"action":"project_handover","name":string,"items":string[],"note":string|null}  — what belongs to the client now, for example "Web address: in your own account".',
  '{"action":"project_finish","name":string}  — close the project.',
  '{"action":"project_price","name":string,"amount_rupees":number,"reason":string}  — a new full price for a project. "reason" in English, the client reads it.',
  '{"action":"project_new","name":string,"company":string|null,"email":string|null,"phone":string|null,"project":string,"wish":string|null}  — open a project for a new client. "project" is what it is: website, online shop, web app, mobile app, software.',
  '{"action":"project_message","name":string,"text":string}  — write to the client of a project. "text" is the full polite message in the language he asks for, else in English.',
  '{"action":"project_remind","name":string}  — remind the client of the open step, or send the agreement again.',
  '{"action":"project_delete","name":string}  — delete the project. Never use it for "finish" or "cancel the order".',
  'Tanglish examples: "Ravi website 60 percent mudinjiduchu, header shop ready, next payment" → project_progress. "Ravi project enna aachu" → project_open. "Ravi requirements seri, ok" → project_approve. "Ravi kitta logo maatha sollu" → project_ask. "Ravi project mudichidu" → project_finish. "yaar project pending" → project_list.',
  '"name" is only the name of the person or business. Never write a percent, a price, a link or an email address that he did not say.',
].join("\n");

export const PROJECT_HELP = [
  "- Projects. Open project Ravi",
  "- Requirements of Ravi are fine. Ravi's agreement is OK. Ask Ravi to change the logo",
  "- Ravi 60 percent: header and shop are done, payment comes next (send a picture or a link before it, and it goes along)",
  "- Ravi is ready for the check, www.example.com. Handover for Ravi: domain, hosting, code. Finish the project of Ravi",
  "- New price for Ravi 32,000: two more pages (before the signature)",
  "- New project for Ravi Stores: online shop, ravi@example.com",
  "- Write to Ravi: your words. Remind Ravi of the project. Delete the project of Ravi",
];

const clean = (s: string) => s.replace(/['’]s$/i, "").replace(/^(?:the )?(?:project (?:of |for )?)/i, "").trim();
const listOf = (s: string) => s.split(/\n|,|;| and /).map((x) => x.replace(/[.\s]+$/, "").trim()).filter(Boolean);
/** The forms from HELP are read without the model: faster, and never misunderstood. Null: the planner reads the sentence. */
export function projectOrder(raw: string): ProjectPlan | null {
  const t = raw.trim().replace(/\s+/g, " ");
  let m: RegExpExecArray | null;
  if (/^(?:show |list )?(?:me )?(?:all |my |open |the |running )?projects[\s.?!]*$/i.test(t)) return { action: "project_list" };
  if ((m = /^(?:open|show)(?: me)?(?: the)? project (?:of |for )?(.{2,80}?)[\s.?!]*$/i.exec(t)) || (m = /^(.{2,60}?)(?:oda|['’]s)? project (?:enna aachu|epdi irukku|status)[\s.?!]*$/i.exec(t))) return { action: "project_open", name: clean(m[1]) };
  if ((m = /^(?:the )?(requirements|agreement|onboarding) (?:of|from|for) (.{2,80}?) (?:is|are) (?:fine|ok|okay|good|right|approved)[\s.!]*$/i.exec(t))) return { action: "project_approve", name: clean(m[2]), step: m[1].toLowerCase() as "requirements" };
  if ((m = /^(.{2,60}?)(?:oda|['’]s)? (requirements|agreement|onboarding) (?:(?:is|are) )?(?:fine|ok|okay|good|seri|sari)[\s.!]*$/i.exec(t))) return { action: "project_approve", name: clean(m[1]), step: m[2].toLowerCase() as "requirements" };
  if ((m = /^ask (.{2,60}?) to change (.{2,1500})$/i.exec(t))) return { action: "project_ask", name: clean(m[1]), text: `Please change ${m[2].replace(/[.\s]+$/, "")}.` };
  if ((m = /^(.{2,60}?) (?:is )?(?:at )?(\d{1,3}) ?(?:%|percent)(?: (?:is )?(?:done|ready|mudinjiduchu|mudinjachu|aachu))?(?:\s*[:,-]\s*([\s\S]{2,1800}))?[\s.!]*$/i.exec(t)) && Number(m[2]) <= 100) {
    const words = m[3] ? readLink(m[3]) : null, note = words?.rest ?? null, next = /(?:^|[,.;] *)([^,.;]+?) (?:comes?|is|are) next/i.exec(note ?? ""), done = /^(.+?) (?:is|are) (?:done|ready|finished)/i.exec(note ?? "");
    return { action: "project_progress", name: clean(m[1]), percent: Number(m[2]), note: note ? note.replace(/^./, (c) => c.toUpperCase()).replace(/[^.!?]$/, "$&.") : null, done: done ? listOf(done[1]).map(big) : null, next: next ? listOf(next[1]).map(big) : null, link: words?.link ?? null };
  }
  if ((m = /^(.{2,60}?) is ready (?:for the check|to check|for the client)([\s\S]{0,1800})$/i.exec(t))) { const w = readLink(m[2]), note = w.rest.replace(/^[\s,.:-]*(?:the )?(?:link(?: is)?)?[\s,.:-]*/i, "").trim(); return { action: "project_ready", name: clean(m[1]), link: w.link, note: note || null }; }
  if ((m = /^handover (?:for|of) ([^:]{2,60}?)\s*:\s*([\s\S]{2,3000})$/i.exec(raw.trim()))) return { action: "project_handover", name: clean(m[1]), items: listOf(m[2]).map(big).slice(0, 30), note: null };
  if ((m = /^(?:finish|close|complete) (?:the )?project (?:of |for )?(.{2,80}?)[\s.!]*$/i.exec(t))) return { action: "project_finish", name: clean(m[1]) };
  if ((m = /^new price (?:for|of) (.{2,60}?)[\s,:]+(?:₹|rs\.?|inr)?\s*([\d,]{2,10})(?: ?(?:rupees|rs))?\s*[:,-]\s*(.{3,900})$/i.exec(t))) { const rupees = Number(m[2].replace(/,/g, "")); return rupees >= 1 && rupees <= 1_000_000 ? { action: "project_price", name: clean(m[1]), amount_rupees: rupees, reason: big(m[3]) } : null; }
  if ((m = /^(?:open a |create a )?new project (?:for|with) ([^:]{2,120}?)\s*:\s*(.{2,1500})$/i.exec(t))) {
    const email = /[^\s,;<>]+@[^\s,;<>]+\.[a-z]{2,}/i.exec(m[2])?.[0] ?? null, rest = email ? m[2].replace(email, "") : m[2], phone = /(?:\+?\d[\d ]{8,14}\d)/.exec(rest)?.[0].trim() ?? null;
    const what = (phone ? rest.replace(phone, "") : rest).split(",").map((x) => x.trim()).filter(Boolean);
    return what[0] ? { action: "project_new", name: m[1].trim(), company: null, email: email?.toLowerCase() ?? null, phone, project: what[0].slice(0, 160), wish: what.slice(1).join(", ") || null } : null;
  }
  if ((m = /^write to ([^:]{2,60}?)\s*:\s*([\s\S]{2,2000})$/i.exec(raw.trim()))) return { action: "project_message", name: clean(m[1]), text: m[2].trim() };
  if ((m = /^remind (.{2,60}?) (?:of|about) (?:the |his |her )?project[\s.!]*$/i.exec(t)) || (m = /^send (?:the )?agreement to (.{2,60}?)[\s.!]*$/i.exec(t))) return { action: "project_remind", name: clean(m[1]) };
  if ((m = /^delete (?:the )?project (?:of |for )?(.{2,80}?)[\s.!]*$/i.exec(t)) || (m = /^(.{2,60}?)(?:oda|['’]s)? project(?:-a)? delete (?:pannu|pannidu|pannunga)[\s.!]*$/i.exec(t))) return { action: "project_delete", name: clean(m[1]) };
  return null;
}
const big = (s: string) => s.trim().replace(/^./, (c) => c.toUpperCase());

const URL_IN = /(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:\/[^\s,]*)?/gi;
/** The first web address in a text, with https in front, and the text without it. An email address is no link. */
export function readLink(text: string): { link: string | null; rest: string } {
  for (const m of text.matchAll(URL_IN)) {
    const before = text[m.index - 1], after = text[m.index + m[0].length];
    if (before === "@" || after === "@") continue;
    if (!/^https?:|^www\./i.test(m[0]) && !/\/|\.(?:com|in|org|net|app|dev|io|co|site|online|shop|store|vercel|pages)$/i.test(m[0])) continue;
    const link = `https://${m[0].replace(/^https?:\/\//i, "").replace(/[.,;:!?)]+$/, "")}`;
    return { link, rest: (text.slice(0, m.index) + text.slice(m.index + m[0].length)).replace(/[\s,:-]+$/, "").trim() };
  }
  return { link: null, rest: text.trim() };
}
/** A link counts only when he has written it, never one from the planner: in this message, or alone in the message before. */
export function linkFrom(text: string, before: string | null): string | null {
  const own = readLink(text).link;
  if (own) return own;
  const last = before ? readLink(before) : null;
  return last?.link && last.rest.length <= 40 ? last.link : null;
}
export const isPicture = (m: Picture | undefined | null): m is Picture => Boolean(m && (m.kind === "image" || (m.kind === "document" && /^image\/(?:jpeg|png|webp)$/.test(m.mime ?? ""))));

/** What is done stays done, what he names now moves, and everything else stays as it is. */
export function mergeRows(old: ReadonlyArray<ProgressRow>, done: ReadonlyArray<string>, next: ReadonlyArray<string>): ProgressRow[] {
  const same = (a: string, b: string) => { const x = a.toLowerCase().trim(), y = b.toLowerCase().trim(); return x === y || (y.length >= 4 && x.includes(y)); };
  const rows = old.map((r): ProgressRow => (done.some((d) => same(r.title, d)) ? { ...r, status: "done" } : next.some((n) => same(r.title, n)) && r.status !== "done" ? { ...r, status: "now" } : { ...r }));
  const add = (titles: ReadonlyArray<string>, status: ProgressRow["status"]) => { for (const title of titles) if (!rows.some((r) => same(r.title, title))) rows.push({ title: title.slice(0, 200), details: "", status }); };
  add(done, "done"); add(next, "now");
  return rows.slice(0, 60);
}
export const handoverRows = (items: ReadonlyArray<string>) => linesToRows(items.join("\n"));

/** "online shop" → shop. Not clear: a website, and he sees the word before he says yes. */
export function kindOf(words: string): ProjectKind {
  const t = words.toLowerCase();
  if (/\b(shop|store|e-?commerce|online sales)\b/.test(t)) return "shop";
  if (/\b(android|ios|iphone|mobile|play store|game)\b/.test(t)) return "mobile";
  if (/\b(web ?app|web application|portal|saas|platform)\b/.test(t)) return "webapp";
  if (/\b(website|web ?site|landing page|homepage)\b/.test(t)) return "website";
  if (/\bapp\b/.test(t)) return "mobile";
  if (/\b(software|crm|erp|billing|api|system|automation|ai)\b/.test(t)) return "software";
  return "website";
}
