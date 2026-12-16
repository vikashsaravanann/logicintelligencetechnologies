import Link from "next/link";
import PageShell from "@/components/layout/page-shell";
import { BookOpen, Code2, Download, PlugZap, Rocket, Terminal } from "lucide-react";

const DOC_NAV = [
  { href: "/docs", label: "Overview", icon: BookOpen },
  { href: "/docs/quickstart", label: "Quickstart", icon: Rocket },
  { href: "/docs/mcp", label: "MCP Server & OAuth", icon: PlugZap },
  { href: "/docs/api", label: "API Reference (/v1)", icon: Code2 },
  { href: "/docs/cookbook", label: "Cookbook Recipes", icon: Terminal },
  { href: "/downloads", label: "CLI & Desktop App", icon: Download },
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
        className="min-h-screen bg-[var(--lit-bg,#FFFFFF)] pb-20 pt-28 text-[var(--lit-ink,#121826)] sm:pt-32"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Sidebar Navigation */}
            <aside className="lg:col-span-3">
              <div className="sticky top-24 rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-4">
                <div className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Developer Docs
                </div>
                <nav aria-label="Developer documentation" className="space-y-1">
                  {DOC_NAV.map((item) => {
                    const Icon = item.icon;
                    const active = item.href === activeHref;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                          active
                            ? "bg-[var(--lit-btn-solid-bg,#0B2545)] text-[var(--lit-btn-solid-fg,#FFFFFF)]"
                            : "text-[var(--lit-ink,#121826)] hover:bg-neutral-200/60 dark:hover:bg-neutral-800"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
                <div className="mt-4 border-t border-[var(--lit-border,#DFE7EF)] pt-3">
                  <Link
                    href="/console"
                    className="flex items-center justify-center rounded-xl border border-[var(--lit-border,#DFE7EF)] px-3 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/10 dark:text-sky-300"
                  >
                    Open Developer Console →
                  </Link>
                </div>
              </div>
            </aside>

            {/* Main Content */}
            <div className="space-y-10 lg:col-span-9">
              <header className="border-b border-[var(--lit-border,#DFE7EF)] pb-6">
                <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
                  {eyebrow}
                </p>
                <h1 className="font-poppins text-3xl font-bold tracking-tight text-[var(--lit-ink,#121826)] sm:text-4xl">
                  {title}
                </h1>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400 sm:text-base">
                  {subtitle}
                </p>
              </header>
              {children}
            </div>
          </div>
        </div>
      </main>
    </PageShell>
  );
}
