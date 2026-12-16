import Link from "next/link";
import PageShell from "@/components/layout/page-shell";
import { BookOpen, Code2, Download, KeyRound, PlugZap, Rocket, Terminal } from "lucide-react";
import { ButtonLink } from "@/features/groundline/components/design/Button";
import { StatusPill } from "@/features/groundline/components/design/StatusPill";

const DOC_NAV = [
  { href: "/docs", label: "Overview", icon: BookOpen },
  { href: "/docs/quickstart", label: "Quickstart", icon: Rocket },
  { href: "/docs/mcp", label: "Universal MCP Server", icon: PlugZap },
  { href: "/docs/auth", label: "Auth & API Keys", icon: KeyRound },
  { href: "/docs/api", label: "REST API Reference (/v1)", icon: Code2 },
  { href: "/docs/cookbook", label: "Production Cookbook", icon: Terminal },
  { href: "/docs/cli", label: "Logic CLI Reference", icon: Terminal },
  { href: "/downloads", label: "Desktop & CLI Installs", icon: Download },
] as const;

export function DocsShell({
  activeHref,
  eyebrow,
  title,
  subtitle,
  children,
}: {
  activeHref: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <PageShell>
      <main
        id="main-content"
        tabIndex={-1}
        className="min-h-screen w-full overflow-x-clip pb-24 pt-28 text-gl-ink sm:pt-32 focus:outline-none"
      >
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[270px_minmax(0,1fr)] lg:items-start">
            {/* Sidebar Navigation (Frosted Glass Panel matching Groundline / Logic Voice) */}
            <aside className="min-w-0 lg:sticky lg:top-24">
              <div className="glass-panel rounded-[28px] p-4 sm:p-5">
                <div className="mb-3 px-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-gl-purple-accent">
                  Developer Platform
                </div>
                <nav aria-label="Developer documentation" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-1 lg:gap-1">
                  {DOC_NAV.map((item) => {
                    const Icon = item.icon;
                    const active = item.href === activeHref;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-xs font-semibold transition ${
                          active
                            ? "bg-gl-navy text-white shadow-[0_8px_20px_rgba(11,37,69,0.2)]"
                            : "text-gl-ink-soft hover:bg-white/80 hover:text-gl-ink"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
                <div className="mt-4 border-t border-[var(--color-gl-line,#DFE7EF)] pt-4">
                  <ButtonLink href="/console" size="sm" className="w-full">
                    Open Developer Console →
                  </ButtonLink>
                </div>
              </div>
            </aside>

            {/* Full-Width Balanced Content Pane (minmax(0,1fr) prevents right-column clipping) */}
            <div className="min-w-0 w-full space-y-8">
              <header className="glass-panel rounded-[32px] p-6 sm:p-9">
                <StatusPill tone="purple" className="w-fit">
                  {eyebrow.toUpperCase()}
                </StatusPill>
                <h1 className="mt-4 text-balance text-3xl font-extrabold leading-[1.08] tracking-tight text-gl-ink sm:text-4xl lg:text-5xl">
                  {title}
                </h1>
                <p className="mt-3 max-w-3xl text-pretty text-sm leading-relaxed text-gl-ink-soft sm:text-base">
                  {subtitle}
                </p>
              </header>

              <div className="min-w-0 w-full space-y-8">{children}</div>
            </div>
          </div>
        </div>
      </main>
    </PageShell>
  );
}
