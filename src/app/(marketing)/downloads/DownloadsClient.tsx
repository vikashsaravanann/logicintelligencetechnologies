"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Check, Copy, Download, Laptop, Monitor, PlugZap, Smartphone, Sparkles, Terminal } from "lucide-react";
import { BetaRequestModal, type BetaModalTarget } from "@/components/shared/BetaRequestModal";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";
import { StatusPill } from "@/features/groundline/components/design/StatusPill";
import { Reveal } from "@/features/groundline/components/design/Reveal";

type PlatformTab = "macos" | "windows" | "cli" | "mcp";

function AppleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className="h-4 w-4 shrink-0">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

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

  const primaryHref =
    detectedOs === "Windows" ? "/api/downloads/desktop?platform=windows" : "/api/downloads/desktop?platform=macos";
  const primaryLabel =
    detectedOs === "Windows" ? "Download for Windows" : "Download for macOS";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-10 px-4 pb-24 pt-28 sm:space-y-12 sm:px-6 sm:pt-36 lg:px-8">
      {/* Sub-header strip (centered cleanly on mobile & tablet, split on desktop) */}
      <div className="glass-panel flex flex-col items-center justify-between gap-2.5 rounded-3xl px-5 py-3 text-center text-xs font-medium text-gl-ink-soft sm:flex-row sm:rounded-full sm:py-2.5 sm:text-left">
        <span className="inline-flex items-center justify-center gap-2 font-semibold text-gl-ink">
          <Image src="/images/logos/circular/lit-logic-voice-256.png" alt="" width={24} height={24} className="h-6 w-6 rounded-full" />
          Download Logic Super Intelligence
        </span>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link href="/docs" className="hover:text-gl-ink">Developer Docs</Link>
          <Link href="/docs/mcp" className="hover:text-gl-ink">Universal MCP</Link>
          <Link href="/console" className="font-semibold text-gl-accent hover:underline">Console →</Link>
        </div>
      </div>

      {/* Centered Hero wrapped cleanly inside Groundline Design System */}
      <Reveal className="mx-auto flex max-w-3xl flex-col items-center py-4 text-center sm:py-6">
        <LogicOrbLogo size={68} className="mb-4" />
        <StatusPill tone="purple" className="w-fit">
          DETECTED PLATFORM · {detectedOs.toUpperCase()}
        </StatusPill>
        <h1 className="mt-5 font-lora text-3xl font-bold tracking-tight text-gl-ink sm:text-5xl lg:text-6xl">
          Download Logic Super Intelligence
        </h1>
        <p className="mt-4 max-w-xl text-pretty text-sm leading-relaxed text-gl-ink-soft sm:text-lg">
          Think, hand off tasks, and code, all in one place.
        </p>

        <div className="mt-7 flex w-full max-w-md flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:items-center">
          <Link
            href={primaryHref}
            prefetch={false}
            className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[#141413] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(18,24,38,0.22)] transition hover:-translate-y-0.5 hover:bg-black sm:w-auto"
          >
            {detectedOs === "Windows" ? <Monitor className="h-4 w-4" /> : <AppleMark />}
            <span>{primaryLabel}</span>
          </Link>
          <Link
            href={detectedOs === "Windows" ? "/api/downloads/desktop?platform=macos" : "/api/downloads/desktop?platform=windows"}
            prefetch={false}
            className="surface inline-flex w-full items-center justify-center rounded-2xl px-5 py-3.5 text-sm font-semibold text-gl-ink transition hover:bg-gl-cloud sm:w-auto"
          >
            {detectedOs === "Windows" ? "macOS (.dmg)" : "Windows (.exe)"}
          </Link>
        </div>
        <p className="mt-3 text-center text-xs text-gl-muted">
          Native Liquid Glass shell · Apple Silicon &amp; Intel Universal `.dmg` · Windows 10/11 `.exe`
        </p>
      </Reveal>

      {/* Platform Switcher Glass Card */}
      <section className="glass-panel rounded-[32px] p-5 sm:p-8 lg:p-9">
        <div className="mb-6 grid grid-cols-1 gap-2 border-b border-[var(--color-gl-line,#DFE7EF)] pb-5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:justify-center">
          {[
            { id: "macos" as const, label: "macOS Desktop (.dmg)", icon: Laptop },
            { id: "windows" as const, label: "Windows Desktop (.exe)", icon: Monitor },
            { id: "cli" as const, label: "Logic CLI (Terminal)", icon: Terminal },
            { id: "mcp" as const, label: "Universal MCP Bridge", icon: PlugZap },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition lg:w-auto ${
                  active
                    ? "bg-gl-navy text-white shadow-sm"
                    : "surface text-gl-ink-soft hover:text-gl-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {tab === "macos" && (
          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between space-y-3 text-center md:text-left">
              <div className="space-y-2.5">
                <h2 className="text-xl font-bold text-gl-ink">macOS Universal Desktop App</h2>
                <p className="text-xs leading-relaxed text-gl-ink-soft">
                  Native macOS Liquid Glass vibrancy shell with transparent Overlay titlebar, `Cmd + Shift + L` global launcher, Google / GitHub / Email OTP login, and synced MCP/CLI workspace state.
                </p>
              </div>
              <div className="flex flex-col items-stretch gap-2.5 pt-2 sm:flex-row sm:justify-center md:justify-start">
                <Link
                  href="/api/downloads/desktop?platform=macos"
                  prefetch={false}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gl-navy px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download macOS Universal (.dmg)
                </Link>
                <Link href="/logic" className="surface inline-flex items-center justify-center rounded-full px-4 py-2.5 text-xs font-semibold text-gl-ink">
                  Open Web App →
                </Link>
              </div>
            </div>
            <div className="surface flex flex-col justify-center rounded-[24px] p-5 text-center text-xs md:text-left">
              <div className="mb-1.5 font-bold text-gl-ink">Install Instructions (macOS)</div>
              <p className="leading-relaxed text-gl-ink-soft">
                1. Open the downloaded `.dmg` and drag <strong>Logic Super Intelligence</strong> to Applications.
                <br />
                2. For unsigned release builds, right-click the app on first launch and choose <strong>Open</strong>.
              </p>
            </div>
          </div>
        )}

        {tab === "windows" && (
          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between space-y-3 text-center md:text-left">
              <div className="space-y-2.5">
                <h2 className="text-xl font-bold text-gl-ink">Windows 11 / 10 Desktop Installer</h2>
                <p className="text-xs leading-relaxed text-gl-ink-soft">
                  Hardware-accelerated Windows Mica/Acrylic glass frame, `Ctrl + Shift + L` quick focus shortcut, OAuth 2.1 `logic-si://` deep linking, and automatic drag-and-drop file analysis.
                </p>
              </div>
              <div className="flex flex-col items-stretch gap-2.5 pt-2 sm:flex-row sm:justify-center md:justify-start">
                <Link
                  href="/api/downloads/desktop?platform=windows"
                  prefetch={false}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gl-navy px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Windows (.exe)
                </Link>
                <Link
                  href="/api/downloads/desktop?platform=windows-msi"
                  prefetch={false}
                  className="surface inline-flex items-center justify-center rounded-full px-4 py-2.5 text-xs font-semibold text-gl-ink"
                >
                  Download .msi
                </Link>
              </div>
            </div>
            <div className="surface flex flex-col justify-center rounded-[24px] p-5 text-center text-xs md:text-left">
              <div className="mb-1.5 font-bold text-gl-ink">Windows SmartScreen Tip</div>
              <p className="leading-relaxed text-gl-ink-soft">
                On unsigned direct `.exe` installers, choose <strong>More info → Run anyway</strong> if Windows Defender SmartScreen prompts on first launch.
              </p>
            </div>
          </div>
        )}

        {tab === "cli" && (
          <div className="space-y-4">
            <div className="text-center md:text-left">
              <h2 className="text-xl font-bold text-gl-ink">Install Logic CLI (`logic`)</h2>
              <p className="mt-1 text-xs leading-relaxed text-gl-ink-soft">
                Works on macOS, Linux, and Windows (Node.js 20+). Includes animated first-run startup reveal, 35+ slash commands, Progressive Disclosure `SKILL.md` discovery, and OAuth 2.1 browser login.
              </p>
            </div>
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
                <div className="mb-1 flex items-center justify-between text-xs font-semibold text-gl-muted">
                  <span>{row.label}</span>
                  <button
                    type="button"
                    onClick={() => copy(row.id, row.cmd)}
                    className="inline-flex items-center gap-1 text-gl-accent"
                  >
                    {copiedId === row.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedId === row.id ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="max-w-full overflow-x-auto rounded-2xl bg-neutral-950 p-3.5 text-left font-mono text-xs text-neutral-100">
                  {row.cmd}
                </pre>
              </div>
            ))}
          </div>
        )}

        {tab === "mcp" && (
          <div className="space-y-3 text-center md:text-left">
            <h2 className="text-xl font-bold text-gl-ink">Universal MCP Bridge (`npx @logic-intelligence/mcp`)</h2>
            <p className="text-xs leading-relaxed text-gl-ink-soft">
              Connect Claude Desktop, Claude Code, Codex CLI, Cursor, Antigravity, or VS Code directly to Logic Super Intelligence.
            </p>
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-neutral-950 p-3.5 text-left font-mono text-xs text-neutral-100">
              <span className="overflow-x-auto">https://www.logicintelligencetechnologies.in/api/mcp</span>
              <button
                type="button"
                onClick={() => copy("mcp-endpoint", "https://www.logicintelligencetechnologies.in/api/mcp")}
                className="shrink-0 text-sky-400"
              >
                {copiedId === "mcp-endpoint" ? "Copied" : "Copy"}
              </button>
            </div>
            <Link href="/docs/mcp" className="inline-block text-xs font-semibold text-gl-accent underline">
              View All Editor &amp; IDE Configs →
            </Link>
          </div>
        )}
      </section>

      {/* Mobile Early-Access Beta Cards — Centered & Symmetrical across Mobile/Tablet */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {[
          {
            slug: "mobile-ios-beta",
            name: "Logic iOS App",
            subtitle: "iPhone & iPad App · Early Access Beta",
            desc: "Try the dedicated iPhone and iPad app early before our public App Store launch, with hands-free voice workflows and synced Personal Intelligence.",
            installHint: "Available right now on iPhone Safari: open /logic → tap Share → Add to Home Screen.",
            platform: "iOS",
          },
          {
            slug: "mobile-android-beta",
            name: "Logic Android App",
            subtitle: "Android App · Early Access Beta",
            desc: "Try the native Android phone and tablet app before public Google Play release, with quick file sharing and synced workspaces.",
            installHint: "Available right now on Android Chrome: open /logic → tap Menu → Install / Add to Home Screen.",
            platform: "Android",
          },
        ].map((app) => (
          <div
            key={app.slug}
            className="glass-panel flex h-full flex-col items-center justify-between gap-4 rounded-[28px] p-6 text-center md:flex-row md:items-start md:text-left"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-gl-purple-accent md:justify-start">
                <Smartphone className="h-4 w-4 shrink-0" />
                <span>{app.subtitle}</span>
              </div>
              <h3 className="text-lg font-bold text-gl-ink">{app.name}</h3>
              <p className="text-xs leading-relaxed text-gl-ink-soft">{app.desc}</p>
              <p className="text-[11px] leading-relaxed text-gl-muted">{app.installHint}</p>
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
              className="lit-specular-pill inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#6D4AFF]/30 bg-white/80 px-4 py-2 text-xs font-semibold text-[#6D4AFF] backdrop-blur-md transition hover:bg-gl-purple-light md:w-auto"
            >
              <Sparkles className="h-3 w-3" />
              Request Beta
            </button>
          </div>
        ))}
      </section>

      <BetaRequestModal target={betaTarget} onClose={() => setBetaTarget(null)} />
    </div>
  );
}
