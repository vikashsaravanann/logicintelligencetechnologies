import "server-only";
import type { User } from "@supabase/supabase-js";
import { createServerClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { MASTER_COMPANY_KNOWLEDGE } from "@/lib/ai/company-knowledge";
import { COMPANY } from "@/config/company";
import { DEFAULT_SETTINGS, LOGIC_AI, LANGUAGES, type ByokProviderId, type UserSettings } from "@/config/logic-ai";
import { decryptSecret } from "./crypto";

// The generated Database type does not include the new Logic AI tables yet.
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

/** System prompt: Logic AI identity, the user's preferences, and optional company knowledge. */
export function buildSystemPrompt(settings: UserSettings, displayName: string): string {
  const p = settings.ai_profile;
  const c = settings.code_prefs;
  const lines = [
    `You are Logic AI, the assistant built by ${COMPANY.displayName} (${COMPANY.websiteUrl}). Be accurate, warm and concise. Use Markdown: short headings when useful, **bold** key facts, bullet lists and fenced code blocks with a language tag.`,
    "Never claim to take actions outside this chat (you cannot send emails, make payments or change records). If you are unsure, say so. Do not invent prices, clients or statistics.",
    "AI output is not legal, medical or financial advice; say so briefly when a question needs a professional.",
    LANGUAGE_RULE[settings.language] ?? LANGUAGE_RULE.en,
  ];
  const name = p.callMe.trim() || displayName.trim();
  if (name) lines.push(`Address the user as ${name.slice(0, 60)}.`);
  if (p.role.trim()) lines.push(`About the user's work: ${p.role.trim().slice(0, 300)}`);
  if (p.instructions.trim()) lines.push(`The user's own instructions (follow unless they conflict with safety or the rules above):\n${p.instructions.trim().slice(0, LOGIC_AI.customInstructionsMax)}`);
  if (!settings.capabilities.tables) lines.push("Do not use Markdown tables; use lists instead.");
  const codeRules = [
    c.languages.trim() ? `Preferred programming languages: ${c.languages.trim().slice(0, 120)}.` : "",
    c.depth === "brief" ? "Keep code explanations brief." : c.depth === "detailed" ? "Explain code in detail, step by step." : "",
    c.comments ? "Include helpful comments in code." : "Keep code free of comments unless asked.",
  ].filter(Boolean);
  lines.push(codeRules.join(" "));
  if (settings.capabilities.companyKnowledge) {
    lines.push(
      `When the user asks about ${COMPANY.displayName}, its services, prices or products, answer only from this verified company knowledge and point to the right page on the website:\n${MASTER_COMPANY_KNOWLEDGE}`,
    );
  }
  return lines.join("\n\n");
}
