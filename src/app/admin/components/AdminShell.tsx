import type { ReactNode } from "react";
import { navViewForRole } from "@/config/admin-nav";
import { ROLE_LABELS, type StaffRole } from "@/config/roles";
import { PortalFullScreenShell, type PortalIconKey, type PortalNavGroup } from "@/components/portal-shell/PortalFullScreenShell";

function iconForAdminHref(href: string): PortalIconKey {
  if (href.includes("analytics")) return "line-chart";
  if (href.includes("leads-sheet")) return "file-spreadsheet";
  if (href.includes("intake") || href.includes("leads")) return "inbox";
  if (href.includes("beta")) return "sparkles";
  if (href.includes("career")) return "briefcase";
  if (href.includes("booking")) return "calendar";
  if (href.includes("clients")) return "users";
  if (href.includes("projects")) return "workflow";
  if (href.includes("checklist")) return "clipboard";
  if (href.includes("documents")) return "file-text";
  if (href.includes("onboarding")) return "upload";
  if (href.includes("proposals")) return "file-pen";
  if (href.includes("agreements")) return "file-check";
  if (href.includes("quotations")) return "file-spreadsheet";
  if (href.includes("invoices")) return "receipt";
  if (href.includes("payments")) return "credit-card";
  if (href.includes("subscriptions")) return "tag";
  if (href.includes("messages")) return "message-square";
  if (href.includes("support")) return "life-buoy";
  if (href.includes("emails")) return "mail";
  if (href.includes("status")) return "activity";
  if (href.includes("seo")) return "globe";
  if (href.includes("company")) return "building";
  if (href.includes("workspaces")) return "folder-kanban";
  if (href.includes("team")) return "shield";
  if (href.includes("audit")) return "lock";
  if (href.endsWith("/bin")) return "trash";
  return "gauge";
}

/**
 * Full-screen Admin Control Center chrome styled directly from /logic Settings:
 * persistent 272px grouped sidebar on md+, clean rounded-[26px] mobile drill-down drawer,
 * live section search, and unified Light/Dark theme parity.
 */
export function AdminShell({
  role,
  email,
  children,
}: {
  role: StaffRole;
  email: string | null;
  children: ReactNode;
}) {
  const rawGroups = navViewForRole(role);
  const groups: PortalNavGroup[] = rawGroups.map((g) => ({
    label: g.label,
    items: g.items.map((i) => ({
      label: i.label,
      href: i.href,
      iconKey: iconForAdminHref(i.href),
    })),
  }));

  return (
    <PortalFullScreenShell
      portalName="Admin Control Center"
      portalBadge={ROLE_LABELS[role]}
      homeHref="/admin/command-center"
      groups={groups}
      userEmail={email}
      userSubtitle="Logic Intelligence Technologies"
      searchPlaceholder="Search admin sections..."
      sidebarFooter={
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Super Admin Governance
          </span>
        </div>
      }
    >
      {children}
    </PortalFullScreenShell>
  );
}
