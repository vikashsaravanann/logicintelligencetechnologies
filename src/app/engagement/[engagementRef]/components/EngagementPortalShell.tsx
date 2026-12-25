"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { SuperAdminInspectButton } from "@/components/shared/SuperAdminInspectButton";
import { PortalFullScreenShell, type PortalNavGroup } from "@/components/portal-shell/PortalFullScreenShell";
import IdentityCorrectionButton from "./IdentityCorrectionButton";

export function EngagementPortalShell({
  engagementId,
  engagementRef,
  companyName,
  completedCount,
  stepCount,
  progressPercent,
  isSuperAdmin,
  isClient,
  children,
}: {
  engagementId: string;
  engagementRef: string;
  companyName: string;
  completedCount: number;
  stepCount: number;
  progressPercent: number;
  isSuperAdmin: boolean;
  isClient: boolean;
  children: ReactNode;
}) {
  const base = `/engagement/${engagementRef}`;

  const groups: PortalNavGroup[] = [
    {
      label: "Engagement Overview",
      items: [
        // Only a client has a Client Workspace. Admins and employees return to theirs.
        ...(isClient ? [{ label: "Client Workspace", href: `/client/dashboard?ref=${encodeURIComponent(engagementRef)}`, iconKey: "briefcase" }] : []),
        { label: `All ${stepCount} Steps`, href: base, iconKey: "layout-dashboard" },
        { label: "Request Correction", href: `${base}/request-correction`, iconKey: "file-edit" },
        { label: "Client Support Desk", href: `${base}/support`, iconKey: "life-buoy" },
      ],
    },
    {
      label: "Scope & Agreement",
      items: [
        { label: "Checklist", href: `${base}/checklist`, iconKey: "clipboard" },
        { label: "Discovery & Scoping", href: `${base}/discovery`, iconKey: "search" },
        { label: "Proposal / Quote", href: `${base}/proposal`, iconKey: "file-spreadsheet" },
        { label: "Acceptance", href: `${base}/acceptance`, iconKey: "check-square" },
        { label: "Statement of Work", href: `${base}/sow`, iconKey: "file-check" },
      ],
    },
    {
      label: "Billing & Build",
      items: [
        { label: "Initial Invoice (50%)", href: `${base}/initial-invoice`, iconKey: "receipt" },
        { label: "Onboarding", href: `${base}/onboarding`, iconKey: "upload" },
        { label: "Technical Spec", href: `${base}/technical-spec`, iconKey: "file-text" },
        { label: "Development Progress", href: `${base}/development`, iconKey: "workflow" },
        { label: "Delivery Acceptance", href: `${base}/delivery-acceptance`, iconKey: "shield" },
        { label: "Final Payment (50%)", href: `${base}/final-payment`, iconKey: "credit-card" },
        { label: "Final Handover", href: `${base}/handover`, iconKey: "sparkles" },
      ],
    },
  ];

  return (
    <PortalFullScreenShell
      portalName={companyName || "Client Engagement"}
      portalBadge={engagementRef}
      homeHref={base}
      groups={groups}
      userSubtitle="Official Engagement Portal · Logic Intelligence Technologies"
      searchPlaceholder="Search lifecycle steps..."
      showSignOut={false}
      headerActions={
        <div className="flex items-center gap-2">
          <SuperAdminInspectButton
            href={`/admin/engagements/${engagementId || engagementRef}`}
            initialIsSuperAdmin={isSuperAdmin}
            title="Super Admin: Inspect Engagement in Admin Lifecycle Controller"
            showBadge
            iconOnPhones
          />
          <IdentityCorrectionButton
            engagementId={engagementId}
            engagementRef={engagementRef}
            currentCompanyName={companyName}
          />
          {isClient ? (
            <Link
              href={`/client/dashboard?ref=${encodeURIComponent(engagementRef)}`}
              className="hidden h-8 items-center rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] px-3 text-xs font-semibold text-[var(--lit-navy,#0B2545)] transition hover:bg-[var(--lit-cloud,#EEF3F8)] md:inline-flex"
            >
              Client Workspace
            </Link>
          ) : null}
          <Link
            href={base}
            className="hidden h-8 items-center rounded-xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-3 text-xs font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] transition hover:opacity-90 sm:inline-flex"
          >
            All {stepCount} Steps
          </Link>
        </div>
      }
      sidebarFooter={
        <div className="space-y-2 px-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--lit-navy,#0B2545)]">
            <span>Engagement Progress</span>
            <span>{progressPercent}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--lit-cloud,#E2E8F0)]">
            <div
              className="h-full rounded-full bg-linear-to-r from-[#1565C0] to-[#1FA9A2] transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-[10.5px]">
            {completedCount} of {stepCount} Steps Completed ·{" "}
            <a href="mailto:hello@logicintelligencetechnologies.in" className="underline hover:opacity-80">
              Contact LIT
            </a>
          </p>
        </div>
      }
    >
      {children}
    </PortalFullScreenShell>
  );
}
