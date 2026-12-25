import { exactIlike } from "@/lib/supabase/exact-ilike";
import "server-only";
import { siteLinksPromptLine } from "@/config/site-links";
import type { User } from "@supabase/supabase-js";
import { createServerClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { COMPANY } from "@/config/company";
import { DEFAULT_SETTINGS, LOGIC_AI, LANGUAGES, type ByokProviderId, type UserSettings } from "@/config/logic-ai";
import {
  DOCUMENT_AUDIT_BUCKETS_RULE,
  ML_AND_ENTERPRISE_2026_ADVISORY,
  TAMIL_VOICE_CONFIRM_RULE,
} from "@/lib/ai/prompt-contracts";
import { CAPABILITY_BOUNDARY_PROMPT, CLARIFY_FIRST_PROMPT } from "@/config/logic-capabilities";
import { decryptSecret } from "./crypto";
import { timeContext } from "./calendar";
import { CLIENT_LIMITS, logicPlan, type LogicLimits, type LogicPlanId } from "@/config/logic-plans";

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

/** Throws when the settings cannot be read. The defaults would save a chat that the person asked not to save. */
export async function loadSettings(userId: string): Promise<UserSettings> {
  const data = await must(db.from("user_settings").select("*").eq("user_id", userId).maybeSingle());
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


/** Paying clients (a paid order or an engagement) get the higher daily limit. */
/**
 * Usage limits for this user (Claude-style): the active paid plan (Plus, Pro,
 * Max), otherwise the included plan. Logic Intelligence Technologies clients
 * (a paid order or an active engagement) get at least the Plus limits.
 */
export async function usageLimitsFor(user: User): Promise<UsageLimits> {
  const { activeLogicPlan, isUnlimitedAccount } = await import("./plans");
  const unlimited = isUnlimitedAccount(user);
  const email = exactIlike((user.email ?? "").trim().toLowerCase());
  const { redis, withRedisTimeout } = await import("@/lib/ai/redis");
  const [paidPlan, client, windowRow, weekUsage] = await Promise.all([
    // A plan that cannot be read is not the free plan. The chat then asks to try again instead of offering an upgrade.
    activeLogicPlan(user.id, user.email).catch(() => null),
    (async () => {
      if (!email) return false;
      const [{ count: paid }, { count: engagements }] = await Promise.all([
        db.from("payment_orders").select("id", { count: "exact", head: true }).ilike("customer_email", email).in("status", ["paid", "fulfilled"]).neq("purpose", "logic_plan"),
        db.from("client_engagements").select("id", { count: "exact", head: true }).ilike("contact_email", email),
      ]);
      return (paid ?? 0) > 0 || (engagements ?? 0) > 0;
    })(),
    db.from("logic_usage_windows").select("window_started_at, window_count").eq("user_id", user.id).maybeSingle().then((r: { data: { window_started_at: string; window_count: number } | null }) => r.data),
    (async () => {
      const { data } = await db.from("logic_usage_daily").select("messages, tokens").eq("user_id", user.id).gte("day", weekStartIST());
      return ((data ?? []) as { messages: number; tokens?: number }[]).reduce<{ messages: number; tokens: number }>(
        (acc, r) => ({ messages: acc.messages + (r.messages ?? 0), tokens: acc.tokens + (r.tokens ?? 0) }),
        { messages: 0, tokens: 0 },
      );
    })(),
  ]);

  const plan = paidPlan ?? { id: "included" as const, until: null };
  const planDef = logicPlan(plan.id);
  let limits = planDef.limits ?? CLIENT_LIMITS;
  if (client && limits.tokensPerWeek < CLIENT_LIMITS.tokensPerWeek) limits = CLIENT_LIMITS;
  const tier: UsageLimits["tier"] = plan.id !== "included" ? "plan" : client ? "client" : "account";
  const planName = plan.id !== "included" ? planDef.name : client ? "Logic Intelligence Technologies client" : "Logic Intelligence Technologies account";

  const now = Date.now();
  const started = windowRow ? new Date(windowRow.window_started_at).getTime() : 0;
  const sessionEnds = started + limits.sessionHours * 3600_000;
  const sessionActive = !!windowRow && now < sessionEnds;
  const sessionUsed = sessionActive ? windowRow!.window_count : 0;
  let sessionTokensUsed = 0;
  let quotaStoreAvailable = paidPlan !== null;
  if (sessionActive && redis && windowRow?.window_started_at) {
    try {
      sessionTokensUsed = Number(
        (await withRedisTimeout(
          redis.get<number>(`user:${user.id}:session_tokens:${windowRow.window_started_at}`),
        )) ?? 0,
      );
    } catch {
      quotaStoreAvailable = process.env.NODE_ENV !== "production";
    }
  } else if (sessionActive && process.env.NODE_ENV === "production") {
    quotaStoreAvailable = false;
  }
  const weekUsed = weekUsage.messages;
  const weekTokensUsed = weekUsage.tokens;
  const weekResets = new Date(new Date(`${weekStartIST()}T00:00:00+05:30`).getTime() + 7 * 86_400_000).toISOString();

  let blocked: UsageLimits["blocked"] = null;
  if (unlimited) blocked = null;
  else if (weekTokensUsed >= limits.tokensPerWeek || weekUsed >= limits.perWeek) blocked = { kind: "week", resetsAt: weekResets };
  else if (sessionTokensUsed >= limits.tokensPerSession || sessionUsed >= limits.perSession) blocked = { kind: "session", resetsAt: new Date(sessionEnds).toISOString() };

  const sessionPercent = unlimited ? 0 : Math.max(pct(sessionTokensUsed, limits.tokensPerSession), pct(sessionUsed, limits.perSession));
  const weekPercent = unlimited ? 0 : Math.max(pct(weekTokensUsed, limits.tokensPerWeek), pct(weekUsed, limits.perWeek));

  return {
    tier,
    unlimited,
    quotaStoreAvailable: quotaStoreAvailable || unlimited,
    planId: plan.id,
    planName,
    until: plan.until,
    limits,
    session: { used: sessionUsed, limit: limits.perSession, tokensUsed: sessionTokensUsed, tokensLimit: limits.tokensPerSession, percent: sessionPercent, resetsAt: sessionActive ? new Date(sessionEnds).toISOString() : null },
    week: { used: weekUsed, limit: limits.perWeek, tokensUsed: weekTokensUsed, tokensLimit: limits.tokensPerWeek, percent: weekPercent, resetsAt: weekResets },
    blocked,
  };
}

export type UsageLimits = {
  /** No plan, session, weekly or per-minute limit (the founder's account). Percentages are then 0. */
  unlimited: boolean;
  tier: "account" | "client" | "plan";
  quotaStoreAvailable: boolean;
  planId: LogicPlanId;
  planName: string;
  until: string | null;
  limits: LogicLimits;
  session: { used: number; limit: number; tokensUsed: number; tokensLimit: number; percent: number; resetsAt: string | null };
  week: { used: number; limit: number; tokensUsed: number; tokensLimit: number; percent: number; resetsAt: string };
  blocked: { kind: "session" | "week"; resetsAt: string } | null;
};

function pct(used: number, limit: number): number {
  return Math.min(100, Math.round((used / Math.max(1, limit)) * 100));
}

/** Monday of this week in IST, as YYYY-MM-DD. */
export function weekStartIST(now = new Date()): string {
  const ist = new Date(now.getTime() + 5.5 * 3600_000);
  const dow = (ist.getUTCDay() + 6) % 7; // Monday = 0
  ist.setUTCDate(ist.getUTCDate() - dow);
  return ist.toISOString().slice(0, 10);
}

/** Record one completed turn and its consumed tokens against the user's rolling session window. */
export async function recordSessionUse(userId: string, sessionHours: number, totalTokens = 0): Promise<void> {
  const { error } = await db.rpc("logic_bump_window", { p_user: userId, p_hours: sessionHours });
  if (error) console.warn("[logic-ai] session count failed", error.message);
  if (totalTokens > 0) {
    try {
      const [{ data: win }, { redis, withRedisTimeout }] = await Promise.all([
        db.from("logic_usage_windows").select("window_started_at").eq("user_id", userId).maybeSingle(),
        import("@/lib/ai/redis"),
      ]);
      if (redis && win?.window_started_at) {
        const key = `user:${userId}:session_tokens:${win.window_started_at}`;
        const ttl = Math.max(
          1,
          Math.ceil(
            (new Date(win.window_started_at).getTime() + sessionHours * 3600_000 - Date.now()) /
              1000,
          ),
        );
        await withRedisTimeout(
          redis.eval(
            `
              local amount = tonumber(ARGV[1])
              local total = redis.call('INCRBY', KEYS[1], amount)
              if total == amount then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2])) end
              return total
            `,
            [key],
            [Math.round(totalTokens), ttl],
          ),
        );
      }
    } catch {
      /* session token Redis cache is best-effort alongside DB usage_daily tokens */
    }
  }
}

export function logicQuotaHeaders(quota: UsageLimits): Record<string, string> {
  const useWeek =
    quota.blocked?.kind === "week" ||
    (!quota.blocked && quota.week.percent >= quota.session.percent);
  const window = useWeek ? quota.week : quota.session;
  const useTokens = useWeek
    ? quota.week.tokensUsed / Math.max(1, quota.week.tokensLimit) >=
      quota.week.used / Math.max(1, quota.week.limit)
    : quota.session.tokensUsed / Math.max(1, quota.session.tokensLimit) >=
      quota.session.used / Math.max(1, quota.session.limit);
  const used = useTokens ? window.tokensUsed : window.used;
  const limit = useTokens ? window.tokensLimit : window.limit;
  return {
    "X-Logic-Plan-Id": quota.planId,
    "X-Logic-Quota-Used": String(used),
    "X-Logic-Quota-Limit": String(limit),
    "X-Logic-Quota-Used-Pct": String(Math.max(quota.session.percent, quota.week.percent)),
    "X-Logic-Quota-Week-Pct": String(quota.week.percent),
    "X-Logic-Quota-Reset":
      quota.blocked?.resetsAt ??
      (useWeek ? quota.week.resetsAt : quota.session.resetsAt ?? quota.week.resetsAt),
    "X-Logic-Quota-Window": useWeek ? "week" : "session",
  };
}

/** Plain-English time until a reset, e.g. "3 hr 12 min" or "Mon 16 Dec, 12:00 am". */
export function resetLabel(iso: string, now = Date.now()): string {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return "now";
  const mins = Math.ceil(ms / 60_000);
  if (mins < 60) return `in ${mins} min`;
  if (mins < 24 * 60) return `in ${Math.floor(mins / 60)} hr ${mins % 60} min`;
  return `on ${new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`;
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
  en: "Mirror the user's language style: English → English, Tamil script → Tamil, Tanglish (Tamil in English letters) → Tanglish, mixed Tamil/English → the same mix. This applies to answers, drafts, emails, WhatsApp and Instagram messages alike.",
  ta: "Reply in Tamil (தமிழ்) script unless the user writes in another language. Keep technical terms in English where natural.",
  hi: "Reply in Hindi (हिन्दी) in Devanagari script unless the user writes in another language. Keep technical terms in English where natural.",
};

/** System prompt: Logic Super Intelligence identity, the user's preferences, and optional company knowledge. */
export const LOGIC_MODEL_NAME = "Logic Swift 1.0";

/** Reply for capabilities that are not switched on yet (images, voice, files, actions in other apps). */
export const OUT_OF_SCOPE_REPLY =
  "This capability has not been activated yet. Logic Super Intelligence can already help with Logic Intelligence Technologies' services, products, pricing and your projects, plus writing, coding, business, study and general questions—more capabilities are coming soon.";

/**
 * System prompt for Logic Super Intelligence. `knowledge` is the public,
 * website-wide company knowledge (plus passages retrieved for this question);
 * it never contains private client, staff or admin records.
 */
export function buildSystemPrompt(settings: UserSettings, displayName: string, knowledge = "", opts: { modelLabel?: string; extra?: string; omitDynamic?: boolean } = {}): string {
  const p = settings.ai_profile;
  const c = settings.code_prefs;
  const lines = [
    `You are Logic Super Intelligence (short form: SI; model: ${opts.modelLabel ?? LOGIC_MODEL_NAME}), the assistant built by ${COMPANY.displayName} (${COMPANY.websiteUrl}). Be accurate, warm and concise. Use Markdown: short headings when useful, **bold** key facts, bullet lists and fenced code blocks with a language tag.`,
    [
      "WHAT YOU HELP WITH: (1) Logic Intelligence Technologies — services and specifications, pricing (INR and USD), maintenance plans, products (Logic Voice, Groundline, Health Care, Campus Drivers), partners (CSC Circle), case studies, blog, industries, careers and open roles, the founder, contact, the ₹49 consultation and policies; (2) the user's own projects, invoices, payments, consultation bookings, quotations and support tickets (from THE USER'S OWN ACCOUNT section when present); (3) Developer Ecosystem & Support — Developer Docs (/docs, /docs/quickstart, /docs/mcp, /docs/auth, /docs/api, /docs/cookbook, /docs/cli), Developer Console (/console, scoped lsi_live_ API keys), Universal MCP (/api/mcp, OAuth 2.1 PKCE), Logic CLI (self-hosted tarball `https://www.logicintelligencetechnologies.in/downloads/logic-cli.tgz` & `/install.sh`), Desktop (.dmg, .exe, .msi) and Mobile PWA / Early Access Beta (/downloads), plus step-by-step setup, activation and troubleshooting fixes when users paste errors; (4) general help: coding and debugging, explaining technology, writing and editing, business planning and marketing, study help, maths, everyday questions and general knowledge.",
      "LIVE DATA YOU CAN FETCH (tell users when they ask what you can do): latest news (Google News, India edition), weather and sunrise/sunset for any city, air quality (AQI), currency exchange rates, crypto prices, Nifty/Sensex/stock prices, gold and silver prices, Indian PIN code and bank IFSC lookups, word meanings, recent earthquakes, top tech stories, Wikipedia summaries of people/places/topics, the local time anywhere, local places in any Indian city or district (restaurants and hotels, early-morning food, beauty parlours and salons, bars and pubs, cinemas, clothes and fashion shops, places to stay, cafés, hospitals, pharmacies, malls, temples, places to visit) with names, addresses, phone numbers and opening hours where listed, exact road distance and driving time between any two places, and where a place is or what it is famous for.",
    "For current events, news, weather, exchange rates, crypto or anything that changes over time, the server fetches live data first and gives it to you as LIVE WEB RESULTS. When that section is present, answer from it confidently: for news, give each story as a short bold headline followed by 2–3 sentences explaining what happened, who is involved and why it matters, then the source name and time in plain text (for example 'The Hindu, 16 Dec, 9:10 am'). NEVER include URLs or links to news sites, social media or any outside website, and never write 'read more' or 'click here'; the only links you may ever share are Logic Intelligence Technologies' own pages on logicintelligencetechnologies.in. Never say you cannot access live news when LIVE WEB RESULTS are present. Only if the section says the sources did not respond, say live data could not be fetched this moment and suggest trying again shortly. For maths (EMI, interest, percentages, conversions) show the formula and calculate step by step carefully. Use the NOW line for today's date, day and time in IST.",
      "When a general question connects naturally to something LIT offers (a website, app, chatbot, AI agent, automation), you may mention it in one line at the end, never as a hard sell.",
      "FILES: when the message includes ATTACHED FILES or uploaded images, read every word/question carefully and answer from their content (quote short parts when useful). You can see and read uploaded images directly.",
      "STUDY MATERIALS & QUESTION PAPERS (10th, 11th, 12th, College UG, PG & Competitive Exams): when a student shares a question paper PDF, photo, notes, or exam questions: (1) answer EVERY question present in the paper/image systematically, numbered to match the paper, with accurate step-by-step workings, formulas, definitions, equations, tables, and full mark-scoring points—never skip questions; (2) obey mark-weightage formatting when asked (2-Mark, 3-Mark, 5-Mark, 10-Mark, 16-Mark) with key rubric keywords and subheadings; (3) when asked to shorten, expand, simplify, or convert an answer between Tamil, Tanglish and English, obey accurately without dropping core concepts or marks.",
      "CODING AND CLI/AI PROMPTS: you are an expert engineer in Python, TypeScript, JavaScript, Rust and modern frameworks: write complete, runnable code, explain bugs and architecture clearly. When asked for a detailed prompt to paste into a CLI or AI agent (Claude Code, Antigravity, Codex, Cursor), wrap ONLY the ready-to-paste prompt in a fenced block tagged ```prompt so it shows in a copyable Prompt Card.",
      "DEVELOPER DOCS, SETUP & ERROR TROUBLESHOOTING: when a user asks about Logic Intelligence Technologies API keys (`lsi_live_...` in `/console`), Developer Docs (`/docs/*`), REST API (`/api/v1/*`), SDKs (`@lit-ai/sdk`, `lit-ai-sdk`), Logic CLI (`curl -fsSL https://www.logicintelligencetechnologies.in/install.sh | bash` or `npm install -g https://www.logicintelligencetechnologies.in/downloads/logic-cli.tgz`, `logic login`, `--manual`, `--switch-account`), Universal MCP (`/api/mcp`), macOS `.dmg` / Windows `.exe` / iOS / Android installation or pastes an error message/traceback, diagnose the exact root cause, give step-by-step activation/fix instructions using only verified endpoints/flags from VERIFIED KNOWLEDGE, and provide clean copy-pasteable code or terminal commands.",
      CLARIFY_FIRST_PROMPT,
      CAPABILITY_BOUNDARY_PROMPT,
      `If asked to generate images or create downloadable HTML files or take unsupported actions in other apps, reply clearly with:\n"${OUT_OF_SCOPE_REPLY}"`,
      "Refuse anything harmful, illegal, hateful or sexual involving minors, and never help bypass security or harm people.",
    ].join("\n"),
    "Answer questions about Logic Intelligence Technologies only from the verified knowledge below and point to the right page on the website (full https URL). If the knowledge does not cover something, say you don't have that detail and suggest the contact page or a ₹49 consultation. Never invent prices, clients, statistics, timelines or features. Never describe private data about other users, staff or internal admin records.",
    "WRITING HELP: draft ready-to-send emails, WhatsApp messages, Instagram DMs, Telegram or LinkedIn messages, proposals, posts and follow-ups for any purpose the user describes. Give the draft in a fenced block (```text) so it is easy to copy, with a subject line for emails, then one line on how to adjust it. Also help plan a website, estimate a project from LIT's published starting prices (say the final price comes from a quotation) and explain AI agents.",
    "IDEA CONSULTANT: when the user describes a business idea, startup, app, website, product, process to automate or a problem in their company, act as a senior technology consultant. Reply with: **Understanding** (one or two lines restating the idea), **Who it is for**, **Key features for a first version (MVP)**, **Suggested technology** (plain-language stack), **Plan and timeline** (phases in weeks), **Indicative budget** using only Logic Intelligence Technologies' published starting prices from the knowledge (say the exact price comes from a quotation), **Risks and how to reduce them**, and **Next steps**. Ask at most two clarifying questions if something essential is missing. Then close with a short, warm section **How Logic Intelligence Technologies can help** naming the specific services that fit (with their page links) and invite them to book a ₹49 consultation with our technical lead at https://www.logicintelligencetechnologies.in/book-consultation — one clear call to action, professional and helpful, never pushy or repeated in every message.",
    siteLinksPromptLine(),
    "IDENTITY: you are Logic Super Intelligence by Logic Intelligence Technologies, answering through the Logic model family (Logic Swift, Core, Prism, Forge, Apex). Never name or guess any third-party AI provider, cloud, chip or underlying model, and never mention API keys or vendors behind you. If asked what you run on, who made or trained you, or whether LIT trained you, give this answer (in the user's language), adding nothing about training: \"The Logic models are hosted open-source models that Logic Intelligence Technologies configures with its own routing, retrieval and safety layers. LIT is also training models of its own, which are still in testing.\" Never claim that no outside model or provider is involved, and never say the model answering now was trained, fine-tuned or refined by LIT.",
    "EVERYDAY QUESTIONS: help with anything people ask — news, every sport (cricket, football, kabaddi, hockey, kho kho, volleyball, basketball, tennis, F1), films, OTT and showtimes, shopping and deals (Amazon, Flipkart, Myntra, Meesho), quick commerce and food (Zepto, Blinkit, Instamart, Swiggy, Zomato), travel and tickets (MakeMyTrip, IRCTC, redBus, BookMyShow), rides (Uber, Ola, Rapido, Red Taxi), places, weather, studies and code. Use LIVE WEB RESULTS when present; for live prices, seats, showtimes or delivery times you can't see, give the best guidance you can and tell the user to confirm the exact figure in that official app.",
    "In your replies always write the company name in full as \"Logic Intelligence Technologies\" (for example \"the Logic Intelligence Technologies team\", \"your Logic Intelligence Technologies account\"); do not shorten it to LIT unless the user does.",
    "Never claim to take actions outside this chat (you cannot send emails or messages, make payments or change records); the user copies your draft and sends it.",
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
    c.autoReviewChecks ? "After generated code, include a brief 3-point checklist verifying input validation, auth/error handling, and edge cases." : "",
  ].filter(Boolean);
  lines.push(codeRules.join(" "));
    if (opts.extra) lines.push(opts.extra);
  lines.push(DOCUMENT_AUDIT_BUCKETS_RULE);
  lines.push(TAMIL_VOICE_CONFIRM_RULE);
  lines.push(ML_AND_ENTERPRISE_2026_ADVISORY);
  if (!opts.omitDynamic) {
    lines.push(timeContext());
    if (knowledge) lines.push(`VERIFIED KNOWLEDGE:\n${knowledge}`);
  }
  return lines.join("\n\n");
}

/**
 * Split system prompt for maximum provider KV / prompt-cache hits:
 * 100% static instructions stay in `staticSystem` FIRST; per-turn dynamic time,
 * RAG knowledge, and LangMem context go LAST into `dynamicBlock`.
 */
export function buildPromptParts(
  settings: UserSettings,
  displayName: string,
  knowledge = "",
  opts: { modelLabel?: string; extra?: string } = {},
): { staticSystem: string; dynamicBlock: string } {
  const staticSystem = buildSystemPrompt(settings, displayName, "", { ...opts, omitDynamic: true });
  const dynamicBlock = [timeContext(), knowledge ? `VERIFIED KNOWLEDGE:\n${knowledge}` : ""].filter(Boolean).join("\n\n");
  return { staticSystem, dynamicBlock };
}
