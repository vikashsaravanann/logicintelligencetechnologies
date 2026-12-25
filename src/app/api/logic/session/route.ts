import { exactIlike } from "@/lib/supabase/exact-ilike";
import { NextResponse } from "next/server";
import { DEFAULT_SETTINGS } from "@/config/logic-ai";
import { db, getSignedInUser, loadSettings, usageLimitsFor } from "@/lib/logic/server";
import { getRedisCache, setRedisCache } from "@/lib/redis/cache";
import { limitByUser } from "@/lib/security/rate-limit-response";

export const dynamic = "force-dynamic";

const TTS_CACHE_KEY = "logic:tts-ready";
let orpheusState: { enabled: boolean; checkedAt: number } | null = null;

async function isNeuralTtsReady(): Promise<boolean> {
  if (orpheusState && Date.now() - orpheusState.checkedAt < 5 * 60_000) {
    return orpheusState.enabled;
  }
  const shared = await getRedisCache<{ enabled: boolean }>(TTS_CACHE_KEY).catch(() => null);
  if (shared) {
    orpheusState = { enabled: shared.enabled, checkedAt: Date.now() };
    return shared.enabled;
  }
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) {
    orpheusState = { enabled: false, checkedAt: Date.now() };
    return false;
  }
  try {
    const res = await fetch("https://api.groq.com/openai/v1/audio/speech", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "canopylabs/orpheus-v1-english", voice: "hannah", input: "Hi", response_format: "wav" }),
      signal: AbortSignal.timeout(2500),
    });
    const ok = res.ok;
    orpheusState = { enabled: ok, checkedAt: Date.now() };
    // Shared by all servers, so opening Logic does not repeat this check each time.
    await setRedisCache(TTS_CACHE_KEY, { enabled: ok }, ok ? 6 * 3600 : 15 * 60).catch(() => undefined);
    return ok;
  } catch {
    return false;
  }
}


type BriefItem = { kind: "ticket" | "invoice" | "booking" | "quotation"; label: string; href: string };

/**
 * Everything the Logic Super Intelligence screen needs on load: name, usage, models from saved
 * keys, and a short "morning brief" built only from this user's own LIT records.
 */
export async function GET() {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const limited = await limitByUser(user.id, "logic:session", 60);
  if (limited) return limited;
  const [settings, quota, keysRes, prefsRes, assistantsRes, profileRes, neuralTts] = await Promise.all([
    loadSettings(user.id).catch(() => DEFAULT_SETTINGS),
    usageLimitsFor(user),
    db.from("user_provider_keys").select("provider, models, status").eq("user_id", user.id),
    db.from("user_settings").select("prefs").eq("user_id", user.id).maybeSingle(),
    db.from("logic_assistants").select("id, name, starter, default_model").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
    db.from("profiles").select("avatar_url").eq("id", user.id).maybeSingle(),
    isNeuralTtsReady(),
  ]);
  const prefs = (prefsRes.data?.prefs ?? {}) as {
    planCelebrated?: string;
    defaultModel?: string;
    theme?: string;
    contextWindow?: string;
    memoryEnabled?: boolean;
    improveModel?: boolean;
    improveAskedAt?: string;
    appOnboardedAt?: string | null;
    voice?: { voiceName?: string; rate?: number; autoRead?: boolean; preferredLang?: string };
    browser?: { webSearchDefault?: boolean; autoExpandSources?: boolean; citationStyle?: string };
    avatar?: Record<string, unknown>;
    avatarStyle?: string;
  };

  const brief: BriefItem[] = [];
  if (settings.capabilities.morningBrief && user.email) {
    const email = exactIlike(user.email.trim().toLowerCase());
    const nowIso = new Date().toISOString();
    const [tickets, invoices, bookings, quotes] = await Promise.all([
      db.from("support_tickets").select("ticket_ref, subject, status").or(`user_id.eq.${user.id},requester_email.ilike.${email}`).not("status", "in", "(Resolved,Closed,resolved,closed)").order("created_at", { ascending: false }).limit(3),
      db.from("invoices").select("invoice_code, amount, currency, status, due_date").or(`user_id.eq.${user.id},client_email.ilike.${email}`).not("status", "in", "(Paid,Cancelled)").order("due_date", { ascending: true }).limit(2),
      db.from("bookings").select("consultation_type, slot_time, status").or(`user_id.eq.${user.id},email.ilike.${email}`).gte("slot_time", nowIso).order("slot_time", { ascending: true }).limit(1),
      db.from("quotations").select("quotation_ref, project_title, status, valid_until").ilike("contact_email", email).in("status", ["sent", "viewed"]).limit(2),
    ]);
    for (const t of tickets.data ?? []) brief.push({ kind: "ticket", label: `Support ticket ${t.ticket_ref ?? ""} is ${String(t.status).toLowerCase()}: ${t.subject}`.replace(/\s+/g, " "), href: "/settings/support" });
    for (const i of invoices.data ?? []) {
      const due = i.due_date ? ` (due ${new Date(i.due_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })})` : "";
      brief.push({ kind: "invoice", label: `Invoice ${i.invoice_code ?? ""} is unpaid${due}`, href: "/settings/billing" });
    }
    for (const b of bookings.data ?? []) {
      const when = new Date(b.slot_time).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
      brief.push({ kind: "booking", label: `Your consultation is on ${when} IST`, href: "/settings/billing" });
    }
    for (const q of quotes.data ?? []) brief.push({ kind: "quotation", label: `Quotation ${q.quotation_ref} for ${q.project_title} is waiting for you`, href: "/settings/billing" });
  }

  const meta = user.user_metadata ?? {};
  const name = settings.ai_profile.callMe || String(meta.full_name ?? meta.name ?? "").split(" ")[0] || "";
  return NextResponse.json(
    {
      userId: user.id,
      name,
      email: user.email,
      avatarUrl: profileRes.data?.avatar_url ?? (meta.avatar_url as string | undefined) ?? null,
      avatarConfig: prefs.avatar ?? (prefs.avatarStyle ? { style: prefs.avatarStyle } : null),
      neuralTts,
      usage: {
        tier: quota.tier,
        planId: quota.planId,
        planName: quota.planName,
        sessionPercent: quota.session.percent,
        weekPercent: quota.week.percent,
        sessionResetsAt: quota.session.resetsAt,
        weekResetsAt: quota.week.resetsAt,
        blocked: quota.blocked,
        until: quota.until,
      },
      prefs: {
        planCelebrated: prefs.planCelebrated ?? null,
        defaultModel: prefs.defaultModel ?? null,
        theme: prefs.theme ?? "system",
        contextWindow: prefs.contextWindow === "1m" ? "1m" : "400k",
        memoryEnabled: prefs.memoryEnabled !== false,
        improveModel: prefs.improveModel === true,
        improveAsked: !!prefs.improveAskedAt,
        appOnboardedAt: prefs.appOnboardedAt ?? null,
        voiceName: prefs.voice?.voiceName ?? null,
        voice: prefs.voice ?? null,
        browser: prefs.browser ?? null,
      },
      capabilities: settings.capabilities,
      assistants: assistantsRes.data ?? [],
      wellbeing: settings.wellbeing,
      appearance: settings.appearance,
      saveHistory: settings.save_history,
      providers: ((keysRes.data ?? []) as { provider: string; models: string[]; status: string }[]).filter((k) => k.status !== "invalid"),
      brief: brief.slice(0, 5),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
