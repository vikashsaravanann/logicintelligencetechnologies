/** Small talks with fixed steps inside a chat: arranging a meeting, and the list of services. No network here. */
import { MEETING_TIMES } from "@/config/booking";
import { formatPaise, getPackagePlan, getServicePlan } from "@/config/catalog";
import type { ReplyLanguage } from "./language";
import { REPAIR_FIRST_HOUR_PAISE, REPAIR_PATH } from "@/config/website-repair";

export interface MeetingState { flow: "meeting"; name?: string; email?: string; topic?: string; slots?: string[]; change?: string; /** They asked for the founder himself. */ founder?: boolean; at: string }
export interface Choice { id: string; title: string; description?: string }

const MEET = "(?:meeting|meet|consultation|appointment|call)";
export function wantsMeeting(text: string): boolean {
  const t = text.toLowerCase().trim();
  if (t.length > 300 || /\b(meeting|call) (was|is|went)\b/.test(t)) return false;
  return new RegExp(`^(?:book )?(?:a )?(?:meeting|consultation|appointment)[\\s.!?]*$|\\b(?:book|fix|arrange|schedule|set up|need|want|like)\\b.{0,30}\\b${MEET}\\b|\\b${MEET}\\b.{0,20}\\b(?:venum|book|fix|schedule|pannanum|podalaam|podanum|pannalama)\\b|\\b(?:talk|speak|pesanum|pesa)\\b.{0,20}\\b(?:vikash|founder)\\b`).test(t);
}
export const wantsFounder = (text: string) => /\b(vikash|vikas|founder|ceo|owner)\b/i.test(text);
export function wantsChange(text: string): "change" | "cancel" | null {
  const t = text.toLowerCase();
  if (/\b(change|reschedule|move|postpone|maathu|maatha|maathanum|maathunga)\b.{0,30}\b(meeting|appointment|consultation|time|slot)\b|\b(meeting|appointment|consultation)\b.{0,20}\b(change|reschedule|maathu|maatha|maathanum)\b/.test(t)) return "change";
  return /\bcancel\b.{0,30}\b(meeting|appointment|consultation)\b|\b(meeting|appointment|consultation)\b.{0,20}\bcancel\b/.test(t) ? "cancel" : null;
}
const EMAIL = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/i;
/** Reads name, email and topic from one or more messages. What is known already stays. */
export function takeDetails(text: string, state: MeetingState, profileName: string | null, asked: boolean): MeetingState {
  const email = EMAIL.exec(text)?.[0].toLowerCase();
  let rest = text.replace(new RegExp(EMAIL.source, "gi"), " ").replace(/(?:\+?\d[\d\s-]{8,}\d)/g, " ");
  const named = /(?:my name is|name is|i am|i'm|this is|name\s*[:=-]|en peru|en peyar)\s*([\p{L}][\p{L} .'-]{1,40}?)(?=[,\n.;]|\s+(?:and|my|email|mail|topic|about)\b|$)/iu.exec(rest);
  if (named) rest = rest.replace(named[0], " ");
  const about = /\b(?:about|regarding|topic\s*(?:is|[:=-])|pathi|patri)\s*[:=-]?\s*(.{3,300})/i.exec(rest.replace(/\s+/g, " "));
  let topic = about?.[1] ?? (asked ? rest.replace(/\b(?:e-?mail|mail|topic|name)\b\s*(?:id|is)?\s*[:=-]?/gi, " ") : "");
  topic = topic.replace(/^[\s,.;:-]+|[\s,;:-]+$/g, "").replace(/\s*\n\s*/g, ", ").replace(/\s+/g, " ").replace(/^(?:,\s*)+|(?:,\s*)+$/g, "");
  let name = named?.[1].trim();
  // "Ravi Kumar, ravi@x.in, new website": the first short part is the name.
  if (!name && asked && email && topic.includes(",")) {
    const [first, ...others] = topic.split(",").map((x) => x.trim()).filter(Boolean);
    if (/^[\p{L}][\p{L} .'-]{1,40}$/u.test(first) && first.split(" ").length <= 3 && others.join("").length > 2) { name = first; topic = others.join(", "); }
  }
  return { ...state, name: name || state.name || profileName || undefined, email: email ?? state.email, topic: topic.length >= 3 ? topic.slice(0, 300) : state.topic };
}
export const missing = (s: MeetingState) => (["name", "email", "topic"] as const).filter((k) => !s[k]);

const DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });
/** "Mon 28 Dec, 10:00 am": short enough for the list in WhatsApp (24 letters). */
export function slotTitle(iso: string): string {
  const d = new Date(iso), part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...o, timeZone: "Asia/Kolkata" }).format(d);
  return `${part({ weekday: "short" })} ${part({ day: "numeric" })} ${part({ month: "short" }).slice(0, 3)}, ${part({ hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase()}`;
}
/** The next times from Monday to Friday that nobody has taken: at most three a day, nine in all. */
export function freeSlots(busy: ReadonlyArray<{ start: number; end: number }>, now: Date, minutes = 30, count = 9): string[] {
  const out: string[] = [];
  for (let i = 0; i < 21 && out.length < count; i++) {
    const day = DAY.format(new Date(now.getTime() + i * 86_400_000)), weekday = new Date(`${day}T12:00:00+05:30`).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    let today = 0;
    for (const time of MEETING_TIMES) {
      const m = /^(\d\d):(\d\d) (AM|PM)$/.exec(time)!, hour = (Number(m[1]) % 12) + (m[3] === "PM" ? 12 : 0);
      const start = Date.parse(`${day}T${String(hour).padStart(2, "0")}:${m[2]}:00+05:30`), end = start + minutes * 60_000;
      if (start < now.getTime() + 2 * 3_600_000 || busy.some((b) => start < b.end && end > b.start)) continue;
      out.push(new Date(start).toISOString());
      if (++today === 3 || out.length === count) break;
    }
  }
  return out;
}
export function pickSlot(text: string, choice: string | undefined, slots: readonly string[]): string | null {
  const n = /^slot:(\d+)$/.exec(choice ?? "")?.[1] ?? (/^\s*(\d{1,2})\s*[.)]?\s*$/.exec(text) ? String(Number(/\d{1,2}/.exec(text)![0]) - 1) : null);
  if (n !== null) return slots[Number(n)] ?? null;
  const t = text.toLowerCase().trim();
  return slots.find((s) => slotTitle(s).toLowerCase() === t) ?? null;
}

const MENU: ReadonlyArray<[slug: string, title: string]> = [
  ["web-designing", "Website design"], ["business-website", "Business website"], ["ecommerce-website", "Online shop"], ["mobile-app-development", "Mobile app"],
  ["ai-agents-automation", "AI agent"], ["seo-optimization", "Google ranking (SEO)"], ["logo-branding", "Logo and brand"], ["digital-launch-pack", "Complete launch pack"],
];
const planOf = (slug: string) => getServicePlan(slug) ?? getPackagePlan(slug);
export const wantsMenu = (text: string) => /^(menu|services?|services? list|prices?|price list|pricing|rates?|packages?|catalog(?:ue)?|enna services?)[\s?.!]*$/i.test(text.trim());
/** The services with their starting prices: at most ten lines, as WhatsApp allows. */
export function menuChoices(): Choice[] {
  return [
    { id: "svc:website-repair", title: "Website repair", description: `From ${formatPaise(REPAIR_FIRST_HOUR_PAISE)}, small jobs are paid when they work` },
    ...MENU.flatMap(([slug, title]) => { const p = planOf(slug); return p ? [{ id: `svc:${slug}`, title, description: `From ${formatPaise(p.startingPricePaise)}` }] : []; }),
    { id: "meeting", title: "Book a meeting", description: "30 minutes on Google Meet, ₹49" },
  ].slice(0, 10);
}
export function serviceAnswer(choice: string): { text: string; path: string } | null {
  const slug = /^svc:([a-z0-9-]+)$/.exec(choice)?.[1];
  if (!slug) return null;
  if (slug === "website-repair") return { path: `${REPAIR_PATH}#check`, text: `**Website repair**\nFrom ${formatPaise(REPAIR_FIRST_HOUR_PAISE)}. The first hour costs ${formatPaise(REPAIR_FIRST_HOUR_PAISE)}, every further hour ₹500. Below ₹5,000 you pay when the repair works. If we cannot repair it, you pay nothing.\n\nPlease send me the address of your website, what is wrong and since when, and a picture if you have one. Or use the short form on our page. We never ask for a password.` };
  const p = planOf(slug);
  if (!p) return null;
  return { path: getServicePlan(slug) ? `/services/${slug}` : "/pricing", text: `**${p.name}**\nFrom ${formatPaise(p.startingPricePaise)}, care from ${formatPaise(p.maintenance.essential)} a month.\n\n${p.baselineScope.map((x) => `- ${x}`).join("\n")}\n\nShall I prepare a quotation for you? Tell me in one line what your business does.` };
}

/** What stands in our database when somebody types a password or a key into a chat. The message itself is never stored. */
export const SECRET_NOTE = "🔒 A password or a key was sent here. It was not saved.";
export const secretReply = (language: ReplyLanguage): string =>
  language === "english"
    ? "Please do not send passwords or keys here. **We have not saved this message.** Please delete it and change the password.\n\nWe never need it: you invite us instead. The short steps stand on your order page."
    : "Password-a inga anuppa vendam. **Indha message-a naanga save pannala.** Neenga adha delete panni, password-a maathunga.\n\nEngaluku password thevai illa: neenga engala invite panna pothum. Chinna steps unga order page-la irukku.";
