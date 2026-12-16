/**
 * Logic Super Intelligence plans. Prices are in INR. One Cashfree payment
 * covers 30 days (no auto-debit; renew from the Plans page). Enterprise is
 * priced per organisation through the contact form.
 *
 * Limits work like Claude's: a usage session starts with your first message
 * and resets after `sessionHours`; a weekly limit resets every Monday at
 * 12:00 am IST. Message counts stay internal; people see percentages.
 */
export type LogicPlanId = "included" | "plus" | "pro" | "max" | "enterprise";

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
  /** Short usage line, shown under the price (no raw message counts). */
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
    tagline: "Get to know Logic Super Intelligence, included with your account.",
    features: [
      "Chat with Logic Opus 0.1, Cadence 0.1 and Symphony 0.1",
      "Upload PDFs, images, DOCX and study question papers",
      "Answers about our services, prices, products and careers",
      "Your bookings, invoices, projects and tickets in one place",
      "Writing help & projects to organise your chats",
    ],
    specs: [
      { title: "Usage", items: ["Token-consumption limits reset every 12 hours", "Weekly token limit resets every Monday 12:00 am IST", "Standard reply speed"] },
      { title: "Model and knowledge", items: ["Logic Opus 0.1, Logic Cadence 0.1 & Logic Symphony 0.1", "Full Logic Intelligence Technologies knowledge: 20 services, pricing, products, partners, careers", "Today's date, time and special days (IST)", "Live web & PDF/OCR search for exams, news and current information"] },
      { title: "Features", items: ["Coding, writing, business and exam study help", "Message drafts for email, WhatsApp, Instagram DM and Telegram", "Projects with custom instructions", "Edit and copy your messages; rate replies"] },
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
    tagline: "More usage for everyday writing, planning and questions.",
    features: [
      "Everything in your Logic Intelligence Technologies account",
      "4× more weekly usage",
      "Usage session resets every 10 hours",
      "Longer chats kept in context",
      "Email receipts and tax invoices for every payment",
    ],
    specs: [
      { title: "Usage", items: ["About 4× the weekly usage of a Logic Intelligence Technologies account", "Usage session resets every 10 hours", "Weekly limit, resets every Monday 12:00 am IST", "Faster replies than the included plan when traffic is high"] },
      { title: "Model and knowledge", items: ["Logic Opus 0.1", "Full Logic Intelligence Technologies knowledge", "Live web search for news and current information", "Today's date, time and special days (IST)"] },
      { title: "Features", items: ["Everything in your account", "Longer conversations remembered within a chat", "Unlimited projects with custom instructions", "Drafts for email, WhatsApp, Instagram DM, Telegram and LinkedIn"] },
      { title: "Billing", items: ["₹499 for 30 days, paid by UPI, card or net banking via Cashfree", "No auto-debit: renew when you want", "Activates instantly after payment; receipt and invoice by email"] },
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
    tagline: "For founders and teams who plan, write and build every day.",
    features: [
      "Everything in Plus",
      "10× more weekly usage",
      "Usage session resets every 5 hours",
      "Priority replies when traffic is high",
      "Early access to new features",
    ],
    specs: [
      { title: "Usage", items: ["About 10× the weekly usage of a Logic Intelligence Technologies account", "Usage session resets every 5 hours", "Weekly limit, resets every Monday 12:00 am IST", "Priority replies when traffic is high"] },
      { title: "Model and knowledge", items: ["Logic Opus 0.1", "Full Logic Intelligence Technologies knowledge", "Live web search with sources", "Today's date, time and special days (IST)"] },
      { title: "Features", items: ["Everything in Plus", "Early access to new capabilities and plugins as they launch", "Project planning and estimates from our published starting prices", "Coding help with code blocks you can copy"] },
      { title: "Billing", items: ["₹1,099 for 30 days via Cashfree", "No auto-debit: renew when you want", "Activates instantly after payment; receipt and invoice by email"] },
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
    tagline: "The highest limits for people who use Logic Super Intelligence all day.",
    features: [
      "Everything in Pro",
      "5× more usage than Pro",
      "Highest priority when traffic is high",
      "Early access to new capabilities and plugins",
      "Priority support from the Logic Intelligence Technologies team",
    ],
    specs: [
      { title: "Usage", items: ["5× the usage of Pro (about 50× a Logic Intelligence Technologies account)", "Usage session resets every 5 hours", "Weekly limit, resets every Monday 12:00 am IST", "Highest priority when traffic is high"] },
      { title: "Model and knowledge", items: ["Logic Opus 0.1", "Full Logic Intelligence Technologies knowledge", "Live web search with sources", "Today's date, time and special days (IST)"] },
      { title: "Features", items: ["Everything in Pro", "First access to new capabilities and plugins", "Priority support tickets answered by the Logic Intelligence Technologies team"] },
      { title: "Billing", items: ["₹4,999 for 30 days via Cashfree", "No auto-debit: renew when you want", "Activates instantly after payment; receipt and invoice by email"] },
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    pricePaise: null,
    priceLabel: "Custom",
    period: "priced for your organisation",
    limits: null,
    usageLine: "Usage and seats agreed with you",
    tagline: "Logic Super Intelligence for your whole organisation.",
    features: [
      "Usage limits and seats agreed with you",
      "Your company's knowledge connected",
      "Invoice billing and a signed agreement",
      "A named contact at Logic Intelligence Technologies",
      "Security and data-handling review",
    ],
    specs: [
      { title: "Usage", items: ["Limits and number of users agreed in your agreement", "Usage reports for your organisation"] },
      { title: "Knowledge and integrations", items: ["Your company documents and FAQs connected", "Integrations with your tools, scoped in the agreement"] },
      { title: "Security and support", items: ["Data-handling and security review", "A named contact at Logic Intelligence Technologies", "Onboarding and training for your team"] },
      { title: "Billing", items: ["Invoice billing", "Annual or monthly terms"] },
    ],
  },
];

export const PAID_LOGIC_PLANS = LOGIC_PLANS.filter((p) => p.pricePaise !== null) as (LogicPlan & { pricePaise: number })[];

export function logicPlan(id: string | null | undefined): LogicPlan {
  return LOGIC_PLANS.find((p) => p.id === id) ?? LOGIC_PLANS[0];
}

/** Limits for Logic Intelligence Technologies clients without a paid plan (a paid order or an active engagement). */
export const CLIENT_LIMITS: LogicLimits = LOGIC_PLANS[1].limits!;
