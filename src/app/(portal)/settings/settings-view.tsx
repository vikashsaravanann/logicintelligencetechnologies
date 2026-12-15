import Link from "next/link";
import { notFound } from "next/navigation";
import { Sparkles } from "lucide-react";
import { isByokConfigured } from "@/lib/logic/crypto";
import { LOGIC_MODEL_NAME as MODEL_LABEL, db, loadSettings, resetLabel, todayIST, usageLimitsFor } from "@/lib/logic/server";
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
import { SettingsNav, SettingsPills } from "./components/settings-nav";
import { SettingsClose } from "./components/settings-modal";
import { SETTINGS_TABS } from "./settings-tabs";

function exactIlike(v: string): string {
  return v.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export type SettingsUser = { id: string; email?: string | null; user_metadata?: Record<string, unknown> } & Parameters<typeof usageLimitsFor>[0];

/** The Settings window: title bar, section nav and the open section. Used by the pop-up and the full page. */
export function SettingsView({ active, user, inModal }: { active: string; user: SettingsUser; inModal: boolean }) {
  const current = SETTINGS_TABS.find((t) => t.id === active)!;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--lit-border-light,#DFE7EF)] px-4 sm:px-6">
        <h1 className="text-[18px] font-semibold tracking-tight text-[var(--lit-navy,#0B2545)]">Settings</h1>
        <SettingsClose inModal={inModal} />
      </div>
      <div className="border-b border-[var(--lit-border-light)] px-4 py-2.5 md:hidden">
        <SettingsPills active={active} />
      </div>
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[272px] shrink-0 border-r border-[var(--lit-border-light,#DFE7EF)] p-3 md:block">
          <SettingsNav active={active} />
        </aside>
        <section aria-labelledby="settings-section-title" className="min-w-0 flex-1 overflow-y-auto overscroll-contain bg-[var(--lit-cloud,#F7F9FC)]/60 px-4 py-5 sm:px-7 sm:py-6">
          <div className="mx-auto w-full max-w-[760px]">
            <h2 id="settings-section-title" className="mb-4 text-[20px] font-semibold tracking-tight text-[var(--lit-navy)]">{current.label}</h2>
            <TabContent tab={active} user={user} />
          </div>
        </section>
      </div>
    </div>
  );
}

export async function TabContent({ tab, user }: { tab: string; user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> } & Parameters<typeof usageLimitsFor>[0] }) {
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
    return <ApiKeysTab initialKeys={data ?? []} configured={isByokConfigured()} />;
  }

  if (tab === "plugins") return <PluginsTab />;

  if (tab === "usage") return <UsageTab user={user} />;

  const settings = await loadSettings(user.id);
  if (tab === "appearance") return <AppearanceTab settings={settings} />;
  if (tab === "your-logic-ai") return <LogicProfileTab settings={settings} />;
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
    return <PrivacyTab saveHistory={settings.save_history} deletionOpen={!!open} />;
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
      <Panel title="Plan usage limits" description={`${MODEL_LABEL} · ${quota.tier === "plan" ? `${quota.planName} plan` : quota.planName}`}>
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
