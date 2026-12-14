"use client";

import { FormPendingSpinner } from "@/components/ui/form-pending-spinner";
import { adminButton } from "@/components/portal/ui";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, useEffect, type ReactNode, type ComponentType } from "react";
import {
  Menu,
  X,
  LogOut,
  Shield,
  LayoutDashboard,
  ListTodo,
  FolderKanban,
  MessageSquare,
  FileText,
  User,
  Activity,
  Inbox,
  LifeBuoy,
  FilePen,
  Receipt,
  Upload,
  Workflow,
  LineChart,
  Circle,
} from "lucide-react";
import { COMPANY } from "@/config/company";
import type { StaffIconKey, StaffNavItemSerializable } from "@/config/staff-nav";

/** Client-only icon registry — never import this mapping from a Server Component. */
const ICON_REGISTRY: Record<StaffIconKey, ComponentType<{ className?: string }>> = {
  "layout-dashboard": LayoutDashboard,
  "list-todo": ListTodo,
  "folder-kanban": FolderKanban,
  "message-square": MessageSquare,
  "file-text": FileText,
  user: User,
  shield: Shield,
  activity: Activity,
  inbox: Inbox,
  "life-buoy": LifeBuoy,
  "file-pen": FilePen,
  receipt: Receipt,
  upload: Upload,
  workflow: Workflow,
  "line-chart": LineChart,
};

function resolveIcon(key: StaffIconKey | string | undefined) {
  if (key && key in ICON_REGISTRY) {
    return ICON_REGISTRY[key as StaffIconKey];
  }
  return Circle;
}

export type StaffShellNavItem = StaffNavItemSerializable;

function StaffNavList({
  navItems,
  pathname,
  onNavigate,
}: {
  navItems: StaffNavItemSerializable[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-0.5 px-2" aria-label="Staff portal">
      {navItems.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        const Icon = resolveIcon(item.iconKey);
        return (
          <Link
            key={item.id || item.href + item.label}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors min-h-[42px] ${
              active
                ? "bg-[#EFF6FF] text-[#1565C0] font-semibold"
                : "text-[#334155] hover:bg-[#F8FAFC]"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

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
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans text-[#121826] antialiased overflow-x-hidden">
      <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-[#DFE7EF] bg-white/95 backdrop-blur-md px-4 sm:px-6 shadow-2xs">
        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#DFE7EF] lg:hidden"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>

        <Link href="/staff/dashboard" className="flex items-center gap-2.5 min-w-0">
          <span className="relative block h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[#DFE7EF] bg-white p-0.5">
            <Image
              src="/images/logos/circular/lit-company-uploaded.png"
              alt=""
              width={36}
              height={36}
              className="h-full w-full object-cover rounded-full"
            />
          </span>
          <span className="truncate text-sm font-bold tracking-tight text-[#0B2545]">
            {COMPANY.displayName}
            <span className="ml-2 hidden rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2 py-0.5 text-[10px] font-semibold text-[#1565C0] sm:inline">
              Staff Workspace
            </span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-3 min-w-0">
          <div className="hidden min-w-0 text-right md:block">
            <p className="truncate text-xs font-semibold text-slate-900">{fullName}</p>
            <p className="truncate text-[11px] text-slate-500">
              {jobTitle}
              {employeeCode ? ` · ${employeeCode}` : ""}
            </p>
          </div>
          <div className="min-w-0 max-w-[40vw] text-right md:hidden">
            <p className="truncate text-xs font-semibold text-slate-900">{fullName.split(" ")[0]}</p>
          </div>
          <Link
            href="/staff/notifications"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            aria-label="Notifications"
          >
            <Activity className="h-4 w-4" />
          </Link>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className={adminButton("secondary", "sm")}
            ><FormPendingSpinner />
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1440px]">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 overflow-y-auto border-r border-slate-200 bg-white py-4 lg:block">
          <div className="mb-3 px-4">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <Shield className="h-3 w-3" />
              Authorized modules
            </p>
          </div>
          <StaffNavList navItems={navItems} pathname={pathname} />
          <div className="mt-6 border-t border-slate-100 px-4 pt-4">
            <p className="truncate text-[11px] text-slate-400">{email}</p>
          </div>
        </aside>

        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-black/30"
              aria-label="Close menu"
              onClick={() => setMobileOpen(false)}
            />
            <div className="absolute left-0 top-0 flex h-full w-72 flex-col bg-white shadow-xl">
              <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
                <span className="text-sm font-semibold">Menu</span>
                <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto py-3">
                <StaffNavList
                  navItems={navItems}
                  pathname={pathname}
                  onNavigate={() => setMobileOpen(false)}
                />
              </div>
            </div>
          </div>
        ) : null}

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
