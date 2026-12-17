"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, Sparkles } from "lucide-react";
import type { SettingsBootstrapPayload } from "@/lib/logic/settings-bootstrap";
import { resolveTab, SETTINGS_TABS } from "../settings-tabs";
import { SettingsClose } from "./settings-modal";
import { SettingsList, SettingsNav } from "./settings-nav";
import { SettingsStoreProvider } from "./settings-store";
import { useOpenWebsitePlans } from "@/features/logic-ai/desktop/useDesktopShell";
import { Panel } from "./settings-ui";
import { AccountTab } from "./account-tab";
import { BillingTab } from "./billing-tab";
import { ProjectsTab } from "./projects-tab";
import { SupportTab } from "./support-tab";
import { ApiKeysTab } from "./api-keys-tab";
import { PluginsTab } from "./plugins-tab";
import { PrivacyTab } from "./privacy-tab";
import { AppearanceTab, CapabilitiesTab, CodeTab, LogicProfileTab, WellbeingTab } from "./preference-tabs";
import { UsageAnalytics } from "./usage-analytics";
import { AvatarStudioTab } from "./avatar-tab";
import { NotificationsTab } from "./notifications-tab";
import { CustomAssistantsStudioTab, TasksManagerTab } from "./tasks-and-assistants-tabs";
import { LoginHistoryTab, PrivacyHelpHubTab, PublicLinksAndKeysTab, UserAndUsageIdTab } from "./login-history-privacy-tabs";
import { AboutProductTab, HelpCentreTab, HelpHubTab, ReportProblemTab } from "./support-help-about-tabs";
import { BrowserTab, ImproveModelPanel, LogicApiKeysPanel, PersonalIntelligenceTab, ThemeRow, VoiceTab, ImportMemoryTab, WelcomeTourRow } from "./logic-tabs";

export function SettingsClientShell({
  initialTab,
  initialShowList,
  inModal,
  initialBootstrap,
}: {
  initialTab: string;
  initialShowList: boolean;
  inModal: boolean;
  initialBootstrap: SettingsBootstrapPayload;
}) {
  const [activeTab, setActiveTab] = useState(() => resolveTab(initialTab));
  const [showList, setShowList] = useState(initialShowList);
  const contentRef = useRef<HTMLElement>(null);

  const current = SETTINGS_TABS.find((t) => t.id === activeTab) ?? SETTINGS_TABS[0];

  const selectTab = useCallback((rawTab: string, opts?: { showList?: boolean }) => {
    const nextShowList = Boolean(opts?.showList);
    const resolved = nextShowList ? "account" : resolveTab(rawTab);
    setActiveTab(resolved);
    setShowList(nextShowList);
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
    if (typeof window !== "undefined") {
      // Update only the hash so Next.js `usePathname()` does not trigger route transitions or exit @modal.
      const basePath = window.location.pathname || "/settings";
      const nextUrl = nextShowList ? basePath : `${basePath}#${resolved}`;
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  }, []);

  useEffect(() => {
    const hash = typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "";
    const resolved = resolveTab(hash || initialTab);
    setActiveTab(resolved);
    setShowList(hash ? false : initialShowList);
  }, [initialTab, initialShowList]);

  return (
    <SettingsStoreProvider
      initial={initialBootstrap}
      activeTab={activeTab}
      showList={showList}
      selectTab={selectTab}
    >
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--lit-border-light,#DFE7EF)] px-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-1">
            {!showList ? (
              <button
                type="button"
                onClick={() => selectTab("account", { showList: true })}
                className="grid h-10 w-10 place-items-center rounded-full text-[var(--lit-ink)] hover:bg-[var(--lit-cloud)] md:hidden"
                aria-label="All settings"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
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
            <SettingsNav active={activeTab} pro={initialBootstrap.pro} onSelect={(id) => selectTab(id)} />
          </aside>

          {showList ? (
            <section className="min-w-0 flex-1 overflow-y-auto overscroll-contain bg-[var(--lit-cloud,#F1F4F8)]/70 px-3 py-5 backdrop-blur-md md:hidden">
              <SettingsList pro={initialBootstrap.pro} onSelect={(id) => selectTab(id)} />
            </section>
          ) : null}

          <section
            ref={contentRef}
            aria-labelledby="settings-section-title"
            className={`${showList ? "hidden md:block" : ""} min-w-0 flex-1 overflow-y-auto overscroll-contain bg-[var(--lit-cloud,#F7F9FC)]/60 px-4 py-5 sm:px-7 sm:py-6`}
          >
            <div className="mx-auto w-full max-w-[760px]">
              <h2 id="settings-section-title" className="mb-4 hidden text-[20px] font-semibold tracking-tight text-[var(--lit-navy)] md:block">
                {current.label}
              </h2>
              <TabPanel activeTab={activeTab} data={initialBootstrap} />
            </div>
          </section>
        </div>
      </div>
    </SettingsStoreProvider>
  );
}

function TabPanel({ activeTab, data }: { activeTab: string; data: SettingsBootstrapPayload }) {
  const openWebsitePlans = useOpenWebsitePlans();
  switch (activeTab) {
    case "account":
      return (
        <AccountTab
          userId={data.account.userId}
          email={data.account.email}
          emailVerified={data.account.emailVerified}
          memberSince={data.account.memberSince}
          fullName={data.account.fullName}
          callMe={data.account.callMe}
          companyName={data.account.companyName}
          phoneNumber={data.account.phoneNumber}
          customPhotoUrl={data.account.customPhotoUrl}
          providerPhotoUrl={data.account.providerPhotoUrl}
          linkedProviders={data.account.linkedProviders}
        />
      );

    case "billing":
      if (!data.portal) {
        return <p className="text-[14px] text-[var(--lit-text-muted)]">Please confirm your email address to see this section.</p>;
      }
      return (
        <div className="space-y-6">
          <Panel title="Plan">
            <div className="flex items-center gap-4 px-5 py-5 sm:px-6">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[var(--lit-btn-solid-bg,#0B2545)] text-[var(--lit-btn-solid-fg,#FFFFFF)]">
                <Sparkles className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold text-[var(--lit-navy)]">
                  {data.quota.tier === "plan" ? `Logic Super Intelligence ${data.quota.planName}` : data.quota.planName}
                </p>
                <p className="text-[13px] text-[var(--lit-text-muted)]">
                  {data.quota.until
                    ? `Active until ${new Date(data.quota.until).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })} · renew any time from Plans`
                    : "Included with your Logic Intelligence Technologies account"}
                  {` · usage resets every ${data.quota.sessionHours} hours`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openWebsitePlans()}
                className="shrink-0 rounded-lg bg-[var(--lit-btn-solid-bg,#0B2545)] px-3.5 py-2 text-[13px] font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] hover:opacity-90"
              >
                {data.quota.tier === "plan" ? "Manage plan" : "Upgrade"}
              </button>
            </div>
          </Panel>
          <BillingTab payments={data.portal.payments} bookings={data.portal.bookings} invoices={data.portal.invoices} />
          <ProjectsTab engagements={data.portal.engagements} projects={data.portal.projects} quotations={data.portal.quotations} />
        </div>
      );

    case "support":
      if (!data.portal) {
        return <p className="text-[14px] text-[var(--lit-text-muted)]">Please confirm your email address to see this section.</p>;
      }
      return <SupportTab tickets={data.portal.supportTickets} />;

    case "usage":
      return <UsageAnalytics {...data.usageAnalytics} userEmail={data.account.email} />;

    case "notifications":
      return <NotificationsTab initialDesktopPrefs={data.prefs.desktop} />;

    case "personal-intelligence":
      return (
        <PersonalIntelligenceTab pro={data.pro} prefs={data.prefs}>
          <LogicProfileTab settings={data.settings} />
        </PersonalIntelligenceTab>
      );

    case "avatar":
      return (
        <AvatarStudioTab
          initialConfig={data.prefs.avatar ?? null}
          photoUrl={data.account.customPhotoUrl ?? data.account.providerPhotoUrl}
          name={data.account.fullName}
          email={data.account.email}
          tier={data.quota.tier}
          planId={data.quota.planId}
        />
      );

    case "task":
      return <TasksManagerTab pro={data.pro} prefs={data.prefs} />;

    case "assistants":
      return <CustomAssistantsStudioTab limit={data.assistantMax} />;

    case "appearance":
      return (
        <div className="space-y-6">
          <Panel title="Theme & Welcome">
            <ThemeRow initial={data.prefs.theme ?? "system"} />
            <WelcomeTourRow />
          </Panel>
          <AppearanceTab
            settings={data.settings}
            initialContextWindow={data.prefs.contextWindow === "1m" ? "1m" : "400k"}
            initialDesktopPrefs={data.prefs.desktop}
          />
        </div>
      );

    case "voice":
      return <VoiceTab pro={data.pro} prefs={data.prefs} />;

    case "browser":
      return <BrowserTab pro={data.pro} prefs={data.prefs} />;

    case "capabilities":
      return <CapabilitiesTab settings={data.settings} />;

    case "wellbeing":
      return <WellbeingTab settings={data.settings} quota={data.quota.perWeek} usedToday={data.usedToday} />;

    case "connectors":
    case "plugins":
      return <PluginsTab defaultEmail={data.account.email} defaultName={data.account.fullName} />;

    case "code":
      return <CodeTab settings={data.settings} />;

    case "api-keys":
      return (
        <div className="space-y-6">
          <LogicApiKeysPanel />
          <ApiKeysTab initialKeys={data.providerKeys} configured={data.byokConfigured} />
        </div>
      );

    case "privacy":
      return (
        <div className="space-y-6">
          <ImproveModelPanel initial={data.prefs.improveModel === true} />
          <PrivacyTab saveHistory={data.settings.save_history} deletionOpen={data.deletionOpen} />
        </div>
      );

    case "login-history":
      return <LoginHistoryTab />;

    case "import-memory":
      return <ImportMemoryTab pro={data.pro} />;

    case "public-links":
      return <PublicLinksAndKeysTab />;

    case "privacy-hub":
      return <PrivacyHelpHubTab saveHistory={data.settings.save_history} improveModel={data.prefs.improveModel === true} />;

    case "usage-id":
      return <UserAndUsageIdTab userId={data.userId} />;

    case "report":
      return <ReportProblemTab />;

    case "help-hub":
      return <HelpHubTab />;

    case "help":
      return <HelpCentreTab />;

    case "about":
    default:
      return <AboutProductTab />;
  }
}
