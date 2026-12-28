"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Activity,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CheckSquare,
  ChevronRight,
  Circle,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  FileEdit,
  FilePen,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Gauge,
  GitBranch,
  Globe,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  LineChart,
  ListTodo,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Receipt,
  Search,
  Settings,
  Shield,
  Sparkles,
  Tag,
  Terminal,
  Trash2,
  Upload,
  User,
  Users,
  Wallet,
  Workflow,
  X,
} from "lucide-react";
import { PortalThemePill, PortalThemeRoot } from "./PortalThemeSwitch";
import { COMPANY } from "@/config/company";
import { isActiveNav } from "@/config/admin-nav";
import { rememberSettingsReturn } from "@/lib/ui/settings-return";

export type PortalIconKey =
  | "activity"
  | "bell"
  | "briefcase"
  | "building"
  | "calendar"
  | "check-square"
  | "clipboard"
  | "credit-card"
  | "file-check"
  | "file-edit"
  | "file-pen"
  | "file-spreadsheet"
  | "file-text"
  | "folder-kanban"
  | "gauge"
  | "git-branch"
  | "globe"
  | "help-circle"
  | "inbox"
  | "layout-dashboard"
  | "life-buoy"
  | "line-chart"
  | "list-todo"
  | "lock"
  | "mail"
  | "message-square"
  | "receipt"
  | "search"
  | "settings"
  | "shield"
  | "sparkles"
  | "tag"
  | "terminal"
  | "trash"
  | "upload"
  | "user"
  | "users"
  | "wallet"
  | "workflow";

const ICON_MAP: Record<PortalIconKey, typeof Circle> = {
  activity: Activity,
  bell: Bell,
  briefcase: Briefcase,
  building: Building2,
  calendar: Calendar,
  "check-square": CheckSquare,
  clipboard: ClipboardCheck,
  "credit-card": CreditCard,
  "file-check": FileCheck2,
  "file-edit": FileEdit,
  "file-pen": FilePen,
  "file-spreadsheet": FileSpreadsheet,
  "file-text": FileText,
  "folder-kanban": FolderKanban,
  gauge: Gauge,
  "git-branch": GitBranch,
  globe: Globe,
  "help-circle": HelpCircle,
  inbox: Inbox,
  "layout-dashboard": LayoutDashboard,
  "life-buoy": LifeBuoy,
  "line-chart": LineChart,
  "list-todo": ListTodo,
  lock: Lock,
  mail: Mail,
  "message-square": MessageSquare,
  receipt: Receipt,
  search: Search,
  settings: Settings,
  shield: Shield,
  sparkles: Sparkles,
  tag: Tag,
  terminal: Terminal,
  trash: Trash2,
  upload: Upload,
  user: User,
  users: Users,
  wallet: Wallet,
  workflow: Workflow,
};

export interface PortalNavItem {
  label: string;
  href: string;
  iconKey?: PortalIconKey | string;
}

export interface PortalNavGroup {
  label?: string;
  items: PortalNavItem[];
}

function getIcon(key?: string) {
  if (key && key in ICON_MAP) return ICON_MAP[key as PortalIconKey];
  return Circle;
}

/**
 * Full-screen split-pane workspace shell modeled directly on /logic Settings:
 * - Desktop / Tablet (md+): 100vw x 100dvh split layout with 272px grouped sidebar + scrollable canvas
 * - Mobile (< md): clean h-14 header + SettingsList-style rounded-[26px] chevron navigation drawer
 * - Dual-theme: shares Light & exact-opposite Dark tokens via `logic:theme`
 */
export function PortalFullScreenShell({
  portalName,
  portalBadge,
  homeHref,
  groups,
  userEmail,
  userSubtitle,
  headerActions,
  sidebarFooter,
  showSignOut = true,
  searchPlaceholder = "Search workspace...",
  children,
}: {
  portalName: string;
  portalBadge?: string;
  homeHref: string;
  groups: PortalNavGroup[];
  userEmail?: string | null;
  userSubtitle?: string | null;
  headerActions?: ReactNode;
  sidebarFooter?: ReactNode;
  showSignOut?: boolean;
  searchPlaceholder?: string;
  children: ReactNode;
}) {
  const pathname = usePathname() || "";
  const [hash, setHash] = useState("");
  const [query, setQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const syncHash = () => setHash(typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "");
    syncHash();
    window.addEventListener("hashchange", syncHash);
    window.addEventListener("popstate", syncHash);
    return () => {
      window.removeEventListener("hashchange", syncHash);
      window.removeEventListener("popstate", syncHash);
    };
  }, [pathname]);

  /** Links of the router change the address without a "hashchange", so the menu notes the place on the page itself. */
  const openItem = (href: string) => {
    setHash(href.split("#")[1] ?? "");
    if (href === "/settings") rememberSettingsReturn();
  };

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const allHrefs = useMemo(
    () => groups.flatMap((g) => g.items.map((i) => i.href)),
    [groups],
  );

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (i) => i.label.toLowerCase().includes(q) || (g.label ?? "").toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, query]);

  const activeItemLabel = useMemo(() => {
    for (const g of groups) {
      for (const item of g.items) {
        if (isActiveNav(pathname, item.href, allHrefs, hash)) return item.label;
      }
    }
    return portalName;
  }, [groups, pathname, allHrefs, hash, portalName]);

  return (
    <PortalThemeRoot className="flex h-[100dvh] w-full max-w-full flex-col overflow-hidden bg-[var(--lit-white,#FFFFFF)] font-sans text-[var(--lit-ink,#121826)] antialiased selection:bg-[var(--lit-teal,#1FA9A2)]/20">
      {/* Sticky Settings-style Top Title Bar (h-14) */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Close workspace navigation" : "Open workspace navigation"}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[var(--lit-border-light,#DFE7EF)] text-[var(--lit-ink,#121826)] hover:bg-[var(--lit-cloud,#EEF3F8)] lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>

          <Link href={homeHref} className="flex min-w-0 items-center gap-2.5 group">
            <span className="relative block h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-white">
              <Image
                src="/images/logos/circular/lit-company-uploaded.png"
                alt={COMPANY.displayName}
                width={32}
                height={32}
                className="h-full w-full object-cover"
              />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="line-clamp-2 text-[14px] font-semibold leading-tight tracking-tight text-[var(--lit-navy,#0B2545)] sm:text-[15px]">
                  <span className="lg:hidden">{mobileMenuOpen ? portalName : activeItemLabel}</span>
                  <span className="hidden lg:inline">{portalName}</span>
                </span>
                {portalBadge && (
                  <span className="hidden rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)] sm:inline-flex">
                    {portalBadge}
                  </span>
                )}
              </div>
              {userSubtitle && (
                <p className="hidden truncate text-[11px] text-[var(--lit-text-muted,#52677C)] lg:block">
                  {userSubtitle}
                </p>
              )}
            </div>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {headerActions}
          <PortalThemePill compact />
          {userEmail && (
            <span className="hidden max-w-[190px] truncate rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-2.5 py-1 font-mono text-[11px] text-[var(--lit-text-muted,#52677C)] xl:inline-block">
              {userEmail}
            </span>
          )}
          {showSignOut && (
            <form action="/auth/signout" method="post" className="hidden sm:block">
              <button
                type="submit"
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-3 text-xs font-medium text-[var(--lit-ink,#121826)] transition hover:bg-[var(--lit-cloud,#EEF3F8)]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden />
                <span>Sign out</span>
              </button>
            </form>
          )}
        </div>
      </header>

      {/* Main Split-Pane Workspace */}
      <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        {/* Desktop Split Sidebar (272px matching /logic Settings) */}
        <aside
          aria-label={`${portalName} navigation`}
          className="hidden w-[272px] shrink-0 flex-col border-r border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] p-3 lg:flex"
        >
          <label className="relative mb-3 block shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--lit-text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-xl bg-transparent py-2 pl-9 pr-3 text-[13.5px] text-[var(--lit-ink,#121826)] placeholder:text-[var(--lit-text-muted)] focus:bg-[var(--lit-cloud,#EEF3F8)]/70 focus:outline-none"
            />
          </label>

          <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain pr-1">
            {filteredGroups.map((group, gi) => (
              <div key={group.label ?? `group-${gi}`}>
                {group.label && (
                  <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--lit-text-muted,#64748B)]">
                    {group.label}
                  </p>
                )}
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = getIcon(item.iconKey);
                    const active = isActiveNav(pathname, item.href, allHrefs, hash);
                    return (
                      <li key={item.href + item.label}>
                        <Link
                          href={item.href}
                          scroll={item.href !== "/settings"}
                          onClick={() => openItem(item.href)}
                          aria-current={active ? "page" : undefined}
                          className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] transition ${
                            active
                              ? "bg-[var(--lit-cloud,#EEF3F8)] font-semibold text-[var(--lit-navy,#0B2545)]"
                              : "font-normal text-[var(--lit-ink,#121826)] hover:bg-[var(--lit-cloud,#F7F9FC)]"
                          }`}
                        >
                          <Icon className="h-[17px] w-[17px] shrink-0 text-[var(--lit-text-muted,#52677C)]" strokeWidth={1.75} aria-hidden />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          {(sidebarFooter || showSignOut) && (
            <div className="mt-3 shrink-0 border-t border-[var(--lit-border-light,#DFE7EF)] pt-3 text-[11.5px] text-[var(--lit-text-muted,#52677C)]">
              {sidebarFooter}
            </div>
          )}
        </aside>

        {/* Mobile SettingsList-style Full-Screen Drill-Down Drawer (< md) */}
        {mobileMenuOpen ? (
          <section
            aria-label={`${portalName} menu`}
            className="min-w-0 flex-1 overflow-y-auto overscroll-contain bg-[var(--lit-cloud,#F1F4F8)] px-3.5 py-5 lg:hidden"
          >
            <div className="mx-auto max-w-lg space-y-5">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--lit-text-muted)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] py-2.5 pl-10 pr-4 text-sm text-[var(--lit-ink)] placeholder:text-[var(--lit-text-muted)] focus:outline-none"
                />
              </label>

              {filteredGroups.map((group, gi) => (
                <div key={group.label ?? `mgroup-${gi}`}>
                  {group.label && (
                    <p className="mb-2 px-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[var(--lit-text-muted)]">
                      {group.label}
                    </p>
                  )}
                  <div className="overflow-hidden rounded-[26px] border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)]">
                    {group.items.map((item, idx) => {
                      const Icon = getIcon(item.iconKey);
                      const active = isActiveNav(pathname, item.href, allHrefs, hash);
                      return (
                        <div key={item.href + item.label}>
                          {idx > 0 && <div className="ml-[56px] mr-4 h-px bg-[var(--lit-border-light,#E6ECF2)]" />}
                          <Link
                            href={item.href}
                            scroll={item.href !== "/settings"}
                            onClick={() => {
                              openItem(item.href);
                              setMobileMenuOpen(false);
                            }}
                            className={`flex items-center justify-between gap-3 px-4 py-3.5 transition ${
                              active
                                ? "bg-[var(--lit-cloud,#EEF3F8)] font-semibold text-[var(--lit-navy,#0B2545)]"
                                : "text-[var(--lit-ink,#121826)] hover:bg-[var(--lit-cloud,#F7F9FC)]"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-3.5">
                              <Icon className="h-[20px] w-[20px] shrink-0 text-[var(--lit-text-muted,#52677C)]" strokeWidth={1.7} aria-hidden />
                              <span className="truncate text-[15px] font-medium">{item.label}</span>
                            </span>
                            <ChevronRight className="h-[18px] w-[18px] shrink-0 text-[var(--lit-text-muted)] opacity-70" aria-hidden />
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {showSignOut && (
                <form action="/auth/signout" method="post" className="pt-1">
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] py-3 text-sm font-semibold text-[var(--lit-navy,#0B2545)]"
                  >
                    <LogOut className="h-4 w-4" aria-hidden />
                    <span>Sign out</span>
                  </button>
                </form>
              )}
            </div>
          </section>
        ) : (
          <main className="min-w-0 max-w-full flex-1 overflow-y-auto overflow-x-clip overscroll-contain bg-[var(--lit-cloud,#F7F9FC)]/65 px-4 py-5 sm:px-7 sm:py-6">
            <div className="mx-auto w-full min-w-0 max-w-[1360px]">{children}</div>
          </main>
        )}
      </div>
    </PortalThemeRoot>
  );
}
