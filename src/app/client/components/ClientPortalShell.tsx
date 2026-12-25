"use client";

import Link from "next/link";
import { Bell, ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { COMPANY } from "@/config/company";
import { ClientSearchBar } from "./client-search-bar";
import { SuperAdminInspectButton } from "@/components/shared/SuperAdminInspectButton";
import { PortalFullScreenShell, type PortalNavGroup } from "@/components/portal-shell/PortalFullScreenShell";

const CLIENT_GROUPS: PortalNavGroup[] = [
  {
    label: "Workspace",
    items: [
      { label: "Dashboard", href: "/client/dashboard", iconKey: "layout-dashboard" },
      { label: "Milestone Journey", href: "/client/dashboard#milestones", iconKey: "git-branch" },
      { label: "Approvals & Tasks", href: "/client/actions", iconKey: "check-square" },
      { label: "Notifications", href: "/client/notifications", iconKey: "bell" },
    ],
  },
  {
    label: "Delivery & Commercial",
    items: [
      { label: "Projects", href: "/client/projects", iconKey: "briefcase" },
      { label: "Meetings & Scoping", href: "/client/meetings", iconKey: "calendar" },
      { label: "Change Requests (RFC)", href: "/client/change-requests", iconKey: "file-edit" },
      { label: "Documents", href: "/client/documents", iconKey: "file-text" },
      { label: "Invoices & Billing", href: "/client/invoices", iconKey: "receipt" },
    ],
  },
  {
    label: "Support & Settings",
    items: [
      { label: "Messages", href: "/client/messages", iconKey: "message-square" },
      { label: "Support Tickets", href: "/client/support", iconKey: "help-circle" },
      { label: "Settings", href: "/settings", iconKey: "settings" },
    ],
  },
];

export function ClientPortalShell({
  isSuperAdmin,
  children,
}: {
  isSuperAdmin: boolean;
  children: ReactNode;
}) {
  return (
    <PortalFullScreenShell
      portalName="Client Workspace"
      portalBadge="Client Portal"
      homeHref="/client/dashboard"
      groups={CLIENT_GROUPS}
      userSubtitle={COMPANY.displayName}
      searchPlaceholder="Search client workspace..."
      headerActions={
        <div className="flex items-center gap-2">
          <div className="hidden w-56 lg:block">
            <ClientSearchBar />
          </div>
          <SuperAdminInspectButton
            href="/admin/clients"
            initialIsSuperAdmin={isSuperAdmin}
            title="Super Admin: Inspect Clients in Admin Control Center"
            showBadge
            iconOnPhones
          />
          <Link
            href="/client/notifications"
            className="grid h-8 w-8 place-items-center rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] text-[var(--lit-ink,#121826)] transition hover:bg-[var(--lit-cloud,#EEF3F8)]"
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4 text-[var(--lit-teal,#1FA9A2)]" aria-hidden />
          </Link>
        </div>
      }
      sidebarFooter={
        <div className="space-y-2 px-1">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="font-mono text-[10.5px] font-semibold text-[var(--lit-navy,#0B2545)]">
              Your private portal
            </span>
          </div>
          <div className="flex items-center justify-between text-[10.5px]">
            <span>© {new Date().getFullYear()} LIT</span>
            <Link
              href="/"
              className="inline-flex items-center gap-1 hover:text-[var(--lit-navy,#0B2545)]"
            >
              <span>Main Site</span>
              <ExternalLink className="h-2.5 w-2.5" aria-hidden />
            </Link>
          </div>
        </div>
      }
    >
      {children}
    </PortalFullScreenShell>
  );
}
