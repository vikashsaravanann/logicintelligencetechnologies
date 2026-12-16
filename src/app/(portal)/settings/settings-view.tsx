import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Sparkles } from "lucide-react";
import { assistantLimit, hasProFeatures } from "@/config/logic-models";
import { BrowserTab, ImproveModelPanel, LogicApiKeysPanel, PersonalIntelligenceTab, ThemeRow, VoiceTab, ImportMemoryTab, type LogicPrefs } from "./components/logic-tabs";
import { AvatarStudioTab } from "./components/avatar-tab";
import { NotificationsTab } from "./components/notifications-tab";
import { CustomAssistantsStudioTab, TasksManagerTab } from "./components/tasks-and-assistants-tabs";
import { LoginHistoryTab, PrivacyHelpHubTab, PublicLinksAndKeysTab, UserAndUsageIdTab } from "./components/login-history-privacy-tabs";
import { AboutProductTab, HelpCentreTab, HelpHubTab, ReportProblemTab } from "./components/support-help-about-tabs";
import { isByokConfigured } from "@/lib/logic/crypto";
import { db, loadSettings, resetLabel, todayIST, usageLimitsFor, usageToday } from "@/lib/logic/server";
import { getUserPortalData } from "./actions/portal";
import { AccountTab } from "./components/account-tab";
import { BillingTab } from "./components/billing-tab";
import { ProjectsTab } from "./components/projects-tab";
import { SupportTab } from "./components/support-tab";
import { ApiKeysTab } from "./components/api-keys-tab";
import { PluginsTab } from "./components/plugins-tab";
import { PrivacyTab } from "./components/privacy-tab";
import { AppearanceTab, CapabilitiesTab, CodeTab, LogicProfileTab, WellbeingTab } from "./components/preference-tabs";
import { UsageAnalytics } from "./components/usage-analytics";
import { Panel } from "./components/settings-ui";
import { SettingsList, SettingsNav } from "./components/settings-nav";
import { SettingsClose } from "./components/settings-modal";
import { SETTINGS_TABS, resolveTab } from "./settings-tabs";

export type SettingsUser = { id: string; email?: string | null; user_metadata?: Record<string, unknown> } & Parameters<typeof usageLimitsFor>[0];

/** The Settings window: title bar, section nav and the open section. Used by the pop-up and the full page.
 *  Phones get the grouped list on /settings and one screen per section with a back arrow. */
export async function SettingsView({ active: raw, user, inModal, showList = false }: { active: string; user: SettingsUser; inModal: boolean; showList?: boolean }) {
  const active = resolveTab(raw);
  const current = SETTINGS_TABS.find((t) => t.id === active)!;
  const quota = await usageLimitsFor(user);
  const pro = hasProFeatures(quota.planId);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--lit-border-light,#DFE7EF)] px-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-1">
          {!showList ? (
            <Link href="/settings" replace scroll={false} className="grid h-10 w-10 place-items-center rounded-full text-[var(--lit-ink)] hover:bg-[var(--lit-cloud)] md:hidden" aria-label="All settings">
              <ChevronLeft className="h-6 w-6" />
            </Link>
          ) : null}
          <h1 className="truncate px-2 text-[18px] font-semibold tracking-tight text-[var(--lit-navy,#0B2545)] md:px-0">
            <span className="md:hidden">{showList ? "Settings" : current.label}</span>
            <span className="hidden md:inline">Settings</span>
          </h1>
        </div>
        <SettingsClose inModal={inModal} />
      </div>
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[272px] shrink-0 border-r border-[var(--lit-border-light,#DFE7EF)] p-3 md:block">
          <SettingsNav active={active} pro={pro} />
        </aside>
        {showList ? (
          <section className="min-w-0 flex-1 overflow-y-auto overscroll-contain bg-[var(--lit-cloud,#F1F4F8)] px-3 py-5 md:hidden">
            <SettingsList pro={pro} />
          </section>
        ) : null}
        <section aria-labelledby="settings-section-title" className={`${showList ? "hidden md:block" : ""} min-w-0 flex-1 overflow-y-auto overscroll-contain bg-[var(--lit-cloud,#F7F9FC)]/60 px-4 py-5 sm:px-7 sm:py-6`}>
          <div className="mx-auto w-full max-w-[760px]">
            <h2 id="settings-section-title" className="mb-4 hidden text-[20px] font-semibold tracking-tight text-[var(--lit-navy)] md:block">{current.label}</h2>
            <TabContent tab={active} user={user} pro={pro} />
          </div>
        </section>
      </div>
    </div>
  );
}

async function loadPrefs(userId: string): Promise<LogicPrefs> {
  const { data } = await db.from("user_settings").select("prefs").eq("user_id", userId).maybeSingle();
  return ((data as { prefs?: LogicPrefs } | null)?.prefs ?? {}) as LogicPrefs;
}

const linkCard = "flex items-center justify-between gap-4 px-5 py-4 text-[14.5px] text-[var(--lit-ink)] hover:bg-[var(--lit-cloud,#F7F9FC)] sm:px-6";

export async function TabContent({ tab, user, pro }: { tab: string; pro: boolean; user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> } & Parameters<typeof usageLimitsFor>[0] }) {
  if (tab === "personal-intelligence") {
    const [settings, prefs] = await Promise.all([loadSettings(user.id), loadPrefs(user.id)]);
    return (
      <PersonalIntelligenceTab pro={pro} prefs={prefs}>
        <LogicProfileTab settings={settings} />
      </PersonalIntelligenceTab>
    );
  }
  if (tab === "task") return <TasksManagerTab pro={pro} prefs={await loadPrefs(user.id)} />;
  if (tab === "voice") return <VoiceTab pro={pro} prefs={await loadPrefs(user.id)} />;
  if (tab === "browser") return <BrowserTab pro={pro} prefs={await loadPrefs(user.id)} />;
  if (tab === "assistants") return <CustomAssistantsStudioTab limit={assistantLimit((await usageLimitsFor(user)).planId)} />;
  if (tab === "import-memory") return <ImportMemoryTab pro={pro} />;
  if (tab === "public-links") return <PublicLinksAndKeysTab />;
  if (tab === "login-history") return <LoginHistoryTab />;
  if (tab === "usage-id") return <UserAndUsageIdTab userId={user.id} />;
  if (tab === "avatar") {
    const [{ data: profile }, prefs, quota] = await Promise.all([
      db.from("profiles").select("full_name, avatar_url").eq("id", user.id).maybeSingle(),
      loadPrefs(user.id),
      usageLimitsFor(user),
    ]);
    return (
      <AvatarStudioTab
        initialConfig={prefs.avatar ?? null}
        photoUrl={profile?.avatar_url ?? (user.user_metadata?.avatar_url as string | undefined) ?? null}
        name={profile?.full_name ?? (user.user_metadata?.full_name as string | undefined) ?? ""}
        email={user.email}
        tier={quota.tier}
        planId={quota.planId}
      />
    );
  }
  if (tab === "privacy-hub") {
    const [settings, prefs] = await Promise.all([loadSettings(user.id), loadPrefs(user.id)]);
    return <PrivacyHelpHubTab saveHistory={settings.save_history} improveModel={prefs.improveModel === true} />;
  }
  if (tab === "help-hub") return <HelpHubTab />;
  if (tab === "report") return <ReportProblemTab />;
  if (tab === "help") return <HelpCentreTab />;
  if (tab === "about") return <AboutProductTab />;

  if (tab === "account") {
    const [{ data: profile }, settings] = await Promise.all([
      db.from("profiles").select("full_name, company_name, phone_number, avatar_url").eq("id", user.id).maybeSingle(),
      loadSettings(user.id),
    ]);
    const fullName = profile?.full_name || (user.user_metadata?.full_name as string | undefined) || "";
    const createdAt = (user as { created_at?: string }).created_at;
    const memberSince = createdAt ? new Date(createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }) : null;
    return (
      <AccountTab
        userId={user.id}
        email={user.email ?? ""}
        emailVerified={!!(user as { email_confirmed_at?: string | null }).email_confirmed_at}
        memberSince={memberSince}
        fullName={fullName}
        callMe={settings.ai_profile.callMe}
        companyName={profile?.company_name ?? ""}
        phoneNumber={profile?.phone_number ?? ""}
        customPhotoUrl={profile?.avatar_url ?? null}
        providerPhotoUrl={(user.user_metadata?.avatar_url as string | undefined) ?? null}
        linkedProviders={Array.isArray((user as { app_metadata?: { providers?: string[] } }).app_metadata?.providers) ? (user as { app_metadata?: { providers?: string[] } }).app_metadata?.providers : []}
      />
    );
  }

  if (tab === "billing" || tab === "support") {
    const d = await getUserPortalData();
    if (!d) return <p className="text-[14px] text-[var(--lit-text-muted)]">Please confirm your email address to see this section.</p>;
    if (tab === "support") return <SupportTab tickets={d.supportTickets} />;
    const quota = await usageLimitsFor(user);
    return (
      <div className="space-y-6">
        <Panel title="Plan">
          <div className="flex items-center gap-4 px-5 py-5 sm:px-6">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[var(--lit-btn-solid-bg,#0B2545)] text-[var(--lit-btn-solid-fg,#FFFFFF)]"><Sparkles className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-[var(--lit-navy)]">{quota.tier === "plan" ? `Logic Super Intelligence ${quota.planName}` : quota.planName}</p>
              <p className="text-[13px] text-[var(--lit-text-muted)]">
                {quota.until
                  ? `Active until ${new Date(quota.until).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })} · renew any time from Plans`
                  : "Included with your Logic Intelligence Technologies account"}
                {` · usage resets every ${quota.limits.sessionHours} hours`}
              </p>
            </div>
            <Link href="/logic/plans" className="shrink-0 rounded-lg bg-[var(--lit-btn-solid-bg,#0B2545)] px-3.5 py-2 text-[13px] font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] hover:opacity-90">{quota.tier === "plan" ? "Manage plan" : "Upgrade"}</Link>
          </div>
        </Panel>
        <BillingTab payments={d.payments} bookings={d.bookings} invoices={d.invoices} />
        <ProjectsTab engagements={d.engagements} projects={d.projects} quotations={d.quotations} />
      </div>
    );
  }

  if (tab === "api-keys") {
    const { data } = await db.from("user_provider_keys").select("provider, last4, status, models, last_used_at").eq("user_id", user.id).order("provider");
    return (
      <div className="space-y-6">
        <LogicApiKeysPanel />
        <ApiKeysTab initialKeys={data ?? []} configured={isByokConfigured()} />
      </div>
    );
  }

  if (tab === "connectors" || tab === "plugins") {
    return (
      <PluginsTab
        defaultEmail={user.email ?? ""}
        defaultName={(user.user_metadata?.full_name as string | undefined) ?? ""}
      />
    );
  }

  if (tab === "usage") return <UsageTab user={user} />;

  const settings = await loadSettings(user.id);
  if (tab === "appearance") {
    const prefs = await loadPrefs(user.id);
    return (
      <div className="space-y-6">
        <Panel title="Theme"><ThemeRow initial={prefs.theme ?? "system"} /></Panel>
        <AppearanceTab settings={settings} initialContextWindow={prefs.contextWindow === "1m" ? "1m" : "400k"} />
      </div>
    );
  }
  if (tab === "capabilities") return <CapabilitiesTab settings={settings} />;
  if (tab === "code") return <CodeTab settings={settings} />;
  if (tab === "wellbeing") {
    const today = await usageToday(user.id);
    return <WellbeingTab settings={settings} quota={(await usageLimitsFor(user)).limits.perWeek} usedToday={today.messages + today.byok} />;
  }
  if (tab === "notifications") {
    const prefs = await loadPrefs(user.id);
    return <NotificationsTab initialDesktopPrefs={prefs.desktop} />;
  }
  if (tab === "privacy") {
    const { data: open } = await db.from("data_requests").select("id").eq("user_id", user.id).eq("type", "delete_account").eq("status", "open").maybeSingle();
    const prefs = await loadPrefs(user.id);
    return (
      <div className="space-y-6">
        <ImproveModelPanel initial={prefs.improveModel === true} />
        <PrivacyTab saveHistory={settings.save_history} deletionOpen={!!open} />
      </div>
    );
  }
  notFound();
}

async function UsageTab({ user }: { user: { id: string } & Parameters<typeof usageLimitsFor>[0] }) {
  const fmtTok = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M tok` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}k tok` : `${n} tok`);
  const since = new Date(Date.now() - 29 * 86_400_000 + 5.5 * 3600_000).toISOString().slice(0, 10);
  const [{ data: rows }, quota, { count: chats }, settings, { count: apiCalls30d }] = await Promise.all([
    db.from("logic_usage_daily").select("day, messages, byok_messages, tokens").eq("user_id", user.id).gte("day", since).order("day"),
    usageLimitsFor(user),
    db.from("logic_conversations").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    loadSettings(user.id),
    db.from("api_usage_logs").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since),
  ]);
  const list = (rows ?? []) as { day: string; messages: number; byok_messages: number; tokens: number }[];
  const today = list.find((r) => r.day === todayIST());
  const used = (today?.messages ?? 0) + (today?.byok_messages ?? 0);
  const totalMessages = list.reduce((s, r) => s + r.messages + r.byok_messages, 0);
  const totalTokens30d = list.reduce((s, r) => s + (r.tokens ?? 0), 0);
  const days: { day: string; label: string; tokens: number; messages: number }[] = [];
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
  const limits = [
    {
      label: "Current session window",
      detail: quota.session.resetsAt ? `Resets ${resetLabel(quota.session.resetsAt)}` : `Starts with your first prompt · lasts ${quota.limits.sessionHours} hours`,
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

  return (
    <UsageAnalytics
      planName={quota.planName}
      tier={quota.tier}
      limits={limits}
      kpis={{
        sessionTokensFmt: fmtTok(quota.session.tokensUsed).replace(" tok", ""),
        sessionBudgetFmt: fmtTok(quota.session.tokensLimit).replace(" tok", ""),
        weekTokensFmt: fmtTok(quota.week.tokensUsed).replace(" tok", ""),
        weekBudgetFmt: fmtTok(quota.week.tokensLimit).replace(" tok", ""),
        monthTokensFmt: fmtTok(totalTokens30d).replace(" tok", ""),
        totalMessages,
        savedChats: chats ?? 0,
        apiCalls30d: apiCalls30d ?? 0,
      }}
      days={days}
      canUpgrade={quota.planId !== "max" && quota.planId !== "enterprise"}
    />
  );
}
