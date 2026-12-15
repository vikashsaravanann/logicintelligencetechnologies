/**
 * Logic Super Intelligence plans. Prices are in INR, charged monthly through
 * Cashfree (one payment covers 30 days; renew from the Plans page).
 * Enterprise is priced per organisation through the contact form.
 */
export type LogicPlanId = "included" | "plus" | "pro" | "max" | "enterprise";

export type LogicPlan = {
  id: LogicPlanId;
  name: string;
  /** Price per 30 days in paise. null = not sold online (included or by quote). */
  pricePaise: number | null;
  priceLabel: string;
  period: string;
  /** Messages a day. null = agreed per organisation. */
  messagesPerDay: number | null;
  tagline: string;
  features: string[];
  highlight?: boolean;
};

export const LOGIC_PLANS: LogicPlan[] = [
  {
    id: "included",
    name: "Logic Intelligence Technologies account",
    pricePaise: null,
    priceLabel: "Included",
    period: "with every LIT account",
    messagesPerDay: 30,
    tagline: "For trying Logic Super Intelligence on your LIT questions.",
    features: ["30 messages a day", "Answers about LIT services, prices, products and careers", "Your bookings, invoices, projects and tickets", "Chat history and projects"],
  },
  {
    id: "plus",
    name: "Plus",
    pricePaise: 49_900,
    priceLabel: "₹499",
    period: "per month",
    messagesPerDay: 100,
    tagline: "More messages for regular planning and writing.",
    features: ["100 messages a day", "Everything in your LIT account", "Email, WhatsApp and Instagram DM drafts", "Project folders for your chats"],
  },
  {
    id: "pro",
    name: "Pro",
    pricePaise: 109_900,
    priceLabel: "₹1,099",
    period: "per month",
    messagesPerDay: 300,
    tagline: "For founders and teams planning projects every day.",
    features: ["300 messages a day", "Everything in Plus", "Longer conversations kept in context", "Priority replies when traffic is high"],
    highlight: true,
  },
  {
    id: "max",
    name: "Max",
    pricePaise: 499_900,
    priceLabel: "₹4,999",
    period: "per month",
    messagesPerDay: 1500,
    tagline: "The highest daily limit for heavy users.",
    features: ["1,500 messages a day", "Everything in Pro", "Early access to new capabilities and plugins", "Priority support from the LIT team"],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    pricePaise: null,
    priceLabel: "Custom",
    period: "priced for your organisation",
    messagesPerDay: null,
    tagline: "For companies that want Logic Super Intelligence for their whole team.",
    features: ["Limits and seats agreed with you", "Your company knowledge connected", "Invoice billing and agreement", "A named contact at LIT"],
  },
];

export const PAID_LOGIC_PLANS = LOGIC_PLANS.filter((p) => p.pricePaise !== null) as (LogicPlan & { pricePaise: number })[];

export function logicPlan(id: string | null | undefined): LogicPlan {
  return LOGIC_PLANS.find((p) => p.id === id) ?? LOGIC_PLANS[0];
}
