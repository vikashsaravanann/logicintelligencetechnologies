"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, Download, Laptop, Monitor, Smartphone, Terminal } from "lucide-react";
import { BetaRequestModal, type BetaModalTarget } from "@/components/shared/BetaRequestModal";

type PlatformTab = "macos" | "windows" | "cli" | "mcp";

export function DownloadsClient() {
  const [detectedOs, setDetectedOs] = useState<"macOS" | "Windows" | "Linux">("macOS");
  const [tab, setTab] = useState<PlatformTab>("macos");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [betaTarget, setBetaTarget] = useState<BetaModalTarget | null>(null);

  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes("win")) {
      setDetectedOs("Windows");
      setTab("windows");
    } else if (ua.includes("linux") && !ua.includes("android")) {
      setDetectedOs("Linux");
      setTab("cli");
    } else {
      setDetectedOs("macOS");
      setTab("macos");
    }
  }, []);

  function copy(id: string, text: string) {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1500);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 pb-24 pt-28 sm:px-6 sm:pt-36 lg:px-8">
      {/* Hero */}
      <section className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-700 dark:text-sky-300">
          Logic Intelligence Technologies · Detected OS: {detectedOs}
        </span>
        <h1 className="mt-4 font-poppins text-3xl font-bold tracking-tight text-[var(--lit-ink,#121826)] sm:text-5xl">
          Download Logic Super Intelligence
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400 sm:text-base">
          Use Logic Opus 0.1, Logic Cadence 0.1, and Logic Symphony 0.1 from the web workspace, terminal CLI, IDE MCP connectors, or native desktop wrappers.
        </p>
      </section>

      {/* Switcher */}
      <section className="rounded-3xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap gap-2 border-b border-[var(--lit-border,#DFE7EF)] pb-4">
          {[
            { id: "macos" as const, label: "macOS Desktop", icon: Laptop },
            { id: "windows" as const, label: "Windows Desktop", icon: Monitor },
            { id: "cli" as const, label: "Logic CLI (macOS / Linux / Win)", icon: Terminal },
            { id: "mcp" as const, label: "Remote MCP Bridge", icon: Download },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  tab === item.id
                    ? "bg-[var(--lit-btn-solid-bg,#0B2545)] text-[var(--lit-btn-solid-fg,#FFFFFF)]"
                    : "border border-[var(--lit-border,#DFE7EF)] text-[var(--lit-ink)] hover:bg-neutral-200/50 dark:hover:bg-neutral-800"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === "macos" && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-bold text-[var(--lit-ink)]">macOS App &amp; Installable Web App</h2>
              <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                Open <code className="font-mono">/logic</code> directly as a standalone macOS Dock app (Safari: File → Add to Dock; Chrome/Edge: Install App) OR request access to our signed/unsigned Tauri `.dmg` Desktop Beta builds (Apple Silicon &amp; Intel).
              </p>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <Link
                  href="/logic"
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-4 py-2.5 text-xs font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)]"
                >
                  Open Web App &amp; Add to Dock
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    setBetaTarget({
                      slug: "desktop-macos-dmg",
                      name: "macOS Desktop App (.dmg Beta)",
                      description: "Universal Apple Silicon + Intel native Tauri v2 desktop wrapper.",
                      platform: "macOS",
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 px-4 py-2.5 text-xs font-semibold text-sky-700 dark:text-sky-300"
                >
                  Request macOS .dmg Beta
                </button>
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-bg,#FFFFFF)] p-4 text-xs">
              <div className="mb-1.5 font-semibold text-[var(--lit-ink)]">Apple Gatekeeper Note (Beta Builds)</div>
              <p className="leading-relaxed text-neutral-600 dark:text-neutral-400">
                Pre-release `.dmg` builds are packaged via our Tauri v2 release workflow without an Apple notarization stapling ticket. Control-click → Open once after moving to Applications.
              </p>
            </div>
          </div>
        )}

        {tab === "windows" && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xl font-bold text-[var(--lit-ink)]">Windows Desktop (NSIS / MSI &amp; Edge App)</h2>
              <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                Install `/logic` immediately via Edge/Chrome &quot;Install Logic Super Intelligence&quot; or request our native Windows 11/10 `.exe` / `.msi` installer Beta.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <Link
                  href="/logic"
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-4 py-2.5 text-xs font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)]"
                >
                  Launch Web Workspace
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    setBetaTarget({
                      slug: "desktop-windows-exe",
                      name: "Windows Desktop Installer (.exe / .msi Beta)",
                      description: "Native Windows 10/11 Tauri v2 desktop bundle.",
                      platform: "Windows",
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 px-4 py-2.5 text-xs font-semibold text-sky-700 dark:text-sky-300"
                >
                  Request Windows .exe Beta
                </button>
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-bg,#FFFFFF)] p-4 text-xs">
              <div className="mb-1.5 font-semibold text-[var(--lit-ink)]">Windows SmartScreen Tip</div>
              <p className="leading-relaxed text-neutral-600 dark:text-neutral-400">
                On unsigned Beta installers, click <strong>More info → Run anyway</strong> if Microsoft Defender SmartScreen prompts on first launch.
              </p>
            </div>
          </div>
        )}

        {tab === "cli" && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[var(--lit-ink)]">Install Logic CLI (`logic`)</h2>
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              Works on macOS, Linux, and Windows (Node.js 20+). Includes OAuth 2.1 browser sign-in, Progressive Disclosure skills, and stdio MCP server.
            </p>
            {[
              {
                id: "curl",
                label: "Shell Installer (macOS / Linux)",
                cmd: "curl -fsSL https://www.logicintelligencetechnologies.in/install.sh | bash",
              },
              {
                id: "npm",
                label: "npm Global Install",
                cmd: "npm install -g @logic-intelligence/cli && logic login",
              },
              {
                id: "npx",
                label: "Zero-Install via npx",
                cmd: "npx -y @logic-intelligence/cli login",
              },
            ].map((row) => (
              <div key={row.id}>
                <div className="mb-1 flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  <span>{row.label}</span>
                  <button
                    type="button"
                    onClick={() => copy(row.id, row.cmd)}
                    className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400"
                  >
                    {copiedId === row.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedId === row.id ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-xl bg-neutral-950 p-3 font-mono text-xs text-neutral-100">
                  {row.cmd}
                </pre>
              </div>
            ))}
          </div>
        )}

        {tab === "mcp" && (
          <div className="space-y-3">
            <h2 className="text-xl font-bold text-[var(--lit-ink)]">Universal MCP Bridge (`npx @logic-intelligence/mcp`)</h2>
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              Connect Claude Desktop, Cursor, Antigravity, VS Code, Windsurf, or Codex directly to Logic Super Intelligence.
            </p>
            <div className="flex items-center justify-between gap-2 rounded-xl bg-neutral-950 p-3 font-mono text-xs text-neutral-100">
              <span className="overflow-x-auto">https://www.logicintelligencetechnologies.in/api/mcp</span>
              <button
                type="button"
                onClick={() => copy("mcp-endpoint", "https://www.logicintelligencetechnologies.in/api/mcp")}
                className="shrink-0 text-sky-400"
              >
                {copiedId === "mcp-endpoint" ? "Copied" : "Copy"}
              </button>
            </div>
            <Link href="/docs/mcp" className="inline-block text-xs font-semibold text-sky-600 underline dark:text-sky-400">
              View All Editor &amp; IDE Configs →
            </Link>
          </div>
        )}
      </section>

      {/* Mobile Beta Cards */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {[
          {
            slug: "mobile-ios-beta",
            name: "Logic iOS App",
            subtitle: "TestFlight Beta · iPhone & iPad",
            desc: "Hands-free voice, instant Home Screen quick actions, and synced Personal Intelligence.",
            platform: "iOS",
          },
          {
            slug: "mobile-android-beta",
            name: "Logic Android App",
            subtitle: "Play Store Early Access Beta",
            desc: "Native Material workspace with system share-sheet document & exam question upload.",
            platform: "Android",
          },
        ].map((app) => (
          <div
            key={app.slug}
            className="flex items-start justify-between gap-4 rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-6"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-400">
                <Smartphone className="h-4 w-4" />
                <span>{app.subtitle}</span>
              </div>
              <h3 className="text-lg font-bold text-[var(--lit-ink)]">{app.name}</h3>
              <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">{app.desc}</p>
              <p className="text-[11px] text-neutral-500">Tip: Already installable today on Safari/Chrome via &quot;Add to Home Screen&quot; on /logic.</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setBetaTarget({
                  slug: app.slug,
                  name: app.name,
                  description: app.desc,
                  platform: app.platform,
                })
              }
              className="shrink-0 rounded-full border border-sky-500/40 bg-sky-500/10 px-3.5 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-300"
            >
              Beta
            </button>
          </div>
        ))}
      </section>

      <BetaRequestModal target={betaTarget} onClose={() => setBetaTarget(null)} />
    </div>
  );
}
