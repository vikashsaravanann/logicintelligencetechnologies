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
import { REPAIR_TERMS } from "@/config/website-intake";
import { WEBSITE_REPAIRS, REPAIR_FIRST_HOUR_PAISE, REPAIR_NEXT_HOUR_PAISE, REPAIR_PAY_AFTER_BELOW_PAISE, REPAIR_PATH } from "@/config/website-repair";
import { productsData, productHref } from "@/data/productsData";
import { portfolioProjects } from "@/data/portfolioData";
import { industriesData } from "@/data/industriesData";
import { CANONICAL_SERVICES_CATALOG } from "@/lib/quotations/catalog-seed-data";
import { blogPosts } from "@/data/blogData";
import { OPEN_ROLES, JOB_CATEGORIES, ROLE_LOCATION_NOTE, ROLE_WORK_MODE } from "@/data/jobsRolesData";
import { LOGIC_PLANS } from "@/config/logic-plans";
import { SHARED_KNOWLEDGE } from "@/data/logic-shared-knowledge";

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
    `Logic Intelligence Technologies (LIT), ${COMPANY.location.city}, ${COMPANY.location.state}, ${COMPANY.location.country}. MSME Udyam ${COMPANY.registration.msmeUdyamNumber}. Founder & CEO ${FOUNDER.name} (/about/founder; also CTO of the Coimbatore Startup Community). Email ${COMPANY.email}, phone/WhatsApp ${COMPANY.phone}. Payments online through Logic Intelligence Technologies, in INR (with USD equivalents shown for international reference on /pricing); GST is not charged until LIT registers for GST. No free demos, trials or free tiers. Custom written quotations cover all ${CANONICAL_SERVICES_CATALOG.length} billable service items across 20 core services. Contact: /contact. Paid consultation ${p(CONSULTATION_FEE_PAISE)} (/book-consultation). Paid project enquiry ${p(PROJECT_ENQUIRY_FEE_PAISE)}, credited to the first invoice. Agreements carry a SHA-256 fingerprint, verifiable at /verify.`,
    `## Services (${SERVICE_COUNT}) — starting prices; final price comes from a quotation (/pricing)`,
    ...SERVICE_STARTER_PLANS.map((x) => `- ${x.name}: from ${p(x.startingPricePaise)}${x.unit === "month" ? "/month" : ""} (/services/${x.slug}); maintenance ${p(x.maintenance.essential)}–${p(x.maintenance.priority)}/month`),
    `## Website repair, fixed prices (${REPAIR_PATH}): first hour ${p(REPAIR_FIRST_HOUR_PAISE)}, every further hour ${p(REPAIR_NEXT_HOUR_PAISE)}; below ${p(REPAIR_PAY_AFTER_BELOW_PAISE)} the client pays when it works`,
    WEBSITE_REPAIRS.map((x) => `${x.problem} ${p(x.pricePaise)}`).join("; "),
    `Repair rules: form for a check at ${REPAIR_PATH}#check; no password ever, the customer invites us after his yes (steps for each hosting company stand on his order page; a shared folder or ZIP file is enough when there is no repository); the time starts when we have access; ${REPAIR_TERMS.map((t) => t.text).join(" ")}`,
    "## Packages",
    ...PACKAGE_PLANS.map((x) => `- ${x.name}: from ${p(x.startingPricePaise)}`),
    `## AI chatbots per channel: ${recurring(CHATBOT_CHANNELS)}`,
    `## AI agents: ${recurring(AGENT_PLANS)}`,
    `## AI voice agents: ${recurring(VOICE_PLANS)}`,
    `## Health Care plans: ${recurring(HEALTHCARE_PLANS)}`,
    "## Products and platforms (built and owned by LIT)",
    ...productsData.map((x) => `- ${x.name} (${x.category}; ${x.status}; ${productHref(x.slug)}): ${first(x.description)}`),
    "## Partners",
    "- Coimbatore Startup Community (CSC Circle) — LIT is its official technology partner and built its member portal, event ticketing, online payments, QR check-in and WhatsApp/email notifications (/partners/csc-circle). CSC paid-ticketing terms: 4.0% gateway & platform fee plus optional ₹499 financial reporting package when requested (no setup fee if opted out). All partners: /partners.",
    `## Industries served (/industries): ${industriesData.map((x) => x.title).join(", ")}`,
    `## Case studies (/work): ${portfolioProjects.map((x) => x.title).join(", ")}`,
    `## Blog articles (/blog): ${blogPosts.map((x) => x.title).join("; ")}`,
    `## Careers — ${OPEN_ROLES.length} open roles, all ${ROLE_WORK_MODE.toLowerCase()}; ${ROLE_LOCATION_NOTE}. Apply at /jobs/apply/<role-id>; list at /jobs`,
    ...JOB_CATEGORIES.map((c) => `- ${c.label}: ${OPEN_ROLES.filter((r) => r.tier === c.key).map((r) => `${r.title} (${r.id})`).join(", ")}`),
    "## Policies",
    "/privacy, /terms, /refund-policy, /delivery-policy, /cookie-policy, /acceptable-use, /dpa, /security, /ai-transparency, /data-retention, /accessibility",
    "## Logic Super Intelligence plans (/logic/plans)",
    "Limits are governed by token consumption: a rolling session window starts with your first prompt and resets automatically; a weekly token limit resets every Monday 12:00 am IST. Paid plans cost INR for 30 days through Logic Intelligence Technologies, no auto-debit, activate instantly, receipt and invoice by email.",
    ...LOGIC_PLANS.map((x) => `- ${x.name}: ${x.priceLabel}${x.period ? ` ${x.period}` : ""} — ${x.usageLine}. ${x.features.slice(0, 3).join("; ")}`),
    "## Developer Platform (/docs, /console, /downloads, /api/mcp)",
    "- Docs (/docs, /docs/quickstart, /docs/auth, /docs/api, /docs/mcp, /docs/cli, /docs/cookbook); API keys (keys use lsi_live_...; SHA-256 hashed, scopes: messages, files, mcp:read, mcp:ask, mcp:memory:read, mcp:memory:write) created in /console.",
    "- Logic CLI (`logic`): `curl -fsSL https://www.logicintelligencetechnologies.in/install.sh | bash`, `npm install -g https://www.logicintelligencetechnologies.in/downloads/logic-cli.tgz`, or Windows `irm https://www.logicintelligencetechnologies.in/install.ps1 | iex`, `logic login` (`--manual` copy-paste OAuth 2.1 code, `--loopback`, `--switch-account`), slash commands (`/help`, `/model`, `/plan`, `/skills`, `/mcp`, `/usage`), `logic -p`, `logic mcp serve`.",
    "- Universal MCP endpoint /api/mcp (OAuth 2.1 PKCE discovery /.well-known/oauth-protected-resource), SDKs `npm i @lit-ai/sdk` & `pip install lit-ai-sdk`, Desktop downloads macOS .dmg (`Cmd+Shift+L`, Gatekeeper: right-click Open) & Windows .exe/.msi (`Ctrl+Shift+L`, SmartScreen: More info -> Run anyway) at /downloads, iOS Safari/Android Chrome Add to Home Screen & Early Access Beta.",
  ];
  digestCache = lines.join("\n");
  return digestCache;
}

/** Topic → the knowledge file with full detail. First match wins. */
const TOPICS: Array<[RegExp, LlmsDoc]> = [
  [/\b(api|api[-_\s]?key|lsi_live|cli|mcp|oauth|pkce|sdk|console|docs|developer|install|download|dmg|exe|msi|smartscreen|gatekeeper|unsigned|401|403|405|429|unauthorized|insufficient_scope|econnrefused|stdio|endpoint|curl|logic login|switch-account|install\.sh|npx|pip install|add to home screen|testflight|beta)\b/i, "developer"],
  [/career|job|role|hiring|hire|intern|vacanc|apply|salary|position|opening|work with you|join/i, "careers"],
  [/repair|broken|hacked|not (?:open|load|work)ing|security warning|pric|cost|fee|rate|budget|quote|quotation|usd|inr|₹|\$|rupee|dollar|maintenance|package|cheap|expens|how much|plan\b|plans\b/i, "pricing"],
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

const STOP = new Set("a an and are as at be by can do does for from how i in is it me my of on or our please should tell that the this to us was we what when where which who why will with you your".split(" "));
const words = (t: string): string[] => (t.toLowerCase().match(/[a-z0-9][a-z0-9+#.-]*/g) ?? []).filter((w) => w.length > 1 && !STOP.has(w));

type Indexed = { title: string; text: string; terms: Map<string, number>; titleTerms: Set<string>; len: number };
let sharedIndex: { docs: Indexed[]; idf: Map<string, number>; avgLen: number } | null = null;

function buildSharedIndex() {
  const docs: Indexed[] = SHARED_KNOWLEDGE.map(({ title, text }) => {
    const terms = new Map<string, number>();
    const all = words(`${title} ${text}`);
    for (const w of all) terms.set(w, (terms.get(w) ?? 0) + 1);
    return { title, text, terms, titleTerms: new Set(words(title)), len: all.length };
  });
  const df = new Map<string, number>();
  for (const d of docs) for (const w of d.terms.keys()) df.set(w, (df.get(w) ?? 0) + 1);
  const idf = new Map<string, number>();
  for (const [w, n] of df) idf.set(w, Math.log(1 + (docs.length - n + 0.5) / (n + 0.5)));
  const avgLen = docs.reduce((a, d) => a + d.len, 0) / Math.max(1, docs.length);
  return { docs, idf, avgLen };
}

/**
 * Best-matching founder knowledge notes (engineering, AI, system design, UI)
 * for the question, ranked with BM25 plus a title boost. Empty when nothing
 * matches well, so unrelated chats don't get noise.
 */
export function sharedKnowledge(question: string, maxChars = 1800, maxSections = 2): string {
  const q = [...new Set(words(question))];
  if (q.length === 0) return "";
  sharedIndex ??= buildSharedIndex();
  const { docs, idf, avgLen } = sharedIndex;
  const scored = docs
    .map((d) => {
      let score = 0;
      for (const w of q) {
        const tf = d.terms.get(w) ?? 0;
        const i = idf.get(w) ?? 0;
        if (tf) score += i * ((tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * (d.len / avgLen))));
        if (d.titleTerms.has(w)) score += i * 1.5;
      }
      return { d, score };
    })
    .filter((x) => x.score >= 6)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSections);
  if (scored.length === 0) return "";
  const per = Math.floor(maxChars / scored.length);
  return `FOUNDER KNOWLEDGE NOTES (reference material; creator claims, not verified facts):\n${scored
    .map(({ d }) => `### ${d.title}\n${clip(d.text, per - d.title.length - 8)}`)
    .join("\n\n")}`;
}

/** Trim text to a character budget at a line break where possible. */
export function clip(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const cut = text.lastIndexOf("\n", maxChars);
  return `${text.slice(0, cut > maxChars * 0.6 ? cut : maxChars).trimEnd()}\n…`;
}

export { compactConversationTurns, fitTurns } from "./compaction";
