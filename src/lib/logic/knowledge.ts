import "server-only";
import { buildLlmsDoc, type LlmsDoc } from "@/lib/seo/llms";
import { COMPANY } from "@/config/company";
import { FOUNDER } from "@/config/founder";
import {
  AGENT_PLANS,
  CHATBOT_CHANNELS,
  CONSULTATION_FEE_PAISE,
  HEALTHCARE_PLANS,
  PACKAGE_PLANS,
  PROJECT_ENQUIRY_FEE_PAISE,
  SERVICE_COUNT,
  SERVICE_STARTER_PLANS,
  VOICE_PLANS,
  formatPaise,
  type RecurringPlan,
} from "@/config/catalog";
import { productsData, productHref } from "@/data/productsData";
import { portfolioProjects } from "@/data/portfolioData";
import { industriesData } from "@/data/industriesData";
import { blogPosts } from "@/data/blogData";
import { OPEN_ROLES, JOB_CATEGORIES, ROLE_LOCATION_NOTE, ROLE_WORK_MODE } from "@/data/jobsRolesData";
import { LOGIC_PLANS } from "@/config/logic-plans";

/**
 * Website knowledge for Logic Super Intelligence, sized for the model's input
 * limit. LIT's Groq account accepts about 7,000 input tokens per minute per
 * model, so every request is kept near 3,500 tokens (about 12,500 characters):
 *
 *  - an A–Z digest of the whole website (every service with its starting price,
 *    every product, partner, open role, policy and contact) — always included;
 *  - the full detail page for the one topic the question is about;
 *  - a few retrieved passages (added by the chat route).
 */

const SITE = "https://www.logicintelligencetechnologies.in";

/** Shorten a Markdown knowledge file: keep headings and list items, trim long text, drop the site prefix from links. */
function compact(md: string, maxChars: number, itemChars: number): string {
  const out: string[] = [];
  for (const raw of md.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#")) {
      out.push(line.replace(/^#+\s*/, "## "));
      continue;
    }
    // "- [Title](https://site/path): description" → "- Title (/path): description"
    let l = line.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, (_, t: string, u: string) => `${t} (${u.replace(SITE, "") || "/"})`);
    l = l.replace(new RegExp(SITE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"), "");
    const limit = l.startsWith("-") || l.startsWith("*") || /^\d+\./.test(l) ? itemChars : 180;
    if (l.length > limit) l = `${l.slice(0, limit).trimEnd()}…`;
    out.push(l);
  }
  const text = out.join("\n");
  return text.length > maxChars ? `${text.slice(0, maxChars).trimEnd()}\n…` : text;
}

let digestCache: string | null = null;

const first = (text: string, max = 150) => {
  const t = text.replace(/\s+/g, " ").trim();
  const dot = t.indexOf(". ");
  const one = dot > 40 && dot < max ? t.slice(0, dot + 1) : t;
  return one.length > max ? `${one.slice(0, max).trimEnd()}…` : one;
};

/**
 * A–Z digest of the public website, built from the same data files the pages
 * render: every service with its starting price, packages and plans, products,
 * partners, industries, case studies, blog articles, every open role, policies
 * and contact details. About 7,000 characters; built once per server instance.
 */
export function companyDigest(): string {
  if (digestCache) return digestCache;
  const p = (paise: number) => formatPaise(paise);
  const recurring = (plans: RecurringPlan[]) => plans.map((x) => `${x.name} ${x.isFrom ? "from " : ""}${p(x.setupPaise)} setup + ${p(x.monthlyPaise)}/month`).join("; ");
  const lines = [
    `WEBSITE A–Z DIGEST (paths are on ${SITE}):`,
    "## Company",
    `Logic Intelligence Technologies (LIT), ${COMPANY.location.city}, ${COMPANY.location.state}, ${COMPANY.location.country}. MSME Udyam ${COMPANY.registration.msmeUdyamNumber}. Founder & CEO ${FOUNDER.name} (/about/founder; also CTO of the Coimbatore Startup Community). Email ${COMPANY.email}, phone/WhatsApp ${COMPANY.phone}. Payments online through Cashfree, in INR; GST is not charged until LIT registers for GST. No free demos, trials or free tiers. Contact: /contact. Paid consultation ${p(CONSULTATION_FEE_PAISE)} (/book-consultation). Paid project enquiry ${p(PROJECT_ENQUIRY_FEE_PAISE)}, credited to the first invoice. Agreements carry a SHA-256 fingerprint, verifiable at /verify.`,
    `## Services (${SERVICE_COUNT}) — starting prices; final price comes from a quotation (/pricing)`,
    ...SERVICE_STARTER_PLANS.map((x) => `- ${x.name}: from ${p(x.startingPricePaise)}${x.unit === "month" ? "/month" : ""} (/services/${x.slug}); maintenance ${p(x.maintenance.essential)}–${p(x.maintenance.priority)}/month`),
    "## Packages",
    ...PACKAGE_PLANS.map((x) => `- ${x.name}: from ${p(x.startingPricePaise)}`),
    `## AI chatbots per channel: ${recurring(CHATBOT_CHANNELS)}`,
    `## AI agents: ${recurring(AGENT_PLANS)}`,
    `## AI voice agents: ${recurring(VOICE_PLANS)}`,
    `## Health Care plans: ${recurring(HEALTHCARE_PLANS)}`,
    "## Products and platforms (built and owned by LIT)",
    ...productsData.map((x) => `- ${x.name} (${x.category}; ${x.status}; ${productHref(x.slug)}): ${first(x.description)}`),
    "## Partners",
    "- Coimbatore Startup Community (CSC Circle) — LIT is its official technology partner and built its member portal, event ticketing, Cashfree payments, QR check-in and WhatsApp/email notifications (/partners/csc-circle). All partners: /partners.",
    `## Industries served (/industries): ${industriesData.map((x) => x.title).join(", ")}`,
    `## Case studies (/work): ${portfolioProjects.map((x) => x.title).join(", ")}`,
    `## Blog articles (/blog): ${blogPosts.map((x) => x.title).join("; ")}`,
    `## Careers — ${OPEN_ROLES.length} open roles, all ${ROLE_WORK_MODE.toLowerCase()}; ${ROLE_LOCATION_NOTE}. Apply at /jobs/apply/<role-id>; list at /jobs`,
    ...JOB_CATEGORIES.map((c) => `- ${c.label}: ${OPEN_ROLES.filter((r) => r.tier === c.key).map((r) => `${r.title} (${r.id})`).join(", ")}`),
    "## Policies",
    "/privacy, /terms, /refund-policy, /delivery-policy, /cookie-policy, /acceptable-use, /dpa, /security, /ai-transparency, /data-retention, /accessibility",
    "## Logic Super Intelligence plans (/logic/plans)",
    "Limits work like Claude's: a usage session starts with the first message and resets after the hours shown; a weekly limit resets every Monday 12:00 am IST. Paid plans cost INR for 30 days via Cashfree, no auto-debit, activate instantly, receipt and invoice by email.",
    ...LOGIC_PLANS.map((x) => `- ${x.name}: ${x.priceLabel}${x.period ? ` ${x.period}` : ""} — ${x.usageLine}. ${x.features.slice(0, 3).join("; ")}`),
  ];
  digestCache = lines.join("\n");
  return digestCache;
}

/** Topic → the knowledge file with full detail. First match wins. */
const TOPICS: Array<[RegExp, LlmsDoc]> = [
  [/career|job|role|hiring|hire|intern|vacanc|apply|salary|position|opening|work with you|join/i, "careers"],
  [/pric|cost|fee|rate|budget|quote|quotation|usd|inr|₹|\$|rupee|dollar|maintenance|package|cheap|expens|how much|plan\b|plans\b/i, "pricing"],
  [/product|logic voice|groundline|health ?care|campus drivers|hospital|clinic|platform/i, "products"],
  [/partner|csc|coimbatore startup|community/i, "partners"],
  [/founder|vikash|ceo|who (runs|started|founded)|owner/i, "founder"],
  [/service|website|app|chatbot|agent|seo|design|develop|build|ecommerce|e-commerce|crm|erp|automation|voice agent|cloud|security|marketing|game|logo|whatsapp|instagram/i, "services"],
  [/company|about|lit\b|address|contact|email|phone|location|registered|gst|policy|refund|privacy|terms|udyam|msme/i, "company"],
];

/** Full detail for the question's main topic, trimmed to `maxChars`. Empty when no topic matches. */
export function topicDetail(question: string, maxChars = 2600): string {
  const hit = TOPICS.find(([re]) => re.test(question));
  if (!hit) return "";
  return `DETAIL — ${hit[1].toUpperCase()}:\n${compact(buildLlmsDoc(hit[1]), maxChars, 260)}`;
}

/** Trim text to a character budget at a line break where possible. */
export function clip(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const cut = text.lastIndexOf("\n", maxChars);
  return `${text.slice(0, cut > maxChars * 0.6 ? cut : maxChars).trimEnd()}\n…`;
}

/** Keep the most recent turns that fit in `maxChars`; always keeps the newest one (trimmed if needed). */
export function fitTurns<T extends { content: string }>(turns: T[], maxChars: number): T[] {
  const kept: T[] = [];
  let used = 0;
  for (let i = turns.length - 1; i >= 0; i--) {
    const t = turns[i];
    if (kept.length === 0) {
      const content = t.content.length > maxChars ? t.content.slice(0, maxChars) : t.content;
      kept.unshift({ ...t, content });
      used += content.length;
      continue;
    }
    if (used + t.content.length > maxChars) break;
    kept.unshift(t);
    used += t.content.length;
  }
  // Chat APIs expect the history to start with a user turn.
  while (kept.length > 1 && (kept[0] as { role?: string }).role === "assistant") kept.shift();
  return kept;
}
