"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Briefcase, ClipboardList, MessageSquare, Receipt, User } from "lucide-react";
import ProfileForm from "../profile-form";
import type { PortalData } from "../actions/portal";
import { ProjectsTab } from "./projects-tab";
import { BillingTab } from "./billing-tab";
import { SupportTab } from "./support-tab";
import { OnboardingTab } from "./onboarding-tab";

type TabId = "profile" | "projects" | "billing" | "support" | "onboarding";

interface PortalTabsProps {
  portalData: Omit<PortalData, "user">;
  profileDetails: { fullName: string; email: string; companyName: string; phoneNumber: string };
  initialTab?: TabId;
}

export function PortalTabs({ portalData: d, profileDetails, initialTab = "profile" }: PortalTabsProps) {
  const [active, setActive] = useState<TabId>(initialTab);

  const tabs: { id: TabId; label: string; icon: typeof User; count?: number }[] = [
    { id: "profile", label: "Details", icon: User },
    { id: "projects", label: "Projects", icon: Briefcase, count: d.engagements.length + d.projects.length + d.quotations.length },
    { id: "billing", label: "Billing", icon: Receipt, count: d.payments.length + d.invoices.length },
    { id: "support", label: "Support", icon: MessageSquare, count: d.supportTickets.length },
    { id: "onboarding", label: "Onboarding", icon: ClipboardList, count: d.onboarding.length },
  ];

  const select = (id: TabId) => {
    setActive(id);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", id);
    window.history.replaceState(null, "", url.toString());
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <nav aria-label="Profile sections" className="grid grid-cols-5 gap-1 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-1.5 shadow-2xs">
        {tabs.map((t) => {
          const on = active === t.id;
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => select(t.id)}
              aria-pressed={on}
              className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-center text-[10.5px] font-semibold leading-tight transition-colors sm:min-h-12 sm:flex-row sm:gap-2 sm:text-xs ${
                on ? "text-white" : "text-[var(--lit-text-muted,#52677C)] hover:bg-[var(--lit-cloud,#F7F9FC)] hover:text-[var(--lit-navy,#0B2545)]"
              }`}
            >
              {on ? (
                <motion.span layoutId="profile-tab-pill" className="absolute inset-0 rounded-xl bg-[var(--lit-navy,#0B2545)] shadow-xs" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
              ) : null}
              <Icon className="relative h-4 w-4 shrink-0" aria-hidden />
              <span className="relative">{t.label}</span>
              {t.count ? (
                <span className={`relative hidden rounded-full px-1.5 text-[10px] sm:inline ${on ? "bg-white/20" : "bg-slate-100 text-slate-600"}`}>{t.count}</span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="min-h-[360px] w-full min-w-0">
        <AnimatePresence mode="wait">
          <motion.div key={active} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
            {active === "profile" ? (
              <ProfileForm
                initialFullName={profileDetails.fullName}
                email={profileDetails.email}
                initialCompanyName={profileDetails.companyName}
                initialPhoneNumber={profileDetails.phoneNumber}
              />
            ) : active === "projects" ? (
              <ProjectsTab engagements={d.engagements} projects={d.projects} quotations={d.quotations} />
            ) : active === "billing" ? (
              <BillingTab payments={d.payments} bookings={d.bookings} invoices={d.invoices} />
            ) : active === "support" ? (
              <SupportTab tickets={d.supportTickets} />
            ) : (
              <OnboardingTab onboarding={d.onboarding} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
