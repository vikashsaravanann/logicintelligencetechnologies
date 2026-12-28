/**
 * Pure rules for the chat sales flow (WhatsApp, Instagram, Telegram):
 * read the AI's deal assessment, decide the next step, and build the
 * quotation draft lines from public starting prices. No I/O here.
 */
import { z } from "zod";
import { SERVICE_STARTER_PLANS, PACKAGE_PLANS, type ServiceStarterPlan } from "@/config/catalog";

export const DEAL_STAGES = ["browsing", "interested", "ready_for_proposal", "accepted_proposal", "wants_quotation"] as const;
export type DealStage = (typeof DEAL_STAGES)[number];

const PLANS: ReadonlyArray<ServiceStarterPlan> = [...SERVICE_STARTER_PLANS, ...PACKAGE_PLANS];
export const DEAL_SERVICE_SLUGS: ReadonlyArray<string> = PLANS.map((p) => p.slug);

const short = (max: number) => z.string().trim().max(max).nullish().transform((v) => (v ? v : null));
const list = (max: number) =>
  z.array(z.string().trim().min(1).max(200)).max(max).nullish().transform((v) => (v ?? []).slice(0, max));

const Schema = z.object({
  stage: z.enum(DEAL_STAGES).catch("browsing"),
  name: short(120),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .nullish()
    .transform((v) => (v && z.string().email().safeParse(v).success && !v.endsWith(".invalid") ? v : null)),
  company: short(160),
  need: short(600),
  services: z
    .array(z.string())
    .nullish()
    .transform((v) => [...new Set((v ?? []).filter((s) => DEAL_SERVICE_SLUGS.includes(s)))].slice(0, 2)),
  timeline: short(80),
  scope: list(10),
  deliverables: list(10),
});

export type DealAssessment = z.infer<typeof Schema>;

/** The first JSON object in the model's text, validated; null when there is none. */
/** Close brackets the model forgot: a "}" inside an open "[" gets its "]"; a cut-off text is closed. */
export function repairJson(text: string): string {
  const stack: string[] = [];
  let out = "";
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      out += c;
      if (c === "\\") out += text[++i] ?? "";
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === "{" || c === "[") stack.push(c);
    else if (c === "}") {
      while (stack.length && stack[stack.length - 1] === "[") (stack.pop(), (out += "]"));
      stack.pop();
    } else if (c === "]") {
      if (stack[stack.length - 1] !== "[") continue;
      stack.pop();
    }
    out += c;
    if (!stack.length && c === "}") return out;
  }
  if (inString) out += '"';
  out = out.replace(/,\s*$/, "");
  while (stack.length) out += stack.pop() === "[" ? "]" : "}";
  return out;
}

export function parseDealAssessment(raw: string): DealAssessment | null {
  const strict = parseStrict(raw);
  if (strict) return strict;
  const start = raw.indexOf("{");
  if (start < 0) return null;
  try {
    const parsed = Schema.safeParse(JSON.parse(repairJson(raw.slice(start))));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function parseStrict(raw: string): DealAssessment | null {
  for (let start = raw.indexOf("{"); start >= 0; start = raw.indexOf("{", start + 1)) {
    // Walk to the matching closing brace, skipping braces inside strings.
    let depth = 0;
    let inString = false;
    for (let i = start; i < raw.length; i++) {
      const c = raw[i];
      if (inString) {
        if (c === "\\") i++;
        else if (c === '"') inString = false;
      } else if (c === '"') inString = true;
      else if (c === "{") depth++;
      else if (c === "}" && --depth === 0) {
        try {
          const parsed = Schema.safeParse(JSON.parse(raw.slice(start, i + 1)));
          if (parsed.success) return parsed.data;
        } catch {
          // not JSON; try the next "{"
        }
        break;
      }
    }
  }
  return null;
}

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

/** Use only an email the customer typed: the model's pick if it matches one, else the latest typed. */
export function pinCustomerEmail(a: DealAssessment, customerLines: ReadonlyArray<string>): DealAssessment {
  const typed = customerLines.flatMap((l) => l.match(EMAIL_RE) ?? []).map((e) => e.toLowerCase()).filter((e) => !e.endsWith(".invalid"));
  const email = a.email && typed.includes(a.email) ? a.email : (typed.at(-1) ?? null);
  return { ...a, email };
}

/** A complete website or software is a project: the customer gets his own page with the requirements. The other services keep the short way. */
export type ProjectKind = "website" | "shop" | "webapp" | "mobile" | "software";
const PROJECT_KIND: Readonly<Record<string, ProjectKind>> = {
  "business-website": "website", "hotel-website": "website", "travel-agency-website": "website", "digital-launch-pack": "website", "business-pro-pack": "website",
  "ecommerce-website": "shop", "full-stack-development": "webapp", "custom-saas-development": "webapp", "mobile-app-development": "mobile",
  "software-development": "software", "crm-software": "software", "school-management-software": "software", "billing-software": "software", "game-development": "software", "enterprise-pack": "software",
};
export const projectKindOf = (services: ReadonlyArray<string>): ProjectKind | null => services.map((s) => PROJECT_KIND[s]).find(Boolean) ?? null;

export type DealState = Readonly<{ projectId?: string | null; proposalId?: string | null; quotationId?: string | null }>;
export type DealStep = "none" | "open_project" | "send_proposal" | "prepare_quotation";

/**
 * Once somebody wants to go ahead and has given an email address: a complete website or software opens a project (the
 * quotation comes after his requirements), another service gets one proposal and, after a clear yes, one quotation.
 */
export function nextDealStep(a: DealAssessment, state: DealState): DealStep {
  if (state.projectId) return "none";
  const ready = a.stage === "ready_for_proposal" || a.stage === "accepted_proposal" || a.stage === "wants_quotation";
  if (!state.proposalId) return !ready || !a.email || !a.services.length ? "none" : projectKindOf(a.services) ? "open_project" : "send_proposal";
  if (!state.quotationId && a.stage === "wants_quotation") return "prepare_quotation";
  return "none";
}

export type DraftLine = {
  service_code: string;
  category_name: string;
  title: string;
  scope_summary: string;
  deliverables: string[];
  unit: string;
  quantity: number;
  quoted_unit_price_paise: number;
  is_selected: boolean;
};

/** Starting price for each matched service, plus its Essential Care monthly plan. Paise, integers. */
export function quotationLinesFor(slugs: ReadonlyArray<string>): DraftLine[] {
  const lines: DraftLine[] = [];
  for (const slug of slugs) {
    const plan = PLANS.find((p) => p.slug === slug);
    if (!plan) continue;
    lines.push({
      service_code: `SVC-${plan.slug}`.slice(0, 60),
      category_name: "Services",
      title: plan.name,
      scope_summary: plan.baselineScope.join(" · "),
      deliverables: [...plan.baselineScope],
      unit: plan.unit === "month" ? "month" : "project",
      quantity: 1,
      quoted_unit_price_paise: plan.startingPricePaise,
      is_selected: true,
    });
    lines.push({
      service_code: `MNT-${plan.slug}`.slice(0, 60),
      category_name: "Maintenance & Care",
      title: `${plan.name} — Essential Care maintenance`,
      scope_summary: "Monthly updates, security patches, backups and support. Growth and Priority Care are available on request.",
      deliverables: ["Monthly maintenance"],
      unit: "month",
      quantity: 1,
      quoted_unit_price_paise: plan.maintenance.essential,
      is_selected: true,
    });
  }
  return lines;
}

/** "send quote LIT-QT-2026-0042" → the ref; "send quote" → "latest"; anything else → null. */
export function extractQuoteCommand(text: string): string | null {
  const m = /^\s*send\s+(?:the\s+)?quot(?:e|ation)\b\s*(LIT-QT-[\w-]+)?\s*$/i.exec(text);
  if (!m) return null;
  return m[1] ? m[1].toUpperCase() : "latest";
}
