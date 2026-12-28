"use client";

import Link from "next/link";
import { Bell, ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { COMPANY } from "@/config/company";
import { ClientSearchBar } from "./client-search-bar";
import { PortalFullScreenShell, type PortalNavGroup } from "@/components/portal-shell/PortalFullScreenShell";

const CLIENT_GROUPS: PortalNavGroup[] = [
  {
    label: "Workspace",
    items: [
      { label: "Dashboard", href: "/client/dashboard", iconKey: "layout-dashboard" },
      { label: "Projects", href: "/client/projects", iconKey: "briefcase" },
      { label: "Tasks", href: "/client/actions", iconKey: "check-square" },
      { label: "Notifications", href: "/client/notifications", iconKey: "bell" },
    ],
  },
  {
    label: "Papers and calls",
    items: [
      { label: "Documents", href: "/client/documents", iconKey: "file-text" },
      { label: "Invoices", href: "/client/invoices", iconKey: "receipt" },
      { label: "Meetings", href: "/client/meetings", iconKey: "calendar" },
    ],
  },
  {
    label: "Help",
    items: [
      { label: "Messages", href: "/client/messages", iconKey: "message-square" },
      { label: "Support", href: "/client/support", iconKey: "help-circle" },
      { label: "Settings", href: "/settings", iconKey: "settings" },
    ],
  },
];

export function ClientPortalShell({ children }: { children: ReactNode }) {
  return (
    <PortalFullScreenShell
      portalName="Client Workspace"
      homeHref="/client/dashboard"
      groups={CLIENT_GROUPS}
      userSubtitle={COMPANY.displayName}
      searchPlaceholder="Search the menu"
      headerActions={
        <div className="flex items-center gap-2">
          <div className="hidden w-56 lg:block">
            <ClientSearchBar />
          </div>
          <Link
            href="/client/notifications"
            className="grid h-11 w-11 place-items-center rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] text-[var(--lit-ink,#121826)] transition hover:bg-[var(--lit-cloud,#EEF3F8)]"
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
              Only for you
            </span>
          </div>
          <div className="flex items-center justify-between text-[10.5px]">
            <span>© {new Date().getFullYear()} LIT</span>
            <Link
              href="/"
              className="inline-flex items-center gap-1 hover:text-[var(--lit-navy,#0B2545)]"
            >
              <span>Our website</span>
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
