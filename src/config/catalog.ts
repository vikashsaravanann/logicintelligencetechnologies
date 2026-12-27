import { parseTopupRupees } from "@/lib/billing/wallet";
/**
 * LOGIC INTELLIGENCE TECHNOLOGIES — COMMERCIAL CATALOGUE (single source of truth)
 *
 * Every price a visitor can pay online is defined here, in integer paise.
 * The checkout API looks items up by (purpose, slug) on the server and never
 * trusts an amount sent by the browser.
 *
 * Rules
 * - Prices are STARTING prices. There is no fixed upper price: the final quote
 *   depends on the client's requirements.
 * - GST follows src/config/tax.ts. LIT is not GST-registered yet, so the rate
 *   is 0 and no GST is charged. Once a GSTIN is set, prices are exclusive of
 *   18% GST, except the ₹49 consultation, which stays a flat ₹49.
 * - There are no free tiers, free trials or free demos.
 */

import { GST_RATE_BPS } from "./tax";
import { PAID_LOGIC_PLANS } from "./logic-plans";

export { GST_RATE_BPS };
export const CONSULTATION_FEE_PAISE = 4900;
/** Paid written project enquiry. Credited against the first invoice if the client goes ahead. */
export const PROJECT_ENQUIRY_FEE_PAISE = 19900;

export type PurchasePurpose =
  | "consultation"
  | "service_starter"
  | "maintenance"
  | "agent_plan"
  | "voice_plan"
  | "chatbot_channel"
  | "healthcare_plan"
  | "quotation_milestone"
  | "project_enquiry"
  | "logic_plan"
  | "wallet_topup"
  | "website_repair"
  | "custom_payment";

export type BillingCycle = "monthly" | "annual";

export interface PriceBreakdown {
  basePaise: number;
  gstPaise: number;
  totalPaise: number;
}

/** base + GST at the current rate (0 until LIT is GST-registered), rounded to the nearest paisa. */
export function withGst(basePaise: number): PriceBreakdown {
  const gstPaise = Math.round((basePaise * GST_RATE_BPS) / 10_000);
  return { basePaise, gstPaise, totalPaise: basePaise + gstPaise };
}

/** Split a GST-inclusive total into base and GST. */
export function fromGstInclusive(totalPaise: number): PriceBreakdown {
  const basePaise = Math.round((totalPaise * 10_000) / (10_000 + GST_RATE_BPS));
  return { basePaise, gstPaise: totalPaise - basePaise, totalPaise };
}

export function formatPaise(paise: number, opts: { decimals?: boolean } = {}): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: opts.decimals ? 2 : 0,
    maximumFractionDigits: opts.decimals ? 2 : rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export const NO_UPPER_PRICE_NOTE =
  "Starting price. There is no fixed upper price: the final quote depends on your requirements.";

const rupees = (r: number) => r * 100;

// ---------------------------------------------------------------------------
// 20 services
// ---------------------------------------------------------------------------

export interface ServiceStarterPlan {
  slug: string;
  name: string;
  startingPricePaise: number;
  /** "/mo" for services that are billed monthly (SEO). */
  unit?: "month";
  baselineScope: string[];
  /** Fixed monthly maintenance tiers, paise excluding GST. */
  maintenance: { essential: number; growth: number; priority: number };
}

const m = (essential: number) => ({
  essential: rupees(essential),
  growth: rupees(essential * 2 + 1),
  priority: rupees(essential * 4 + 3),
});

export const SERVICE_STARTER_PLANS: ServiceStarterPlan[] = [
  { slug: "full-stack-development", name: "Full Stack Web Development", startingPricePaise: rupees(25000), baselineScope: ["Up to 8 pages + admin panel", "User login and roles", "Database and REST APIs", "Deployment with SSL", "30-day bug-fix warranty"], maintenance: m(999) },
  { slug: "hotel-website", name: "Hotel & Hospitality Website", startingPricePaise: rupees(25000), baselineScope: ["5 pages", "Room gallery", "Booking enquiry form", "WhatsApp and Google Maps", "Mobile responsive"], maintenance: m(999) },
  { slug: "travel-agency-website", name: "Travel Agency Website with Live Quotation", startingPricePaise: rupees(25000), baselineScope: ["6 pages", "Trip cost calculator", "WhatsApp lead capture", "Package listing", "Mobile responsive"], maintenance: m(999) },
  { slug: "software-development", name: "Custom Software Development", startingPricePaise: rupees(30000), baselineScope: ["1 core business module", "Role-based login", "Reports and exports", "Deployment", "30-day bug-fix warranty"], maintenance: m(1199) },
  { slug: "game-development", name: "Game Development", startingPricePaise: rupees(40000), baselineScope: ["Simple 2D web or mobile game", "1 level pack", "Score and progress saving", "Store-ready build"], maintenance: m(1599) },
  { slug: "ecommerce-website", name: "E-Commerce Website", startingPricePaise: rupees(25000), baselineScope: ["Up to 50 products", "Cart and online checkout", "Order management", "GST invoices", "Mobile responsive"], maintenance: m(999) },
  { slug: "mobile-app-development", name: "Mobile App Development", startingPricePaise: rupees(40000), baselineScope: ["Android app", "Up to 6 screens", "API backend", "Play Store submission"], maintenance: m(1599) },
  { slug: "seo-optimization", name: "SEO Optimization", startingPricePaise: rupees(5000), unit: "month", baselineScope: ["5 target keywords", "2 blog posts per month", "Technical SEO fixes", "Monthly ranking report"], maintenance: m(999) },
  { slug: "ui-ux-design", name: "UI/UX Design", startingPricePaise: rupees(5000), baselineScope: ["Landing page design in Figma", "Desktop and mobile layouts", "2 revision rounds"], maintenance: m(999) },
  { slug: "logo-branding", name: "Logo Design & Brand Identity", startingPricePaise: rupees(2999), baselineScope: ["Logo in 3 concepts", "2 revision rounds", "PNG, SVG and PDF files"], maintenance: m(999) },
  { slug: "web-designing", name: "Web Designing", startingPricePaise: rupees(7999), baselineScope: ["Up to 5 page designs", "Responsive layouts", "Design handoff files"], maintenance: m(999) },
  { slug: "web-deployment", name: "Web Deployment & Hosting Setup", startingPricePaise: rupees(3999), baselineScope: ["Domain and DNS setup", "SSL certificate", "Hosting configuration", "Business email DNS records"], maintenance: m(999) },
  { slug: "business-website", name: "Business Website", startingPricePaise: rupees(25000), baselineScope: ["5 pages", "Contact form and WhatsApp", "SEO basics", "Mobile responsive"], maintenance: m(999) },
  { slug: "crm-software", name: "CRM Software", startingPricePaise: rupees(35000), baselineScope: ["Leads and sales pipeline", "Follow-up reminders", "3 user roles", "Reports dashboard"], maintenance: m(1399) },
  { slug: "school-management-software", name: "School Management Software", startingPricePaise: rupees(30000), baselineScope: ["Students and classes", "Attendance", "Fee collection records", "3 user roles"], maintenance: m(1199) },
  { slug: "billing-software", name: "Billing Software (GST)", startingPricePaise: rupees(25000), baselineScope: ["GST invoices", "Payment tracking", "Customer ledger", "Sales reports"], maintenance: m(999) },
  { slug: "api-development", name: "API Development", startingPricePaise: rupees(15000), baselineScope: ["Up to 10 REST endpoints", "Authentication", "API documentation", "Deployment"], maintenance: m(999) },
  { slug: "cloud-deployment", name: "Cloud Deployment", startingPricePaise: rupees(9999), baselineScope: ["1 application deployed", "CI/CD pipeline", "Monitoring and alerts", "Backups"], maintenance: m(999) },
  { slug: "custom-saas-development", name: "Custom SaaS Development", startingPricePaise: rupees(75000), baselineScope: ["Multi-tenant MVP", "Subscription billing", "Admin console", "Row-level security"], maintenance: m(2999) },
  { slug: "ai-agents-automation", name: "AI Agents & Automation", startingPricePaise: rupees(16500), baselineScope: ["1 AI agent", "Answers from your approved content (RAG)", "1 messaging channel", "Human handoff"], maintenance: m(999) },
];

export const SERVICE_COUNT = SERVICE_STARTER_PLANS.length;

export function getServicePlan(slug: string): ServiceStarterPlan | undefined {
  return SERVICE_STARTER_PLANS.find((s) => s.slug === slug);
}

// ---------------------------------------------------------------------------
// 3 packages (bundles of the services above, priced below buying them separately)
// ---------------------------------------------------------------------------

export const PACKAGE_PLANS: ServiceStarterPlan[] = [
  {
    slug: "digital-launch-pack",
    name: "Digital Launch Pack",
    startingPricePaise: rupees(29999),
    baselineScope: ["Up to 5 pages", "Domain, hosting and SSL set up", "SEO basics and Google Maps", "WhatsApp button and contact form", "1 month of support"],
    maintenance: m(999),
  },
  {
    slug: "business-pro-pack",
    name: "Business Pro Pack",
    startingPricePaise: rupees(59999),
    baselineScope: ["Up to 10 pages + admin panel", "Booking or quotation system", "Integrated online payments", "Blog and SEO setup", "3 months of support"],
    maintenance: m(1399),
  },
  {
    slug: "enterprise-pack",
    name: "Enterprise Pack",
    startingPricePaise: rupees(149999),
    baselineScope: ["Custom web platform or software", "Dedicated project manager", "Advanced backend and database", "Security review", "6 months of support"],
    maintenance: m(2999),
  },
];

export function getPackagePlan(slug: string): ServiceStarterPlan | undefined {
  return PACKAGE_PLANS.find((p) => p.slug === slug);
}

/** A service or a package: anything with a starting plan that can be paid online. */
export function getStarterPlan(slug: string): ServiceStarterPlan | undefined {
  return getServicePlan(slug) ?? getPackagePlan(slug);
}

// ---------------------------------------------------------------------------
// Products and plans with setup + monthly fees
// ---------------------------------------------------------------------------

export interface RecurringPlan {
  slug: string;
  name: string;
  group: "agent_plan" | "voice_plan" | "chatbot_channel" | "healthcare_plan";
  setupPaise: number;
  monthlyPaise: number;
  /** True when the listed price is a "from" price for a custom configuration. */
  isFrom?: boolean;
  included?: string;
  features: string[];
  popular?: boolean;
}

export const AGENT_PLANS: RecurringPlan[] = [
  {
    slug: "ai-agent-professional", name: "Professional", group: "agent_plan",
    setupPaise: rupees(16500), monthlyPaise: rupees(3250), popular: true,
    included: "5,000 AI interactions / month (₹0.80 per extra interaction)",
    features: ["Answers from your approved content (RAG)", "Lead capture and qualification", "Human handoff", "CRM integration where supported", "Analytics and usage monitoring", "Platform maintenance"],
  },
  {
    slug: "ai-agent-custom", name: "Custom", group: "agent_plan",
    setupPaise: rupees(50000), monthlyPaise: rupees(8500), isFrom: true,
    included: "Usage limits set to your volume",
    features: ["Custom usage limits", "Advanced integrations and tools", "Custom security requirements", "Architecture review", "Dedicated support options"],
  },
];

export const VOICE_PLANS: RecurringPlan[] = [
  {
    slug: "voice-agent-professional", name: "Professional", group: "voice_plan",
    setupPaise: rupees(50000), monthlyPaise: rupees(12400), popular: true,
    included: "1,000 AI voice minutes / month (₹10 per extra minute)",
    features: ["Inbound call handling", "Lead qualification and appointment requests", "Calendar / CRM integration where applicable", "Call transcription and summaries", "Human escalation", "Monitoring and maintenance"],
  },
  {
    slug: "voice-agent-custom", name: "Custom", group: "voice_plan",
    setupPaise: rupees(120000), monthlyPaise: rupees(35000), isFrom: true,
    included: "Minutes and concurrency set to your volume",
    features: ["Custom minutes and concurrency", "Advanced call workflows", "Security review", "Custom SLA options"],
  },
];

export const CHATBOT_CHANNELS: RecurringPlan[] = [
  { slug: "whatsapp-chatbot", name: "WhatsApp AI Chatbot", group: "chatbot_channel", setupPaise: rupees(14999), monthlyPaise: rupees(1999), features: ["WhatsApp Business API setup", "AI replies from your content", "Lead capture and handoff", "Meta conversation fees billed at cost"] },
  { slug: "instagram-chatbot", name: "Instagram AI Chatbot", group: "chatbot_channel", setupPaise: rupees(9999), monthlyPaise: rupees(1999), features: ["Instagram DM automation", "Comment-to-DM replies", "Lead capture and handoff"] },
  { slug: "messenger-chatbot", name: "Facebook Messenger AI Chatbot", group: "chatbot_channel", setupPaise: rupees(9999), monthlyPaise: rupees(1999), features: ["Facebook Page inbox automation", "AI replies from your content", "Lead capture and handoff"] },
  { slug: "telegram-chatbot", name: "Telegram AI Chatbot", group: "chatbot_channel", setupPaise: rupees(7999), monthlyPaise: rupees(1999), features: ["Telegram bot setup", "Commands and AI replies", "Group or private chats"] },
  { slug: "discord-chatbot", name: "Discord AI Chatbot", group: "chatbot_channel", setupPaise: rupees(7999), monthlyPaise: rupees(1999), features: ["Discord bot setup", "Slash commands and AI replies", "Community moderation helpers"] },
  { slug: "omnichannel-chatbot", name: "Omnichannel Bundle (all 5 channels)", group: "chatbot_channel", setupPaise: rupees(39999), monthlyPaise: rupees(7999), popular: true, features: ["WhatsApp, Instagram, Messenger, Telegram and Discord", "One shared knowledge base", "One inbox for human handoff", "Meta conversation fees billed at cost"] },
];

export const HEALTHCARE_PLANS: RecurringPlan[] = [
  { slug: "healthcare-clinic", name: "Clinic", group: "healthcare_plan", setupPaise: rupees(25000), monthlyPaise: rupees(4999), features: ["Appointments and patient records", "Billing and GST invoices", "Up to 5 staff accounts", "Role-based access"] },
  { slug: "healthcare-hospital", name: "Hospital", group: "healthcare_plan", setupPaise: rupees(75000), monthlyPaise: rupees(14999), popular: true, features: ["OPD, IPD and pharmacy modules", "Lab and diagnostics workflows", "Up to 50 staff accounts", "Department dashboards"] },
  { slug: "healthcare-multi-facility", name: "Multi-Facility", group: "healthcare_plan", setupPaise: rupees(150000), monthlyPaise: rupees(39999), isFrom: true, features: ["Multiple branches in one tenant", "Central reporting", "Custom integrations", "Priority support"] },
];

const RECURRING_BY_PURPOSE: Record<RecurringPlan["group"], RecurringPlan[]> = {
  agent_plan: AGENT_PLANS,
  voice_plan: VOICE_PLANS,
  chatbot_channel: CHATBOT_CHANNELS,
  healthcare_plan: HEALTHCARE_PLANS,
};

// ---------------------------------------------------------------------------
// Maintenance & Care (per service, fixed monthly prices)
// ---------------------------------------------------------------------------

export type MaintenanceTier = "essential" | "growth" | "priority";

export const MAINTENANCE_TIERS: Record<MaintenanceTier, { name: string; response: string; enhancementHours: number; features: string[] }> = {
  essential: {
    name: "Essential Care",
    response: "Reply within 2 business days",
    enhancementHours: 0,
    features: ["Monthly security and dependency updates", "Uptime monitoring", "Bug fixes in code we delivered", "Monthly backup check", "Email support"],
  },
  growth: {
    name: "Growth Care",
    response: "Reply within 1 business day",
    enhancementHours: 2,
    features: ["Everything in Essential", "2 hours of small improvements per month", "Weekly health and error review", "Monthly performance report", "WhatsApp + email support"],
  },
  priority: {
    name: "Priority Care",
    response: "Reply within 4 business hours",
    enhancementHours: 6,
    features: ["Everything in Growth", "6 hours of small improvements per month", "Daily monitoring", "Named technical lead", "Quarterly roadmap call"],
  },
};

export function maintenancePrice(serviceSlug: string, tier: MaintenanceTier, cycle: BillingCycle = "monthly"): PriceBreakdown | null {
  const svc = getStarterPlan(serviceSlug);
  if (!svc) return null;
  return withGst(svc.maintenance[tier] * (cycle === "annual" ? 12 : 1));
}

// ---------------------------------------------------------------------------
// Server-side lookup used by checkout
// ---------------------------------------------------------------------------

export interface ResolvedCatalogItem extends PriceBreakdown {
  purpose: PurchasePurpose;
  slug: string;
  name: string;
  description: string;
}

/**
 * Resolve what a visitor is buying and what it costs today. Returns null for
 * anything that is not on sale. Quotation milestones are priced from the
 * quotation record, not here.
 */
export function resolveCatalogItem(
  purpose: PurchasePurpose,
  slug: string,
  opts: { tier?: MaintenanceTier; cycle?: BillingCycle } = {}
): ResolvedCatalogItem | null {
  switch (purpose) {
    case "consultation":
      return {
        purpose, slug: "consultation", name: "Paid Consultation (₹49)",
        description: "30-minute consultation with a LIT technical lead, followed by a written quotation.",
        ...fromGstInclusive(CONSULTATION_FEE_PAISE),
      };
    case "project_enquiry":
      return {
        purpose, slug: "project-enquiry", name: "Project Enquiry Review (₹199)",
        description: "Written scope and estimate within 1 business day. Credited against your first invoice.",
        ...fromGstInclusive(PROJECT_ENQUIRY_FEE_PAISE),
      };
    case "service_starter": {
      const svc = getStarterPlan(slug);
      if (!svc) return null;
      return {
        purpose, slug, name: `${svc.name} — Starting Plan`,
        description: svc.baselineScope.join(" · "),
        ...withGst(svc.startingPricePaise),
      };
    }
    case "maintenance": {
      const tier = opts.tier;
      const cycle = opts.cycle ?? "monthly";
      if (!tier || !MAINTENANCE_TIERS[tier]) return null;
      const svc = getStarterPlan(slug);
      const price = maintenancePrice(slug, tier, cycle);
      if (!svc || !price) return null;
      return {
        purpose, slug, name: `${svc.name} — ${MAINTENANCE_TIERS[tier].name} (${cycle})`,
        description: MAINTENANCE_TIERS[tier].features.join(" · "),
        ...price,
      };
    }
    case "agent_plan":
    case "voice_plan":
    case "chatbot_channel":
    case "healthcare_plan": {
      const plan = RECURRING_BY_PURPOSE[purpose].find((p) => p.slug === slug);
      if (!plan) return null;
      return {
        purpose, slug, name: `${plan.name} — setup + first month`,
        description: plan.features.join(" · "),
        ...withGst(plan.setupPaise + plan.monthlyPaise),
      };
    }
    case "logic_plan": {
      const plan = PAID_LOGIC_PLANS.find((p) => p.id === slug);
      if (!plan) return null;
      return {
        purpose, slug, name: `Logic Super Intelligence ${plan.name} — 30 days`,
        description: plan.features.join(" · "),
        ...withGst(plan.pricePaise),
      };
    }
    case "wallet_topup": {
      // slug = whole rupees, e.g. "2500". Credits the Logic Console API wallet.
      const parsed = parseTopupRupees(slug);
      if (!parsed.ok) return null;
      return {
        purpose, slug, name: `Logic Console API credits — ${formatPaise(parsed.paise)}`,
        description: "Prepaid credits for the Logic Super Intelligence API, used after your plan's API allowance.",
        ...withGst(parsed.paise),
      };
    }
    default:
      return null;
  }
}

export function recurringPlanCheckoutTotal(plan: RecurringPlan): PriceBreakdown {
  return withGst(plan.setupPaise + plan.monthlyPaise);
}
