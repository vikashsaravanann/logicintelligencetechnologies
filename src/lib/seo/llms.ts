/**
 * Plain-text / Markdown knowledge files for AI search engines and assistants
 * (/llms.txt, /llms-full.txt and /llms/*.md).
 *
 * Everything here is built from the same data files the website renders, so the
 * files cannot drift from the pages. Public facts only: no street address, no
 * client data, no portal content and no internal financials.
 */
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
import { servicesData } from "@/data/servicesData";
import { QUICK_ANSWERS } from "@/lib/seo/quick-answers";

export { QUICK_ANSWERS };
import { productsData, productHref } from "@/data/productsData";
import { portfolioProjects } from "@/data/portfolioData";
import { industriesData } from "@/data/industriesData";
import { OPEN_ROLES, JOB_CATEGORIES, ROLE_LOCATION_NOTE, ROLE_WORK_MODE } from "@/data/jobsRolesData";

const SITE = COMPANY.websiteUrl.replace(/\/$/, "");
const u = (path: string) => `${SITE}${path}`;
const firstParagraph = (text: string) => text.split(/\n\s*\n/)[0].replace(/\s+/g, " ").trim();
const productUrl = (slug: string) => u(productHref(slug));

export const LLMS_DOCS = ["company", "founder", "logic", "services", "products", "pricing", "partners", "careers", "faq"] as const;
export type LlmsDoc = (typeof LLMS_DOCS)[number];

const LOCATION = `${COMPANY.location.city}, ${COMPANY.location.state}, ${COMPANY.location.country}`;


function recurringLines(plans: RecurringPlan[]) {
  return plans.map(
    (p) =>
      `- ${p.name}: ${p.isFrom ? "from " : ""}${formatPaise(p.setupPaise)} setup + ${formatPaise(p.monthlyPaise)}/month${p.included ? ` (${p.included})` : ""}`,
  );
}

function companyDoc(): string {
  return [
    "# Logic Intelligence Technologies — company facts",
    "",
    `- Name: Logic Intelligence Technologies (short form: LIT).`,
    `- Location: ${LOCATION}`,
    `- MSME Udyam registration: ${COMPANY.registration.msmeUdyamNumber} (${COMPANY.registration.enterpriseType})`,
    `- Founder & CEO: ${FOUNDER.name} (${u("/about/founder")})`,
    `- Website: ${SITE}`,
    `- Email: ${COMPANY.email}`,
    `- Phone / WhatsApp: ${COMPANY.phone}`,
    `- What it does: ${SERVICE_COUNT} software, AI and design services with published starting prices, plus its own products (Logic Voice, Health Care, Groundline, Campus Drivers).`,
    `- Payments: online through Logic Intelligence Technologies. No free demos, trials or free tiers.`,
    `- Agreements: digital agreements with a SHA-256 fingerprint; anyone can verify one at ${u("/verify")}.`,
    `- Data protection: follows India's Digital Personal Data Protection Act 2023 (${u("/privacy")}).`,
    `- Partner: official technology partner of the Coimbatore Startup Community (CSC Circle).`,
    "",
    "## Official profiles",
    `- LinkedIn: ${COMPANY.linkedinUrl}`,
    `- Instagram: ${COMPANY.instagramUrl}`,
    `- X: ${COMPANY.xUrl}`,
    `- YouTube: ${COMPANY.youtubeUrl}`,
    `- Facebook: ${COMPANY.facebookUrl}`,
    `- Threads: ${COMPANY.threadsUrl}`,
    "",
    "## Industries served",
    ...industriesData.map((i) => `- [${i.title}](${u(`/industries/${i.slug}`)}): ${i.summary}`),
  ].join("\n");
}

function founderDoc(): string {
  return [
    `# ${FOUNDER.name} — Founder & CEO, Logic Intelligence Technologies`,
    "",
    QUICK_ANSWERS[1].a,
    "",
    "## Roles",
    `- Founder and Chief Executive Officer, Logic Intelligence Technologies (${LOCATION})`,
    "- Chief Technology Officer, Coimbatore Startup Community (CSC)",
    "",
    "## Education",
    `- ${FOUNDER.education.degree}, ${FOUNDER.education.institution}, ${FOUNDER.education.location} (${FOUNDER.education.timeline})`,
    "",
    "## Biography",
    ...FOUNDER.longBio.split("\n\n"),
    "",
    "## Technical skills",
    `- Languages: ${FOUNDER.expertise.programmingLanguages.join(", ")}`,
    `- Frontend: ${FOUNDER.expertise.frontendEngineering.join(", ")}`,
    `- Backend & data: ${FOUNDER.expertise.backendAndApiEngineering.join(", ")}`,
    `- AI & automation: ${FOUNDER.expertise.automationAndAi.join(", ")}`,
    "",
    "## Profiles",
    `- Profile page: ${u("/about/founder")}`,
    `- LinkedIn: ${FOUNDER.linkedinUrl}`,
    `- Instagram: ${FOUNDER.instagramUrl}`,
  ].join("\n");
}

function logicDoc(): string {
  return [
    "# Logic Super Intelligence (Logic SI)",
    "",
    `- Canonical page: ${u("/logic")}`,
    `- Interactive workspace (signed-in): ${u("/logic/new")}`,
    `- Plans & token allowances: ${u("/logic/plans")} · Company pricing: ${u("/pricing")}`,
    `- Built by: Logic Intelligence Technologies (${SITE})`,
    "",
    "## Models (all 3 accessible across all plans under token-consumption limits)",
    "- **Logic Opus 0.1**: Fast, clear everyday answers, PDF reading, web research and general help.",
    "- **Logic Cadence 0.1**: Stronger reasoning, writing, structured drafts and Tamil / Tanglish support.",
    "- **Logic Symphony 0.1**: Deep research, coding, long documents and complex workflows.",
    "",
    "## Key capabilities",
    "- Reads uploaded PDFs, scanned/image PDFs (automatic page OCR via vision), DOCX, TXT, Markdown, CSV, HTML and images.",
    "- Universal cross-device voice input and natural neural female speech read-aloud with a live countdown timer.",
    "- Dedicated modes: Canvas, Deep Research and Guided Learning (including 10th, 11th, 12th & college exam question papers).",
    "- Session and weekly usage governed by transparent token budgets across Account Included, Plus (₹499/mo), Pro (₹1,099/mo), Max (₹4,999/mo) and Enterprise.",
    "",
    "## Developer Ecosystem (Universal MCP, CLI, SDKs & REST API)",
    `- Developer Console (scoped API keys & telemetry): ${u("/console")}`,
    `- Documentation Hub: ${u("/docs")} · Quickstart: ${u("/docs/quickstart")} · Cookbook: ${u("/docs/cookbook")}`,
    `- Universal Streamable HTTP MCP Endpoint (OAuth 2.1 + PKCE): ${u("/api/mcp")} (${u("/docs/mcp")})`,
    `- REST API v1 (/api/v1/messages, /chat, /models, /files, /sessions): ${u("/docs/api")}`,
    `- CLI (` + "`npx @logic-intelligence/cli`" + `) & Desktop Apps: ${u("/downloads")}`,
  ].join("\n");
}

function servicesDoc(): string {
  const lines = ["# Services (" + SERVICE_COUNT + ")", "", "Each price is a starting price; the final quote depends on your requirements.", ""];
  for (const plan of SERVICE_STARTER_PLANS) {
    const svc = servicesData.find((s) => s.slug === plan.slug);
    lines.push(`## ${plan.name}`);
    lines.push(`- Page: ${u(`/services/${plan.slug}`)}`);
    lines.push(`- Starting price: ${formatPaise(plan.startingPricePaise)}${plan.unit === "month" ? "/month" : ""}`);
    lines.push(`- Included at the starting price: ${plan.baselineScope.join("; ")}`);
    lines.push(
      `- Maintenance plans (per month): Essential ${formatPaise(plan.maintenance.essential)}, Growth ${formatPaise(plan.maintenance.growth)}, Priority ${formatPaise(plan.maintenance.priority)}`,
    );
    if (svc) lines.push("", firstParagraph(svc.description));
    lines.push("");
  }
  return lines.join("\n");
}

function productsDoc(): string {
  const lines = ["# Products built by Logic Intelligence Technologies", ""];
  for (const p of productsData) {
    lines.push(`## ${p.name}`);
    lines.push(`- Page: ${productUrl(p.slug)}`);
    lines.push(`- Category: ${p.category}`);
    lines.push(`- Status: ${p.status}`);
    lines.push("", p.description, "");
    lines.push("Key features:", ...p.features.map((f) => `- ${f}`), "");
  }
  return lines.join("\n");
}

function pricingDoc(): string {
  return [
    "# Pricing (INR)",
    "",
    `Full price list: ${u("/pricing")}. Prices are starting prices in Indian rupees; a USD view on the site is for reference only and payments are charged in INR through Logic Intelligence Technologies. GST is not charged until LIT registers for GST.`,
    "",
    `- Consultation: ${formatPaise(CONSULTATION_FEE_PAISE)} (paid; no free demos)`,
    `- Paid project enquiry: ${formatPaise(PROJECT_ENQUIRY_FEE_PAISE)}, credited against the first invoice if you go ahead`,
    "",
    "## Services",
    ...SERVICE_STARTER_PLANS.map((p) => `- ${p.name}: from ${formatPaise(p.startingPricePaise)}${p.unit === "month" ? "/month" : ""}`),
    "",
    "## Packages",
    ...PACKAGE_PLANS.map((p) => `- ${p.name}: from ${formatPaise(p.startingPricePaise)}`),
    "",
    "## AI chatbots (per channel)",
    ...recurringLines(CHATBOT_CHANNELS),
    "",
    "## AI agents",
    ...recurringLines(AGENT_PLANS),
    "",
    "## AI voice agents",
    ...recurringLines(VOICE_PLANS),
    "",
    "## Health Care",
    ...recurringLines(HEALTHCARE_PLANS),
  ].join("\n");
}

function partnersDoc(): string {
  return [
    "# Partners",
    "",
    "## Coimbatore Startup Community (CSC Circle)",
    `- Page: ${u("/partners/csc-circle")}`,
    "- Relationship: Logic Intelligence Technologies is the official technology partner of the Coimbatore Startup Community.",
    `- ${FOUNDER.name}, LIT's founder, is the Chief Technology Officer of CSC.`,
    "- What LIT built for CSC: the member portal, event ticketing, online payments through Logic Intelligence Technologies, QR check-in, and WhatsApp and email notifications.",
  ].join("\n");
}

function careersDoc(): string {
  const lines = [
    "# Careers at Logic Intelligence Technologies",
    "",
    `All open roles: ${u("/jobs")}`,
    `Every role is ${ROLE_WORK_MODE.toLowerCase()}. ${ROLE_LOCATION_NOTE}.`,
    "",
  ];
  for (const c of JOB_CATEGORIES) {
    const roles = OPEN_ROLES.filter((role) => role.tier === c.key);
    lines.push(`## ${c.label} (${roles.length})`, `${c.blurb} Team page: ${u(`/jobs/category/${c.slug}`)}`, "");
    for (const r of roles) {
      lines.push(`- [${r.title}](${u(`/jobs/apply/${r.id}`)}): ${r.summary} Reports to: ${r.reportsTo}.`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

function faqDoc(): string {
  return ["# Frequently asked questions", "", ...QUICK_ANSWERS.flatMap(({ q, a }) => [`## ${q}`, a, ""])].join("\n");
}

const BUILDERS: Record<LlmsDoc, () => string> = {
  company: companyDoc,
  founder: founderDoc,
  logic: logicDoc,
  services: servicesDoc,
  products: productsDoc,
  pricing: pricingDoc,
  partners: partnersDoc,
  careers: careersDoc,
  faq: faqDoc,
};

export function buildLlmsDoc(doc: LlmsDoc): string {
  return BUILDERS[doc]() + "\n";
}

/** /llms.txt — short index in the llmstxt.org format. */
export function buildLlmsIndex(): string {
  return [
    "# Logic Intelligence Technologies",
    "",
    `> ${QUICK_ANSWERS[0].a}`,
    "",
    QUICK_ANSWERS[1].a,
    "",
    "## Knowledge files",
    ...LLMS_DOCS.map((d) => `- [${d[0].toUpperCase()}${d.slice(1)}](${u(`/llms/${d}.md`)})`),
    `- [Everything in one file](${u("/llms-full.txt")})`,
    "",
    "## Key pages",
    `- [Logic Super Intelligence](${u("/logic")}): Multimodal AI workspace (Opus 0.1, Cadence 0.1, Symphony 0.1)`,
    `- [Company at a Glance](${u("/company/facts")})`,
    `- [Founder — ${FOUNDER.name}](${u("/about/founder")})`,
    `- [Services](${u("/services")})`,
    `- [Pricing](${u("/pricing")}) · [Maintenance Plans](${u("/maintenance/plans")})`,
    `- [Products](${u("/products")}) · [Groundline](${u("/groundline")}) · [Logic Voice](${u("/logicvoice")}) · [Health Care](${u("/healthcare")}) · [Campus Drivers](${u("/products/campus-drivers")})`,
    `- [Partners — CSC Circle](${u("/partners/csc-circle")})`,
    `- [Work / case studies](${u("/work")})`,
    `- [Careers](${u("/jobs")})`,
    `- [Security](${u("/security")}) · [Verify an agreement](${u("/verify")})`,
    `- [Contact](${u("/contact")}) · [Book a consultation](${u("/book-consultation")})`,
    "",
    "## Discovery & Sitemaps",
    `- [XML Sitemap](${u("/sitemap.xml")}) · [Robots Policy](${u("/robots.txt")})`,
    "",
    "## Case studies",
    ...portfolioProjects.map((p) => `- [${p.title}](${u(`/work/${p.slug}`)}): ${p.headline}`),
    "",
    "## Optional",
    `- [Privacy Policy](${u("/privacy")}) · [Terms](${u("/terms")}) · [Refund Policy](${u("/refund-policy")}) · [Service Delivery Policy](${u("/delivery-policy")})`,
    `- [AI Transparency](${u("/ai-transparency")}) · [Data Retention](${u("/data-retention")})`,
  ].join("\n") + "\n";
}

/** /llms-full.txt — every knowledge file in one document. */
export function buildLlmsFull(): string {
  return [
    "# Logic Intelligence Technologies — complete public reference",
    "",
    `Generated from the live website data. Source: ${SITE}`,
    "",
    ...LLMS_DOCS.map((d) => buildLlmsDoc(d).replace(/^(#+) /gm, "#$1 ")),
  ].join("\n");
}

export function markdownResponse(body: string, type = "text/markdown") {
  return new Response(body, {
    headers: {
      "Content-Type": `${type}; charset=utf-8`,
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
      "X-Robots-Tag": "noindex",
    },
  });
}
