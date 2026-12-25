import "server-only";

import { DEFAULT_SETTINGS, type UserSettings } from "@/config/logic-ai";
import { assistantLimit, hasProFeatures } from "@/config/logic-models";
import type { LogicPlanId } from "@/config/logic-plans";
import { isByokConfigured } from "@/lib/logic/crypto";
import { apiKeyLimit } from "@/lib/logic/api-keys";
import { loadUserLangMemories, type LangMemoryRow } from "@/lib/lang/memory";
import { db, loadSettings, resetLabel, todayIST, usageLimitsFor, usageToday } from "@/lib/logic/server";
import { DEFAULT_NOTIFICATION_PREFS, getUserNotificationPrefs, type NotificationPrefsRow } from "@/lib/notifications/dispatch";
import { getUserPortalData } from "@/app/(portal)/settings/actions/portal";
import type { SavedKey } from "@/app/(portal)/settings/components/api-keys-tab";
import type { LogicPrefs } from "@/app/(portal)/settings/components/logic-tabs";
import type { UsageAnalyticsProps } from "@/app/(portal)/settings/components/usage-analytics";
import type { LogicThemeMode } from "@/features/logic-ai/logic-theme";

export type SettingsAuthUser = {
  id: string;
  email?: string | null;
  created_at?: string;
  email_confirmed_at?: string | null;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
} & Parameters<typeof usageLimitsFor>[0];

export type SettingsBootstrapPayload = {
  userId: string;
  fetchedAt: number;
  pro: boolean;
  assistantMax: number;
  apiKeyMax: number;
  byokConfigured: boolean;
  emailConfirmed: boolean;
  settings: UserSettings;
  prefs: LogicPrefs;
  theme: LogicThemeMode;
  account: {
    userId: string;
    email: string;
    emailVerified: boolean;
    memberSince: string | null;
    fullName: string;
    callMe: string;
    companyName: string;
    phoneNumber: string;
    customPhotoUrl: string | null;
    providerPhotoUrl: string | null;
    linkedProviders: string[];
  };
  quota: {
    planId: LogicPlanId;
    planName: string;
    tier: "account" | "client" | "plan";
    until: string | null;
    sessionHours: number;
    perWeek: number;
  };
  usedToday: number;
  usageAnalytics: UsageAnalyticsProps;
  portal: Awaited<ReturnType<typeof getUserPortalData>>;
  providerKeys: SavedKey[];
  logicApiKeys: Array<{
    id: string;
    name: string;
    prefix: string;
    last4: string;
    requests: number;
    created_at: string;
    last_used_at: string | null;
  }>;
  deletionOpen: boolean;
  notifications: {
    preferences: NotificationPrefsRow;
    items: Array<{
      id: string;
      category: string;
      title: string;
      body: string;
      href: string | null;
      read_at: string | null;
      created_at: string;
    }>;
    unreadCount: number;
  };
  tasks: Array<{
    id: string;
    title: string;
    prompt: string;
    model_id: "swift" | "core" | "prism" | "forge" | "apex";
    schedule: "manual" | "daily" | "weekly";
    allow_network: boolean;
    status: "active" | "paused";
    last_run_at: string | null;
  }>;
  assistants: Array<{
    id: string;
    name: string;
    description: string | null;
    instructions: string;
    starter: string | null;
    default_model?: "swift" | "core" | "prism" | "forge" | "apex";
  }>;
  memories: LangMemoryRow[];
  loginHistory: Array<{
    id: string;
    provider: string;
    os_name: string;
    device_label: string;
    masked_ip: string;
    city: string | null;
    is_desktop: boolean;
    created_at: string;
  }>;
  shares: Array<{
    slug: string;
    title: string | null;
    created_at: string;
    conversation_id?: string;
  }>;
  publicKeys: Array<{
    id: string;
    label: string;
    key_type: "ed25519" | "rsa" | "ecdsa" | "webhook_pem";
    fingerprint_sha256: string;
    created_at: string;
  }>;
  problemReports: Array<{
    id: string;
    report_ref: string;
    category: string;
    summary: string;
    status: string;
    admin_note: string | null;
    created_at: string;
  }>;
  connectors: {
    enabledBuiltins: string[];
    customMcpServers: Array<{
      id: string;
      name: string;
      url: string;
      readOnly: boolean;
      confirmedAt: string;
    }>;
  };
};

async function safeQuery<T>(fn: () => PromiseLike<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

/**
 * Loads the complete unified Settings payload for one authenticated user in a single parallel batch.
 * Used both for SSR Settings hydration and `/api/settings/bootstrap` so switching tabs requires 0 reloads.
 */
export async function loadSettingsBootstrap(user: SettingsAuthUser): Promise<SettingsBootstrapPayload> {
  const since = new Date(Date.now() - 29 * 86_400_000 + 5.5 * 3600_000).toISOString().slice(0, 10);

  const [
    settings,
    rawSettingsRes,
    profileRes,
    quota,
    todayRow,
    dailyRowsRes,
    chatsCountRes,
    apiCallsRes,
    portal,
    providerKeysRes,
    logicKeysRes,
    delReqRes,
    notifPrefs,
    notifFeedRes,
    tasksRes,
    assistantsRes,
    memories,
    loginRes,
    sharesRes,
    pubKeysRes,
    reportsRes,
  ] = await Promise.all([
    loadSettings(user.id).catch(() => DEFAULT_SETTINGS),
    safeQuery(
      () => db.from("user_settings").select("prefs").eq("user_id", user.id).maybeSingle(),
      { data: null },
    ),
    safeQuery(
      () =>
        db
          .from("profiles")
          .select("full_name, company_name, phone_number, avatar_url")
          .eq("id", user.id)
          .maybeSingle(),
      { data: null },
    ),
    usageLimitsFor(user),
    usageToday(user.id),
    safeQuery(
      () =>
        db
          .from("logic_usage_daily")
          .select("day, messages, byok_messages, tokens")
          .eq("user_id", user.id)
          .gte("day", since)
          .order("day"),
      { data: [] },
    ),
    safeQuery(
      () =>
        db
          .from("logic_conversations")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id),
      { count: 0 },
    ),
    safeQuery(
      () =>
        db
          .from("api_usage_logs")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .gte("created_at", since),
      { count: 0 },
    ),
    safeQuery(() => getUserPortalData(), null),
    safeQuery(
      () =>
        db
          .from("user_provider_keys")
          .select("provider, last4, status, models, last_used_at")
          .eq("user_id", user.id)
          .order("provider"),
      { data: [] },
    ),
    safeQuery(
      () =>
        db
          .from("logic_api_keys")
          .select("id, name, prefix, last4, requests, created_at, last_used_at")
          .eq("user_id", user.id)
          .is("revoked_at", null)
          .order("created_at", { ascending: false })
          .limit(40),
      { data: [] },
    ),
    safeQuery(
      () =>
        db
          .from("data_requests")
          .select("id")
          .eq("user_id", user.id)
          .eq("type", "delete_account")
          .eq("status", "open")
          .maybeSingle(),
      { data: null },
    ),
    safeQuery(() => getUserNotificationPrefs(user.id), {
      user_id: user.id,
      ...DEFAULT_NOTIFICATION_PREFS,
    }),
    safeQuery(
      () =>
        db
          .from("user_notifications")
          .select("id, category, title, body, href, read_at, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(30),
      { data: [] },
    ),
    safeQuery(
      () =>
        db
          .from("user_tasks")
          .select("id, title, prompt, model_id, schedule, allow_network, status, last_run_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50),
      { data: [] },
    ),
    safeQuery(
      () =>
        db
          .from("logic_assistants")
          .select("id, name, description, instructions, starter, default_model")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(100),
      { data: [] },
    ),
    safeQuery(() => loadUserLangMemories(user.id, 200), [] as LangMemoryRow[]),
    safeQuery(
      () =>
        db
          .from("user_login_history")
          .select("id, provider, os_name, device_label, masked_ip, city, is_desktop, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(20),
      { data: [] },
    ),
    safeQuery(
      () =>
        db
          .from("logic_shares")
          .select("slug, title, created_at, conversation_id")
          .eq("user_id", user.id)
          .is("revoked_at", null)
          .order("created_at", { ascending: false })
          .limit(100),
      { data: [] },
    ),
    safeQuery(
      () =>
        db
          .from("user_public_keys")
          .select("id, label, key_type, fingerprint_sha256, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(30),
      { data: [] },
    ),
    safeQuery(
      () =>
        db
          .from("problem_reports")
          .select("id, report_ref, category, summary, status, admin_note, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(20),
      { data: [] },
    ),
  ]);

  const rawPrefs = ((rawSettingsRes.data as { prefs?: Record<string, unknown> } | null)?.prefs ?? {}) as LogicPrefs & {
    connectors?: SettingsBootstrapPayload["connectors"];
  };
  const profile = profileRes.data as {
    full_name?: string | null;
    company_name?: string | null;
    phone_number?: string | null;
    avatar_url?: string | null;
  } | null;

  const fmtTok = (n: number) =>
    n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M tok` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}k tok` : `${n} tok`;

  const list = (dailyRowsRes.data ?? []) as { day: string; messages: number; byok_messages: number; tokens: number }[];
  const todayListRow = list.find((r) => r.day === todayIST());
  const used = (todayListRow?.messages ?? 0) + (todayListRow?.byok_messages ?? 0);
  const totalMessages = list.reduce((s, r) => s + r.messages + r.byok_messages, 0);
  const totalTokens30d = list.reduce((s, r) => s + (r.tokens ?? 0), 0);
  const days: UsageAnalyticsProps["days"] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000 + 5.5 * 3600_000).toISOString().slice(0, 10);
    const r = list.find((x) => x.day === d);
    const label = new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    days.push({
      day: d,
      label,
      tokens: r?.tokens ?? 0,
      messages: (r?.messages ?? 0) + (r?.byok_messages ?? 0),
    });
  }

  const limits: UsageAnalyticsProps["limits"] = [
    {
      label: "Current session window",
      detail: quota.session.resetsAt
        ? `Resets ${resetLabel(quota.session.resetsAt)}`
        : `Starts with your first prompt · lasts ${quota.limits.sessionHours} hours`,
      pct: quota.session.percent,
      usedLabel: fmtTok(quota.session.tokensUsed),
      limitLabel: fmtTok(quota.session.tokensLimit),
    },
    {
      label: "Weekly token allowance",
      detail: `Resets ${resetLabel(quota.week.resetsAt)} (every Monday, 12:00 am IST)`,
      pct: quota.week.percent,
      usedLabel: fmtTok(quota.week.tokensUsed),
      limitLabel: fmtTok(quota.week.tokensLimit),
    },
    ...(settings.wellbeing.dailyLimit
      ? [
          {
            label: "Your own daily limit",
            detail: "Set in Well-being · resets at midnight IST",
            pct: Math.min(100, Math.round((used / settings.wellbeing.dailyLimit) * 100)),
            usedLabel: `${used} msg`,
            limitLabel: `${settings.wellbeing.dailyLimit} msg`,
          },
        ]
      : []),
  ];

  const notifItems = ((notifFeedRes.data ?? []) as SettingsBootstrapPayload["notifications"]["items"]) ?? [];
  const unreadCount = notifItems.filter((n) => !n.read_at).length;

  const fullName = profile?.full_name || (user.user_metadata?.full_name as string | undefined) || "";
  const createdAt = user.created_at;
  const memberSince = createdAt
    ? new Date(createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      })
    : null;

  return {
    userId: user.id,
    fetchedAt: Date.now(),
    pro: hasProFeatures(quota.planId),
    assistantMax: assistantLimit(quota.planId),
    apiKeyMax: apiKeyLimit(quota.planId, quota.unlimited),
    byokConfigured: isByokConfigured(),
    emailConfirmed: Boolean(user.email_confirmed_at),
    settings,
    prefs: rawPrefs,
    theme: ((rawPrefs.theme as LogicThemeMode | undefined) ?? "system") as LogicThemeMode,
    account: {
      userId: user.id,
      email: user.email ?? "",
      emailVerified: Boolean(user.email_confirmed_at),
      memberSince,
      fullName,
      callMe: settings.ai_profile.callMe,
      companyName: profile?.company_name ?? "",
      phoneNumber: profile?.phone_number ?? "",
      customPhotoUrl: profile?.avatar_url ?? null,
      providerPhotoUrl: (user.user_metadata?.avatar_url as string | undefined) ?? null,
      linkedProviders: Array.isArray(user.app_metadata?.providers) ? (user.app_metadata?.providers as string[]) : [],
    },
    quota: {
      planId: quota.planId,
      planName: quota.planName,
      tier: quota.tier,
      until: quota.until,
      sessionHours: quota.limits.sessionHours,
      perWeek: quota.limits.perWeek,
    },
    usedToday: todayRow.messages + todayRow.byok,
    usageAnalytics: {
      planName: quota.planName,
      tier: quota.tier,
      unlimited: quota.unlimited,
      limits,
      kpis: {
        sessionTokensFmt: fmtTok(quota.session.tokensUsed).replace(" tok", ""),
        sessionBudgetFmt: fmtTok(quota.session.tokensLimit).replace(" tok", ""),
        weekTokensFmt: fmtTok(quota.week.tokensUsed).replace(" tok", ""),
        weekBudgetFmt: fmtTok(quota.week.tokensLimit).replace(" tok", ""),
        monthTokensFmt: fmtTok(totalTokens30d).replace(" tok", ""),
        totalMessages,
        savedChats: chatsCountRes.count ?? 0,
        apiCalls30d: apiCallsRes.count ?? 0,
      },
      days,
      canUpgrade: quota.planId !== "max" && quota.planId !== "enterprise",
    },
    portal,
    providerKeys: (providerKeysRes.data ?? []) as SettingsBootstrapPayload["providerKeys"],
    logicApiKeys: (logicKeysRes.data ?? []) as SettingsBootstrapPayload["logicApiKeys"],
    deletionOpen: Boolean(delReqRes.data),
    notifications: {
      preferences: notifPrefs,
      items: notifItems,
      unreadCount,
    },
    tasks: (tasksRes.data ?? []) as SettingsBootstrapPayload["tasks"],
    assistants: (assistantsRes.data ?? []) as SettingsBootstrapPayload["assistants"],
    memories,
    loginHistory: (loginRes.data ?? []) as SettingsBootstrapPayload["loginHistory"],
    shares: (sharesRes.data ?? []) as SettingsBootstrapPayload["shares"],
    publicKeys: (pubKeysRes.data ?? []) as SettingsBootstrapPayload["publicKeys"],
    problemReports: (reportsRes.data ?? []) as SettingsBootstrapPayload["problemReports"],
    connectors: {
      enabledBuiltins: Array.isArray(rawPrefs.connectors?.enabledBuiltins)
        ? rawPrefs.connectors.enabledBuiltins
        : ["lit_universal_mcp", "lit_web_research", "lit_document_reader"],
      customMcpServers: Array.isArray(rawPrefs.connectors?.customMcpServers)
        ? rawPrefs.connectors.customMcpServers
        : [],
    },
  };
}
