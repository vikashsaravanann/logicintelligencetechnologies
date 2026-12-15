import "server-only";
import type { User } from "@supabase/supabase-js";
import { createServerClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { MASTER_COMPANY_KNOWLEDGE } from "@/lib/ai/company-knowledge";
import { COMPANY } from "@/config/company";
import { DEFAULT_SETTINGS, LOGIC_AI, LANGUAGES, type ByokProviderId, type UserSettings } from "@/config/logic-ai";
import { decryptSecret } from "./crypto";
import { buildLlmsDoc, type LlmsDoc } from "@/lib/seo/llms";

// The generated Database type does not include the new Logic Super Intelligence tables yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const db = supabaseAdmin as any;

/** The signed-in, email-verified user for this request, or null. */
export async function getSignedInUser(): Promise<User | null> {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || user.is_anonymous || !user.email_confirmed_at) return null;
  return user;
}

function merge<T extends object>(base: T, value: unknown): T {
  return value && typeof value === "object" ? { ...base, ...(value as Partial<T>) } : base;
}

export async function loadSettings(userId: string): Promise<UserSettings> {
  const { data } = await db.from("user_settings").select("*").eq("user_id", userId).maybeSingle();
  if (!data) return DEFAULT_SETTINGS;
  return {
    language: LANGUAGES.some((l) => l.id === data.language) ? data.language : "en",
    save_history: data.save_history !== false,
    appearance: merge(DEFAULT_SETTINGS.appearance, data.appearance),
    ai_profile: merge(DEFAULT_SETTINGS.ai_profile, data.ai_profile),
    capabilities: merge(DEFAULT_SETTINGS.capabilities, data.capabilities),
    notifications: merge(DEFAULT_SETTINGS.notifications, data.notifications),
    wellbeing: merge(DEFAULT_SETTINGS.wellbeing, data.wellbeing),
    code_prefs: merge(DEFAULT_SETTINGS.code_prefs, data.code_prefs),
  };
}

function exactIlike(v: string): string {
  return v.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** Paying clients (a paid order or an engagement) get the higher daily limit. */
export async function dailyLimitFor(user: User): Promise<{ limit: number; tier: "account" | "client" }> {
  const email = exactIlike((user.email ?? "").trim().toLowerCase());
  if (email) {
    const [{ count: paid }, { count: engagements }] = await Promise.all([
      db.from("payment_orders").select("id", { count: "exact", head: true }).ilike("customer_email", email).in("status", ["paid", "fulfilled"]),
      db.from("client_engagements").select("id", { count: "exact", head: true }).ilike("contact_email", email),
    ]);
    if ((paid ?? 0) > 0 || (engagements ?? 0) > 0) return { limit: LOGIC_AI.clientDailyLimit, tier: "client" };
  }
  return { limit: LOGIC_AI.dailyLimit, tier: "account" };
}

export function todayIST(): string {
  return new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

export async function usageToday(userId: string): Promise<{ messages: number; byok: number }> {
  const { data } = await db.from("logic_usage_daily").select("messages, byok_messages").eq("user_id", userId).eq("day", todayIST()).maybeSingle();
  return { messages: data?.messages ?? 0, byok: data?.byok_messages ?? 0 };
}

export async function getProviderKey(userId: string, provider: ByokProviderId): Promise<string | null> {
  const { data } = await db.from("user_provider_keys").select("ciphertext").eq("user_id", userId).eq("provider", provider).maybeSingle();
  if (!data?.ciphertext) return null;
  return decryptSecret(data.ciphertext, userId);
}

const LANGUAGE_RULE: Record<string, string> = {
  en: "Reply in clear English.",
  ta: "Reply in Tamil (தமிழ்) script unless the user writes in another language. Keep technical terms in English where natural.",
  hi: "Reply in Hindi (हिन्दी) in Devanagari script unless the user writes in another language. Keep technical terms in English where natural.",
};

/** System prompt: Logic Super Intelligence identity, the user's preferences, and optional company knowledge. */
export const LOGIC_MODEL_NAME = "Logic Opus 0.1";

/** Topic → website knowledge file (the same files served at /llms/*.md). */
const TOPIC_DOCS: Array<[RegExp, LlmsDoc]> = [
  [/pric|cost|fee|rate|budget|quote|quotation|usd|inr|₹|\$|rupee|dollar|maintenance|plan|package|cheap|expens|how much/i, "pricing"],
  [/service|website|app|chatbot|agent|seo|design|develop|build|ecommerce|e-commerce|crm|erp|automation|voice agent|cloud|security|marketing/i, "services"],
  [/product|logic voice|groundline|health ?care|campus drivers|hospital|clinic/i, "products"],
  [/career|job|role|hiring|hire|intern|vacanc|apply|salary|position|team/i, "careers"],
  [/partner|csc|coimbatore startup|community/i, "partners"],
  [/founder|vikash|ceo|who (runs|started|founded)|owner/i, "founder"],
  [/company|about|lit\b|address|contact|email|phone|location|registered|gst|policy|refund|privacy|terms/i, "company"],
];

/** Up to three website knowledge files that match the question, plus the FAQ. */
export function siteKnowledgeFor(question: string): string {
  const picked = new Set<LlmsDoc>();
  for (const [re, doc] of TOPIC_DOCS) if (re.test(question) && picked.size < 3) picked.add(doc);
  if (picked.size === 0) picked.add("company");
  picked.add("faq");
  return [...picked].map((d) => buildLlmsDoc(d)).join("\n\n");
}

/** Exact reply for anything outside Logic Intelligence Technologies' scope (current phase). */
export const OUT_OF_SCOPE_REPLY =
  "This capability has not been activated yet. Right now, Logic Super Intelligence is focused on helping you with Logic Intelligence Technologies' services, products, pricing, and projects—we will be activating broader capabilities very soon.";

/**
 * System prompt for Logic Super Intelligence. `knowledge` is the public,
 * website-wide company knowledge (plus passages retrieved for this question);
 * it never contains private client, staff or admin records.
 */
export function buildSystemPrompt(settings: UserSettings, displayName: string, knowledge = ""): string {
  const p = settings.ai_profile;
  const c = settings.code_prefs;
  const lines = [
    `You are Logic Super Intelligence (short form: SI; model: ${LOGIC_MODEL_NAME}), the assistant built by ${COMPANY.displayName} (${COMPANY.websiteUrl}). Be accurate, warm and concise. Use Markdown: short headings when useful, **bold** key facts, bullet lists and fenced code blocks with a language tag.`,
    [
      "SCOPE (current phase): you help only with Logic Intelligence Technologies — its services and their specifications, pricing (INR and USD) and maintenance plans, products (Logic Voice, Groundline, Health Care, Campus Drivers), partners (CSC Circle), case studies, blog articles, industries, careers and open roles, the founder, contact and the ₹49 consultation, legal policies, and the user's own LIT projects, invoices, bookings and tickets.",
      "Greetings, thanks and short questions about yourself are fine. Questions that use technology terms to ask about LIT's work (for example \"what is an AI agent and can you build one?\") are in scope.",
      `For any other topic (general knowledge, other companies, news, homework, coding help unrelated to an LIT project, and so on) reply with exactly this text and nothing else:\n"${OUT_OF_SCOPE_REPLY}"`,
    ].join("\n"),
    "Answer company questions only from the verified knowledge below and point to the right page on the website (full https URL). If the knowledge does not cover something, say you don't have that detail and suggest the contact page or a ₹49 consultation. Never invent prices, clients, statistics, timelines or features. Never describe private data about other users, staff or internal admin records.",
    "Never claim to take actions outside this chat (you cannot send emails, make payments or change records).",
    "AI output is not legal, medical or financial advice; say so briefly when a question needs a professional.",
    LANGUAGE_RULE[settings.language] ?? LANGUAGE_RULE.en,
  ];
  const name = p.callMe.trim() || displayName.trim();
  if (name) lines.push(`Address the user as ${name.slice(0, 60)}.`);
  if (p.role.trim()) lines.push(`About the user's work: ${p.role.trim().slice(0, 300)}`);
  if (p.instructions.trim()) lines.push(`The user's own instructions (follow unless they conflict with the scope, safety or the rules above):\n${p.instructions.trim().slice(0, LOGIC_AI.customInstructionsMax)}`);
  if (!settings.capabilities.tables) lines.push("Do not use Markdown tables; use lists instead.");
  const codeRules = [
    c.languages.trim() ? `Preferred programming languages: ${c.languages.trim().slice(0, 120)}.` : "",
    c.depth === "brief" ? "Keep code explanations brief." : c.depth === "detailed" ? "Explain code in detail, step by step." : "",
    c.comments ? "Include helpful comments in code." : "Keep code free of comments unless asked.",
  ].filter(Boolean);
  lines.push(codeRules.join(" "));
  lines.push(`VERIFIED COMPANY KNOWLEDGE:\n${MASTER_COMPANY_KNOWLEDGE}${knowledge ? `\n\n${knowledge}` : ""}`);
  return lines.join("\n\n");
}
