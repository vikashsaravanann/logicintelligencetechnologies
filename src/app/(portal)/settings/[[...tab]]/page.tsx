import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import {
  Activity,
  Bell,
  Briefcase,
  ClipboardList,
  Code2,
  CreditCard,
  HeartPulse,
  KeyRound,
  LifeBuoy,
  Palette,
  Plug,
  Shield,
  Sparkles,
  ToggleRight,
  User,
  type LucideIcon,
} from "lucide-react";
import AuthNavControl from "@/components/layout/auth-nav-control";
import { BYOK_PROVIDERS } from "@/config/logic-ai";
import { PLUGINS } from "@/config/plugins";
import { isByokConfigured } from "@/lib/logic/crypto";
import { dailyLimitFor, db, getSignedInUser, loadSettings, todayIST } from "@/lib/logic/server";
import { getUserPortalData } from "../actions/portal";
import ProfileForm from "../profile-form";
import { AvatarUploader } from "../components/avatar-uploader";
import { BillingTab } from "../components/billing-tab";
import { ProjectsTab } from "../components/projects-tab";
import { SupportTab } from "../components/support-tab";
import { OnboardingTab } from "../components/onboarding-tab";
import { ApiKeysTab } from "../components/api-keys-tab";
import { PluginsTab } from "../components/plugins-tab";
import { PrivacyTab } from "../components/privacy-tab";
import { AppearanceTab, CapabilitiesTab, CodeTab, LogicProfileTab, NotificationsTab, WellbeingTab } from "../components/preference-tabs";
import { Panel } from "../components/settings-ui";

export const dynamic = "force-dynamic";

type Tab = { id: string; label: string; icon: LucideIcon };
const GROUPS: { label: string; tabs: Tab[] }[] = [
  {
    label: "Account",
    tabs: [
      { id: "account", label: "Account", icon: User },
      { id: "billing", label: "Billing", icon: CreditCard },
      { id: "projects", label: "Projects", icon: Briefcase },
      { id: "onboarding", label: "Onboarding", icon: ClipboardList },
      { id: "support", label: "Support", icon: LifeBuoy },
    ],
  },
  {
    label: "Logic AI",
    tabs: [
      { id: "usage", label: "Usage", icon: Activity },
      { id: "your-logic-ai", label: "Your Logic AI", icon: Sparkles },
      { id: "capabilities", label: "Capabilities", icon: ToggleRight },
      { id: "code", label: "Code", icon: Code2 },
      { id: "api-keys", label: "API Keys", icon: KeyRound },
      { id: "plugins", label: "Plugins", icon: Plug },
    ],
  },
  {
    label: "Preferences",
    tabs: [
      { id: "appearance", label: "Appearance", icon: Palette },
      { id: "notifications", label: "Notifications", icon: Bell },
      { id: "privacy", label: "Privacy", icon: Shield },
      { id: "wellbeing", label: "Well-being", icon: HeartPulse },
    ],
  },
];
const ALL = GROUPS.flatMap((g) => g.tabs);

export async function generateMetadata({ params }: { params: Promise<{ tab?: string[] }> }): Promise<Metadata> {
  const id = (await params).tab?.[0] ?? "account";
  const tab = ALL.find((t) => t.id === id);
  return { title: tab ? `${tab.label} · Settings` : "Settings", robots: { index: false, follow: false } };
}

function exactIlike(v: string): string {
  return v.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export default async function SettingsPage({ params }: { params: Promise<{ tab?: string[] }> }) {
  const parts = (await params).tab ?? [];
  const active = parts[0] ?? "account";
  if (parts.length > 1 || !ALL.some((t) => t.id === active)) notFound();
  const user = await getSignedInUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/settings/${active}`)}`);
  const current = ALL.find((t) => t.id === active)!;

  return (
    <div className="min-h-dvh bg-[var(--lit-cloud,#F7F9FC)]">
      <header className="sticky top-0 z-30 border-b border-[var(--lit-border-light,#DFE7EF)] bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2" aria-label="Logic Intelligence Technologies home">
            <Image src="/apple-icon.png" alt="" width={28} height={28} className="h-7 w-7 rounded-lg" />
            <span className="hidden truncate text-[14px] font-bold text-[var(--lit-navy,#0B2545)] sm:inline">Logic Intelligence Technologies</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/logic/new" className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lit-border-light)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--lit-navy)] hover:bg-[var(--lit-cloud)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--lit-teal,#1FA9A2)]" /> Logic AI
            </Link>
            <div className="lg:hidden">
              <AuthNavControl mobile />
            </div>
            <AuthNavControl />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
        <nav aria-label="Settings sections" className="min-w-0">
          <h1 className="mb-4 text-2xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)] lg:mb-6">Settings</h1>
          {/* Phones and tablets: one scrollable row */}
          <ul className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:hidden">
            {ALL.map((t) => (
              <li key={t.id} className="shrink-0">
                <Link
                  href={`/settings/${t.id}`}
                  aria-current={t.id === active ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium ${t.id === active ? "border-[var(--lit-navy)] bg-[var(--lit-navy,#0B2545)] text-white" : "border-[var(--lit-border-light)] bg-white text-[var(--lit-ink)]"}`}
                >
                  <t.icon className="h-3.5 w-3.5" /> {t.label}
                </Link>
              </li>
            ))}
          </ul>
          {/* Laptop and up: grouped list */}
          <div className="hidden space-y-5 lg:block">
            {GROUPS.map((g) => (
              <div key={g.label}>
                <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">{g.label}</p>
                <ul className="space-y-0.5">
                  {g.tabs.map((t) => (
                    <li key={t.id}>
                      <Link
                        href={`/settings/${t.id}`}
                        aria-current={t.id === active ? "page" : undefined}
                        className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] ${t.id === active ? "bg-white font-semibold text-[var(--lit-navy,#0B2545)] shadow-xs" : "text-[var(--lit-ink)] hover:bg-white/70"}`}
                      >
                        <t.icon className={`h-4 w-4 ${t.id === active ? "text-[var(--lit-blue,#1565C0)]" : "text-[var(--lit-text-muted)]"}`} /> {t.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        <main id="main-content" className="min-w-0">
          <h2 className="sr-only">{current.label}</h2>
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          <TabContent tab={active} user={user as any} />
        </main>
      </div>
    </div>
  );
}

async function TabContent({ tab, user }: { tab: string; user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> } & Parameters<typeof dailyLimitFor>[0] }) {
  if (tab === "account") {
    const { data: profile } = await db.from("profiles").select("full_name, company_name, phone_number, avatar_url").eq("id", user.id).maybeSingle();
    const fullName = profile?.full_name || (user.user_metadata?.full_name as string | undefined) || "";
    const initial = (fullName.charAt(0) || user.email?.charAt(0) || "U").toUpperCase();
    return (
      <div className="space-y-6">
        <Panel title="Profile picture" description="Shown in the menu and in Logic AI.">
          <div className="flex justify-center px-5 py-6">
            <AvatarUploader customUrl={profile?.avatar_url ?? null} providerUrl={(user.user_metadata?.avatar_url as string | undefined) ?? null} initial={initial} name={fullName} />
          </div>
        </Panel>
        <ProfileForm initialFullName={fullName} email={user.email ?? ""} initialCompanyName={profile?.company_name ?? ""} initialPhoneNumber={profile?.phone_number ?? ""} />
      </div>
    );
  }

  if (tab === "billing" || tab === "projects" || tab === "support" || tab === "onboarding") {
    const d = await getUserPortalData();
    if (!d) return <p className="text-[14px] text-[var(--lit-text-muted)]">Please confirm your email address to see this section.</p>;
    if (tab === "billing") return <BillingTab payments={d.payments} bookings={d.bookings} invoices={d.invoices} />;
    if (tab === "projects") return <ProjectsTab engagements={d.engagements} projects={d.projects} quotations={d.quotations} />;
    if (tab === "support") return <SupportTab tickets={d.supportTickets} />;
    return <OnboardingTab onboarding={d.onboarding} />;
  }

  if (tab === "api-keys") {
    const { data } = await db.from("user_provider_keys").select("provider, last4, status, models, last_used_at").eq("user_id", user.id).order("provider");
    return <ApiKeysTab initialKeys={data ?? []} configured={isByokConfigured()} />;
  }

  if (tab === "plugins") {
    const { data } = await db.from("support_tickets").select("subject").eq("user_id", user.id).eq("source", "plugin_request").not("status", "in", "(Resolved,Closed)");
    const subjects = ((data ?? []) as { subject: string }[]).map((r) => r.subject);
    return <PluginsTab requested={PLUGINS.filter((p) => subjects.some((s) => s.includes(p.name))).map((p) => p.id)} />;
  }

  if (tab === "usage") return <UsageTab user={user} />;

  const settings = await loadSettings(user.id);
  if (tab === "appearance") return <AppearanceTab settings={settings} />;
  if (tab === "your-logic-ai") return <LogicProfileTab settings={settings} />;
  if (tab === "capabilities") return <CapabilitiesTab settings={settings} />;
  if (tab === "code") return <CodeTab settings={settings} />;
  if (tab === "wellbeing") return <WellbeingTab settings={settings} quota={(await dailyLimitFor(user)).limit} />;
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

async function UsageTab({ user }: { user: { id: string } & Parameters<typeof dailyLimitFor>[0] }) {
  const since = new Date(Date.now() - 29 * 86_400_000 + 5.5 * 3600_000).toISOString().slice(0, 10);
  const [{ data: rows }, quota, { data: keys }, { count: chats }] = await Promise.all([
    db.from("logic_usage_daily").select("day, messages, byok_messages, tokens").eq("user_id", user.id).gte("day", since).order("day"),
    dailyLimitFor(user),
    db.from("user_provider_keys").select("provider, last_used_at").eq("user_id", user.id),
    db.from("logic_conversations").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);
  const list = (rows ?? []) as { day: string; messages: number; byok_messages: number; tokens: number }[];
  const today = list.find((r) => r.day === todayIST());
  const used = today?.messages ?? 0;
  const pct = Math.min(100, Math.round((used / quota.limit) * 100));
  const total = list.reduce((s, r) => s + r.messages + r.byok_messages, 0);
  const byok = list.reduce((s, r) => s + r.byok_messages, 0);
  const days: { day: string; n: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000 + 5.5 * 3600_000).toISOString().slice(0, 10);
    const r = list.find((x) => x.day === d);
    days.push({ day: d, n: (r?.messages ?? 0) + (r?.byok_messages ?? 0) });
  }
  const max = Math.max(1, ...days.map((d) => d.n));

  return (
    <div className="space-y-6">
      <Panel title="Today" description={`Your account includes ${quota.limit} Logic AI messages a day${quota.tier === "client" ? " as an LIT client" : ""}. The count resets at midnight India time.`}>
        <div className="px-5 py-5 sm:px-6">
          <div className="flex items-baseline justify-between">
            <p className="text-[28px] font-bold tracking-tight text-[var(--lit-navy)]">{used}<span className="text-[15px] font-medium text-[var(--lit-text-muted)]"> / {quota.limit} messages</span></p>
            <p className="text-[13px] text-[var(--lit-text-muted)]">{pct}% used</p>
          </div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--lit-cloud,#EEF3F8)]" role="progressbar" aria-valuenow={used} aria-valuemin={0} aria-valuemax={quota.limit} aria-label="Messages used today">
            <div className={`h-full rounded-full ${pct >= 90 ? "bg-amber-500" : "bg-[var(--lit-blue,#1565C0)]"}`} style={{ width: `${pct}%` }} />
          </div>
          {today?.byok_messages ? <p className="mt-2 text-[12.5px] text-[var(--lit-text-muted)]">Plus {today.byok_messages} messages today with your own API keys.</p> : null}
        </div>
      </Panel>

      <Panel title="Last 30 days">
        <div className="px-5 py-5 sm:px-6">
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { k: "Messages", v: total },
              { k: "With your keys", v: byok },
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

      <Panel title="Your API keys">
        {(keys ?? []).length === 0 ? (
          <p className="px-5 py-4 text-[13px] text-[var(--lit-text-muted)] sm:px-6">
            None saved. <Link href="/settings/api-keys" className="font-medium text-[var(--lit-blue)] underline">Add your own key</Link> to use more models without a daily limit from LIT.
          </p>
        ) : (
          ((keys ?? []) as { provider: string; last_used_at: string | null }[]).map((k) => (
            <div key={k.provider} className="flex items-center justify-between px-5 py-3 text-[13.5px] sm:px-6">
              <span>{BYOK_PROVIDERS.find((p) => p.id === k.provider)?.label ?? k.provider}</span>
              <span className="text-[var(--lit-text-muted)]">{k.last_used_at ? `Last used ${new Date(k.last_used_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : "Not used yet"}</span>
            </div>
          ))
        )}
      </Panel>
    </div>
  );
}
