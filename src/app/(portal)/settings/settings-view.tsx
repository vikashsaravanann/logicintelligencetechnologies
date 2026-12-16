import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink, Sparkles } from "lucide-react";
import { LOGIC_MODELS, assistantLimit, hasProFeatures } from "@/config/logic-models";
import { AssistantsTab, AvatarTab, ImproveModelPanel, LogicApiKeysPanel, BrowserTab, ImportMemoryTab, PersonalIntelligenceTab, PublicLinksTab, TaskTab, ThemeRow, UsageIdTab, VoiceTab, type LogicPrefs } from "./components/logic-tabs";
import { isByokConfigured } from "@/lib/logic/crypto";
import { db, loadSettings, resetLabel, todayIST, usageLimitsFor } from "@/lib/logic/server";
import { getUserPortalData } from "./actions/portal";
import { AccountTab } from "./components/account-tab";
import { BillingTab } from "./components/billing-tab";
import { ProjectsTab } from "./components/projects-tab";
import { SupportTab } from "./components/support-tab";
import { ApiKeysTab } from "./components/api-keys-tab";
import { PluginsTab } from "./components/plugins-tab";
import { PrivacyTab } from "./components/privacy-tab";
import { CopyField } from "./components/copy-field";
import { AppearanceTab, CapabilitiesTab, CodeTab, LogicProfileTab, NotificationsTab, WellbeingTab } from "./components/preference-tabs";
import { Panel } from "./components/settings-ui";
import { SettingsList, SettingsNav } from "./components/settings-nav";
import { SettingsClose } from "./components/settings-modal";
import { SETTINGS_TABS, resolveTab } from "./settings-tabs";

function exactIlike(v: string): string {
  return v.replace(/[\\%_]/g, (c) => `\\${c}`);
}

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
  if (tab === "task") return <TaskTab pro={pro} prefs={await loadPrefs(user.id)} />;
  if (tab === "voice") return <VoiceTab pro={pro} prefs={await loadPrefs(user.id)} />;
  if (tab === "browser") return <BrowserTab pro={pro} prefs={await loadPrefs(user.id)} />;
  if (tab === "assistants") return <AssistantsTab limit={assistantLimit((await usageLimitsFor(user)).planId)} />;
  if (tab === "import-memory") return <ImportMemoryTab pro={pro} />;
  if (tab === "public-links") return <PublicLinksTab />;
  if (tab === "usage-id") return <UsageIdTab id={user.id} />;
  if (tab === "avatar") {
    const [{ data: profile }, prefs] = await Promise.all([db.from("profiles").select("full_name, avatar_url").eq("id", user.id).maybeSingle(), loadPrefs(user.id)]);
    return <AvatarTab prefs={prefs} photoUrl={profile?.avatar_url ?? (user.user_metadata?.avatar_url as string | undefined) ?? null} name={profile?.full_name ?? (user.user_metadata?.full_name as string | undefined) ?? ""} />;
  }
  if (tab === "privacy-hub" || tab === "help" || tab === "report" || tab === "about") {
    const links: Record<string, { title: string; description: string; items: { label: string; href: string }[] }> = {
      "privacy-hub": {
        title: "Privacy Help Hub",
        description: "How Logic Intelligence Technologies handles your data, and the choices you have under India's DPDP Act 2023.",
        items: [
          { label: "Privacy Policy", href: "/privacy" },
          { label: "Data retention", href: "/data-retention" },
          { label: "Cookie policy", href: "/cookie-policy" },
          { label: "Terms of service", href: "/terms" },
          { label: "Your Logic history and account deletion", href: "/settings/privacy" },
        ],
      },
      help: {
        title: "Help Centre",
        description: "Answers to common questions, and every way to reach our team.",
        items: [
          { label: "Support centre", href: "/support" },
          { label: "AI transparency", href: "/ai-transparency" },
          { label: "Contact Logic Intelligence Technologies", href: "/contact" },
          { label: "Logic Super Intelligence plans", href: "/logic/plans" },
        ],
      },
      report: {
        title: "Report a problem",
        description: "Something not working? Raise a ticket with what happened and our team will reply by email. For a reply that broke a law or a policy, use Report legal issue in the reply's ⋯ menu.",
        items: [{ label: "Open a support ticket", href: "/settings/support" }],
      },
      about: {
        title: "About Logic Super Intelligence",
        description: "The assistant from Logic Intelligence Technologies, Coimbatore, India. Built on leading open models, grounded in our services, products and live web sources.",
        items: [
          { label: "Terms of service", href: "/terms" },
          { label: "Privacy Policy", href: "/privacy" },
          { label: "Acceptable use", href: "/acceptable-use" },
          { label: "About Logic Intelligence Technologies", href: "/about" },
        ],
      },
    };
    const l = links[tab];
    return (
      <div className="space-y-6">
        {tab === "about" ? (
          <Panel title="Models">
            {LOGIC_MODELS.map((m) => (
              <div key={m.id} className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  <p className="text-[14.5px] font-semibold text-[var(--lit-navy)]">{m.label}</p>
                  <p className="text-[13px] text-[var(--lit-text-muted)]">{m.description}</p>
                </div>
                <span className="shrink-0 rounded-full bg-sky-50 px-2.5 py-1 text-[11.5px] font-semibold text-sky-800">{m.minPlan === "included" ? "All plans" : m.minPlan === "plus" ? "Plus and up" : "Pro · Max"}</span>
              </div>
            ))}
          </Panel>
        ) : null}
        <Panel title={l.title} description={l.description}>
          {l.items.map((it) => (
            <Link key={it.href} href={it.href} className={linkCard} {...(it.href.startsWith("/settings") ? { replace: true, scroll: false } : { target: "_blank" })}>
              {it.label} <ExternalLink className="h-4 w-4 shrink-0 text-[var(--lit-text-muted)]" />
            </Link>
          ))}
        </Panel>
      </div>
    );
  }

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
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[var(--lit-navy,#0B2545)] text-white"><Sparkles className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-[var(--lit-navy)]">{quota.tier === "plan" ? `Logic Super Intelligence ${quota.planName}` : quota.planName}</p>
              <p className="text-[13px] text-[var(--lit-text-muted)]">
                {quota.until
                  ? `Active until ${new Date(quota.until).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })} · renew any time from Plans`
                  : "Included with your Logic Intelligence Technologies account"}
                {` · usage resets every ${quota.limits.sessionHours} hours`}
              </p>
            </div>
            <Link href="/logic/plans" className="shrink-0 rounded-lg bg-[var(--lit-navy,#0B2545)] px-3.5 py-2 text-[13px] font-semibold text-white hover:opacity-90">{quota.tier === "plan" ? "Manage plan" : "Upgrade"}</Link>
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

  if (tab === "connectors" || tab === "plugins") return <PluginsTab />;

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
  if (tab === "wellbeing") return <WellbeingTab settings={settings} quota={(await usageLimitsFor(user)).limits.perWeek} />;
  if (tab === "notifications") {
    const email = exactIlike((user.email ?? "").toLowerCase());
    const { data: sub } = email ? await db.from("newsletter_subscribers").select("unsubscribed_at").ilike("email", email).maybeSingle() : { data: null };
    return <NotificationsTab settings={settings} subscribed={!!sub && !sub.unsubscribed_at} />;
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
  const since = new Date(Date.now() - 29 * 86_400_000 + 5.5 * 3600_000).toISOString().slice(0, 10);
  const [{ data: rows }, quota, { count: chats }, settings] = await Promise.all([
    db.from("logic_usage_daily").select("day, messages, byok_messages, tokens").eq("user_id", user.id).gte("day", since).order("day"),
    usageLimitsFor(user),
    db.from("logic_conversations").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    loadSettings(user.id),
  ]);
  const list = (rows ?? []) as { day: string; messages: number; byok_messages: number; tokens: number }[];
  const today = list.find((r) => r.day === todayIST());
  const used = (today?.messages ?? 0) + (today?.byok_messages ?? 0);
  const total = list.reduce((s, r) => s + r.messages + r.byok_messages, 0);
  const days: { day: string; n: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000 + 5.5 * 3600_000).toISOString().slice(0, 10);
    const r = list.find((x) => x.day === d);
    days.push({ day: d, n: (r?.messages ?? 0) + (r?.byok_messages ?? 0) });
  }
  const max = Math.max(1, ...days.map((d) => d.n));
  const limits = [
    {
      label: "Current session",
      detail: quota.session.resetsAt ? `Resets ${resetLabel(quota.session.resetsAt)}` : `Starts when you send a message · lasts ${quota.limits.sessionHours} hours`,
      pct: quota.session.percent,
    },
    { label: "Weekly limit", detail: `Resets ${resetLabel(quota.week.resetsAt)} (every Monday, 12:00 am IST)`, pct: quota.week.percent },
    ...(settings.wellbeing.dailyLimit
      ? [{ label: "Your own daily limit", detail: "Set in Well-being · resets at midnight IST", pct: Math.min(100, Math.round((used / settings.wellbeing.dailyLimit) * 100)) }]
      : []),
  ];

  return (
    <div className="space-y-6">
      <Panel title="Plan usage limits" description={`Logic Super Intelligence · ${quota.tier === "plan" ? `${quota.planName} plan` : quota.planName}`}>
        <div className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
          {limits.map((l) => {
            const pct = l.pct;
            return (
              <div key={l.label} className="grid grid-cols-1 items-center gap-2 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:gap-5 sm:px-6">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[var(--lit-navy)]">{l.label}</p>
                  <p className="text-[12.5px] text-[var(--lit-text-muted)]">{l.detail}</p>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--lit-cloud,#EEF3F8)]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={l.label}>
                  <div className={`h-full rounded-full ${pct >= 90 ? "bg-amber-500" : "bg-[var(--lit-blue,#1565C0)]"}`} style={{ width: `${pct}%` }} />
                </div>
                <p className="text-[13px] tabular-nums text-[var(--lit-text-muted)] sm:text-right">{pct}% used</p>
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel title="Last 30 days">
        <div className="px-5 py-5 sm:px-6">
          <div className="grid grid-cols-2 gap-3 text-center">
            {[
              { k: "Messages", v: total },
              { k: "Saved chats", v: chats ?? 0 },
            ].map((s) => (
              <div key={s.k} className="rounded-xl bg-[var(--lit-cloud,#F7F9FC)] px-2 py-3">
                <p className="text-xl font-bold text-[var(--lit-navy)]">{s.v}</p>
                <p className="mt-0.5 text-[11.5px] text-[var(--lit-text-muted)]">{s.k}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex h-28 items-end gap-[3px]" aria-label="Messages per day, last 30 days">
            {days.map((d) => (
              <div key={d.day} className="flex-1 rounded-t-sm bg-[var(--lit-blue,#1565C0)]/80" style={{ height: `${Math.max(d.n ? 6 : 2, (d.n / max) * 100)}%`, opacity: d.n ? 1 : 0.18 }} title={`${d.day}: ${d.n}`} />
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-[var(--lit-text-muted)]">
            <span>30 days ago</span>
            <span>Today</span>
          </div>
        </div>
      </Panel>
    </div>
  );
}
