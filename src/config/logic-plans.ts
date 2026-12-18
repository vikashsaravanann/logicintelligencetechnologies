/**
 * Logic Super Intelligence plans. Prices are in INR. Each online payment
 * covers 30 days with no auto-debit (renew anytime from the Plans page;
 * opt-in recurring subscriptions are planned in an upcoming release).
 *
 * Limits are governed by token consumption across two windows: a rolling
 * session window starting on your first message (`sessionHours`), and a weekly
 * token allowance resetting every Monday at 12:00 am IST.
 */
export type LogicPlanId = "included" | "plus" | "pro" | "max" | "team" | "enterprise";

export type LogicLimits = {
  /** Hours until a usage session resets. */
  sessionHours: number;
  /** Token budget per usage session window. */
  tokensPerSession: number;
  /** Weekly token budget (Monday 00:00 IST to Sunday 23:59 IST). */
  tokensPerWeek: number;
  /** Safety message ceiling in one session. */
  perSession: number;
  /** Safety message ceiling per week. */
  perWeek: number;
};

export type SpecGroup = { title: string; items: string[] };

export type LogicPlan = {
  id: LogicPlanId;
  name: string;
  /** Price per 30 days in paise. null = not sold online (included or by quote). */
  pricePaise: number | null;
  priceLabel: string;
  period: string;
  /** null = agreed per organisation. */
  limits: LogicLimits | null;
  /** Short usage line, shown under the price. */
  usageLine: string;
  tagline: string;
  /** Headline features on the card. */
  features: string[];
  /** Full specifications, shown under "View full specifications". */
  specs: SpecGroup[];
  highlight?: boolean;
};

const ACCOUNT_NAME = "Logic Intelligence Technologies account";

export const LOGIC_PLANS: LogicPlan[] = [
  {
    id: "included",
    name: ACCOUNT_NAME,
    pricePaise: null,
    priceLabel: "Included",
    period: "with your account",
    limits: { sessionHours: 12, tokensPerSession: 45_000, tokensPerWeek: 180_000, perSession: 30, perWeek: 120 },
    usageLine: "Token-based · resets every 12 hours · weekly limit",
    tagline: "Start exploring Logic Super Intelligence, included with your account.",
    features: [
      "Chat with Logic Opus 0.1, Cadence 0.1 and Symphony 0.1",
      "Upload PDFs, scanned docs, DOCX, CSV, HTML and images",
      "Answers about our services, prices, products and careers",
      "Your bookings, invoices, projects and tickets in one place",
      "Cross-device voice input & natural neural female speech read-aloud",
    ],
    specs: [
      { title: "Usage", items: ["Token-consumption limits reset every 12 hours", "Weekly token allowance resets every Monday 12:00 am IST", "Tracked live in Settings › Usage"] },
      { title: "Models and intelligence", items: ["Access to Logic Opus 0.1, Logic Cadence 0.1 & Logic Symphony 0.1", "Full Logic Intelligence Technologies knowledge: 20 services, pricing, products, partners, careers", "Live web & academic/exam research alongside uploaded PDFs", "Starter summaries on deep tasks with optional upgrade for full exhaustive depth"] },
      { title: "Capabilities", items: ["PDF table parsing + automatic scanned-page vision OCR", "Universal microphone capture + natural neural voice output", "Canvas, Deep Research & Guided Learning modes", "Projects with custom instructions; rate, share & edit replies"] },
      { title: "Account and support", items: ["Your Logic Intelligence Technologies account details and history", "Help centre and support tickets"] },
    ],
  },
  {
    id: "plus",
    name: "Plus",
    pricePaise: 49_900,
    priceLabel: "₹499",
    period: "per month",
    limits: { sessionHours: 10, tokensPerSession: 180_000, tokensPerWeek: 750_000, perSession: 120, perWeek: 500 },
    usageLine: "4× the token allowance of your account · resets every 10 hours",
    tagline: "Expanded token capacity for daily research, study, writing and workflows.",
    features: [
      "Everything in your Logic Intelligence Technologies account",
      "4× higher weekly token allowance (180K session / 750K weekly tokens)",
      "Session window resets every 10 hours",
      "Full in-depth answers for complex multi-step prompts & exam papers",
      "Official receipts and invoices emailed automatically",
    ],
    specs: [
      { title: "Usage", items: ["4× the weekly token allowance of the Account plan", "Rolling session window resets every 10 hours", "Weekly token limit resets every Monday 12:00 am IST", "Faster response throughput when traffic is high"] },
      { title: "Models and intelligence", items: ["Full depth across Logic Opus 0.1, Cadence 0.1 & Symphony 0.1", "Full Logic Intelligence Technologies knowledge & live web research", "Scans & reads multi-page documents and exam question papers end-to-end", "Today's date, time and local place/news lookups (IST)"] },
      { title: "Capabilities", items: ["Everything in your account", "Longer multi-turn context retained cleanly", "5 custom assistants with tailored instructions", "Drafts for email, WhatsApp, Instagram DM, Telegram and LinkedIn"] },
      { title: "Billing", items: ["₹499 for 30 days via secure online payment with Logic Intelligence Technologies", "No auto-debit: renew manually anytime (recurring plans coming soon)", "Activates immediately on confirmation; receipt and invoice by email"] },
    ],
  },
  {
    id: "pro",
    name: "Pro",
    pricePaise: 109_900,
    priceLabel: "₹1,099",
    period: "per month",
    limits: { sessionHours: 5, tokensPerSession: 450_000, tokensPerWeek: 1_800_000, perSession: 300, perWeek: 1_200 },
    usageLine: "10× the token allowance of your account · resets every 5 hours",
    tagline: "Built for founders, engineers, researchers and power learners every day.",
    features: [
      "Everything in Plus",
      "10× higher weekly token allowance (450K session / 1.8M weekly tokens)",
      "Rapid 5-hour session window resets",
      "Unlocks Personal Intelligence memory, Task, Voice & Browser modes",
      "100 custom assistants + priority high-traffic routing",
    ],
    specs: [
      { title: "Usage", items: ["10× the weekly token allowance of the Account plan", "Rapid session window resets every 5 hours", "Weekly token limit resets every Monday 12:00 am IST", "Priority response queue during peak traffic"] },
      { title: "Models and intelligence", items: ["Priority execution across Logic Opus 0.1, Cadence 0.1 & Symphony 0.1", "Personal Intelligence long-term typed memory (semantic, episodic & procedural)", "400K and 1M context window compaction support", "Live web research with grounded source citations"] },
      { title: "Capabilities", items: ["Everything in Plus", "Task orchestration, Voice & Browser workspace settings unlocked", "Up to 100 custom assistants & importable memory/chat archives", "Project scoping estimates grounded in official pricing"] },
      { title: "Billing", items: ["₹1,099 for 30 days via Logic Intelligence Technologies", "No auto-debit: renew manually anytime (recurring plans coming soon)", "Activates immediately on confirmation; receipt and invoice by email"] },
    ],
    highlight: true,
  },
  {
    id: "max",
    name: "Max",
    pricePaise: 499_900,
    priceLabel: "₹4,999",
    period: "per month",
    limits: { sessionHours: 5, tokensPerSession: 2_250_000, tokensPerWeek: 9_000_000, perSession: 1_500, perWeek: 6_000 },
    usageLine: "5× the token allowance of Pro · resets every 5 hours",
    tagline: "Maximum daily token capacity for heavy full-stack, research & team workflows.",
    features: [
      "Everything in Pro",
      "5× more tokens than Pro (~50× Account capacity: 9M weekly tokens)",
      "Highest priority routing & Logic API keys unlocked",
      "First access to upcoming Connectors, Plugins & capabilities",
      "Priority human engineering support from Logic Intelligence Technologies",
    ],
    specs: [
      { title: "Usage", items: ["5× the token budget of Pro (50× the Account tier)", "Rapid session resets every 5 hours", "Weekly limit resets every Monday 12:00 am IST", "Highest queue priority at all times"] },
      { title: "Models and intelligence", items: ["Dedicated priority headroom on Opus 0.1, Cadence 0.1 & Symphony 0.1", "Full Personal Intelligence memory, 1M context window & grounded RAG", "Live research, scanned PDF vision OCR and Tamil/Tanglish synthesis"] },
      { title: "Capabilities", items: ["Everything in Pro", "Logic Super Intelligence API keys unlocked in Settings › API Keys", "First access to Connectors & Plugins as they roll out", "Priority support tickets handled directly by our engineering team"] },
      { title: "Billing", items: ["₹4,999 for 30 days via Logic Intelligence Technologies", "No auto-debit: renew manually anytime (recurring plans coming soon)", "Activates immediately on confirmation; receipt and invoice by email"] },
    ],
  },
  {
    id: "team",
    name: "Team",
    pricePaise: null,
    priceLabel: "Team",
    period: "per organization",
    limits: null,
    usageLine: "Shared team workspace, central billing & admin controls",
    tagline: "Collaborative Logic Super Intelligence for growing engineering and operations teams.",
    features: [
      "Shared Projects, Knowledge Files & custom assistants",
      "Centralized team billing & role-based access controls",
      "Scoped lsi_live_ API keys via Logic Console",
      "Priority support from Logic Intelligence Technologies",
    ],
    specs: [
      { title: "Collaboration", items: ["Shared workspaces and project instructions", "Centralized seat & billing management"] },
      { title: "API & Governance", items: ["Logic Console access with scoped lsi_live_ keys", "DPDP Act 2023 aligned tenant isolation"] },
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    pricePaise: null,
    priceLabel: "Custom",
    period: "priced for your organisation",
    limits: null,
    usageLine: "Custom token pools & seats agreed for your team",
    tagline: "Logic Super Intelligence deployed around your organisation's knowledge.",
    features: [
      "Custom token budgets, concurrency & team seats",
      "Private company knowledge base (Hybrid RRF + CRAG) connected",
      "Formal milestone invoicing & SHA-256 verified digital agreements",
      "Dedicated point of contact at Logic Intelligence Technologies",
      "DPDP Act 2023 security, RBAC & audit-trail review",
    ],
    specs: [
      { title: "Usage", items: ["Organisational token allowances & multi-seat provisioning", "Exportable telemetry and department usage reporting"] },
      { title: "Knowledge and integrations", items: ["Private internal SOPs, PDFs and catalogs indexed securely", "Custom connectors, webhooks & APIs scoped in your agreement"] },
      { title: "Security and support", items: ["DPDP data-handling review and fail-closed access scoping", "Dedicated Logic Intelligence Technologies technical lead", "Live onboarding and training for your team"] },
      { title: "Billing", items: ["Formal invoice billing", "Annual or monthly commercial terms"] },
    ],
  },
];

export const PAID_LOGIC_PLANS = LOGIC_PLANS.filter((p) => p.pricePaise !== null) as (LogicPlan & { pricePaise: number })[];

export function logicPlan(id: string | null | undefined): LogicPlan {
  return LOGIC_PLANS.find((p) => p.id === id) ?? LOGIC_PLANS[0];
}

/** Limits for Logic Intelligence Technologies clients without a paid plan (a paid order or an active engagement). */
export const CLIENT_LIMITS: LogicLimits = LOGIC_PLANS[1].limits!;
