"use client";

import Link from "next/link";
import { Activity } from "lucide-react";
import type { ReactNode } from "react";
import type { StaffNavItemSerializable } from "@/config/staff-nav";
import { PortalFullScreenShell, type PortalNavGroup } from "@/components/portal-shell/PortalFullScreenShell";

export type StaffShellNavItem = StaffNavItemSerializable;

/**
 * Full-screen Staff Workspace shell styled directly from /logic Settings:
 * split-pane 272px grouped sidebar on desktop/tablet, rounded-[26px] drill-down list on mobile,
 * and shared Light/Dark theme switcher.
 */
export function StaffShell({
  fullName,
  jobTitle,
  department,
  employeeCode,
  email,
  navItems,
  children,
}: {
  fullName: string;
  jobTitle: string;
  department: string;
  employeeCode: string | null;
  email: string | null;
  navItems: StaffNavItemSerializable[];
  children: ReactNode;
}) {
  const workspaceItems = navItems.filter((i) => !i.href.startsWith("/staff/settings") && i.href !== "/staff/profile");
  const accountItems = navItems.filter((i) => i.href.startsWith("/staff/settings") || i.href === "/staff/profile");

  const groups: PortalNavGroup[] = [
    {
      label: "Staff Workspace",
      items: workspaceItems.map((item) => ({
        label: item.label,
        href: item.href,
        iconKey: item.iconKey,
      })),
    },
  ];

  if (accountItems.length > 0) {
    groups.push({
      label: "Security & Profile",
      items: accountItems.map((item) => ({
        label: item.label,
        href: item.href,
        iconKey: item.iconKey,
      })),
    });
  }

  return (
    <PortalFullScreenShell
      portalName="Staff Workspace"
      portalBadge={department}
      homeHref="/staff/dashboard"
      groups={groups}
      userEmail={email}
      userSubtitle={`${fullName} · ${jobTitle}${employeeCode ? ` (${employeeCode})` : ""}`}
      searchPlaceholder="Search staff modules..."
      headerActions={
        <Link
          href="/staff/notifications"
          className="grid h-8 w-8 place-items-center rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] text-[var(--lit-ink,#121826)] transition hover:bg-[var(--lit-cloud,#EEF3F8)]"
          aria-label="Notifications"
        >
          <Activity className="h-4 w-4" aria-hidden />
        </Link>
      }
      sidebarFooter={
        <div className="space-y-1 px-1">
          <p className="truncate font-semibold text-[var(--lit-navy,#0B2545)]">{fullName}</p>
          <p className="truncate text-[11px]">{jobTitle}</p>
        </div>
      }
    >
      {children}
    </PortalFullScreenShell>
  );
}
