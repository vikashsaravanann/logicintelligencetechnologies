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

const UNIFORM_DOWNLOAD_BTN =
  "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl px-6 py-3 text-[13.5px] font-semibold whitespace-nowrap transition-all duration-200 active:scale-[0.98]";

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
    <div className="mx-auto w-full max-w-6xl space-y-10 px-4 pb-24 pt-28 text-[#121826] sm:space-y-12 sm:px-6 sm:pt-36 lg:px-8">
      {/* Sub-header strip — White liquid-glass card with dark ink */}
      <div className="flex flex-col items-center justify-between gap-2.5 rounded-3xl border border-[#DFE7EF] bg-white/80 px-5 py-3 text-center text-xs font-medium text-[#334155] shadow-[0_14px_38px_rgba(11,37,69,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-xl sm:flex-row sm:rounded-full sm:py-2.5 sm:text-left">
        <span className="inline-flex items-center justify-center gap-2 font-semibold text-[#121826]">
          <Image src="/images/logos/circular/lit-logic-voice-256.png" alt="" width={24} height={24} className="h-6 w-6 rounded-full" />
          Download Logic Super Intelligence
        </span>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link href="/docs" className="text-[#334155] transition hover:text-[#0B2545]">Developer Docs</Link>
          <Link href="/docs/mcp" className="text-[#334155] transition hover:text-[#0B2545]">Universal MCP</Link>
          <Link href="/console" className="font-semibold text-[#6D4AFF] hover:underline">Console →</Link>
        </div>
      </div>

      {/* Centered Hero — Pure white canvas, crisp black/navy text, preserved macOS & Windows buttons */}
      <Reveal className="mx-auto flex max-w-3xl flex-col items-center py-4 text-center sm:py-6">
        <LogicOrbLogo size={68} className="mb-4" />
        <StatusPill tone="purple" className="w-fit">
          DETECTED PLATFORM · {detectedOs.toUpperCase()}
        </StatusPill>
        <h1 className="mt-5 font-lora text-3xl font-bold tracking-tight text-[#0B2545] sm:text-5xl lg:text-6xl">
          Download Logic Super Intelligence
        </h1>
        <p className="mt-4 max-w-xl text-pretty text-sm leading-relaxed text-[#475569] sm:text-lg">
          Think, hand off tasks, and code, all in one place.
        </p>

        <div className="mt-7 flex w-full max-w-md flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:items-center">
          <Link
            href={primaryHref}
            prefetch={false}
            className={`${UNIFORM_DOWNLOAD_BTN} w-full bg-[#141413] text-white shadow-[0_12px_30px_rgba(18,24,38,0.22)] hover:-translate-y-0.5 hover:bg-black sm:w-auto sm:min-w-[224px]`}
          >
            {detectedOs === "Windows" ? <Monitor className="h-4 w-4 shrink-0" /> : <AppleMark />}
            <span>{primaryLabel}</span>
          </Link>
          <Link
            href={detectedOs === "Windows" ? "/api/downloads/desktop?platform=macos" : "/api/downloads/desktop?platform=windows"}
            prefetch={false}
            className={`${UNIFORM_DOWNLOAD_BTN} w-full bg-[#141413] text-white shadow-[0_10px_24px_rgba(18,24,38,0.18)] hover:-translate-y-0.5 hover:bg-black sm:w-auto sm:min-w-[200px]`}
          >
            {detectedOs === "Windows" ? <AppleMark /> : <Monitor className="h-4 w-4 shrink-0" />}
            <span>{detectedOs === "Windows" ? "macOS (.dmg)" : "Windows (.exe)"}</span>
          </Link>
        </div>
        <p className="mt-3 text-center text-xs text-[#64748B]">
          Native Liquid Glass shell · Apple Silicon &amp; Intel Universal `.dmg` · Windows 10/11 `.exe`
        </p>
      </Reveal>

      {/* Platform Switcher Glass Card — Crisp White Glassmorphism w/ Black Ink */}
      <section className="rounded-[32px] border border-[#DFE7EF] bg-white/82 p-5 text-[#121826] shadow-[0_20px_54px_rgba(11,37,69,0.08),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl sm:p-8 lg:p-9">
        <div className="mb-6 grid grid-cols-1 gap-2 border-b border-[#DFE7EF] pb-5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:justify-center">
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
                className={`${UNIFORM_DOWNLOAD_BTN} w-full lg:w-auto lg:min-w-[205px] ${
                  active
                    ? "bg-[#1D4ED8] text-white shadow-[0_8px_22px_rgba(29,78,216,0.28)]"
                    : "border border-[#DFE7EF] bg-white/90 text-[#121826] shadow-2xs hover:bg-[#F7F9FC]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {tab === "macos" && (
          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between space-y-3 text-center md:text-left">
              <div className="space-y-2.5">
                <h2 className="text-xl font-bold text-[#0B2545]">macOS Universal Desktop App</h2>
                <p className="text-xs leading-relaxed text-[#475569]">
                  Native macOS Liquid Glass vibrancy shell with transparent Overlay titlebar, `Cmd + Shift + L` global launcher, Google / GitHub / Email OTP login, and synced MCP/CLI workspace state.
                </p>
              </div>
              <div className="flex flex-col items-stretch gap-2.5 pt-2 sm:flex-row sm:justify-center md:justify-start">
                <Link
                  href="/api/downloads/desktop?platform=macos"
                  prefetch={false}
                  className={`${UNIFORM_DOWNLOAD_BTN} w-full bg-[#1D4ED8] text-white shadow-sm hover:brightness-110 sm:w-auto sm:min-w-[224px]`}
                >
                  <Download className="h-4 w-4 shrink-0" />
                  <span>Download macOS Universal (.dmg)</span>
                </Link>
                <Link
                  href="/logic"
                  className={`${UNIFORM_DOWNLOAD_BTN} w-full border border-[#DFE7EF] bg-white text-[#121826] shadow-2xs hover:bg-[#F7F9FC] sm:w-auto sm:min-w-[176px]`}
                >
                  <span>Open Web App →</span>
                </Link>
              </div>
            </div>
            <div className="flex flex-col justify-center rounded-[24px] border border-[#DFE7EF] bg-white/95 p-5 text-center text-xs shadow-2xs md:text-left">
              <div className="mb-1.5 font-bold text-[#0B2545]">Install Instructions (macOS)</div>
              <p className="leading-relaxed text-[#475569]">
                1. Open the downloaded `.dmg` and drag <strong className="text-[#121826]">Logic Super Intelligence</strong> to Applications.
                <br />
                2. For unsigned early-access builds, open <strong className="text-[#121826]">System Settings → Privacy &amp; Security → Open Anyway</strong> (or right-click the app → <strong className="text-[#121826]">Open</strong>).
                <br />
                3. Optional Terminal helper: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-[#0B2545]">xattr -cr &quot;/Applications/Logic Super Intelligence.app&quot;</code>
              </p>
            </div>
          </div>
        )}

        {tab === "windows" && (
          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between space-y-3 text-center md:text-left">
              <div className="space-y-2.5">
                <h2 className="text-xl font-bold text-[#0B2545]">Windows 11 / 10 Desktop Installer</h2>
                <p className="text-xs leading-relaxed text-[#475569]">
                  Hardware-accelerated Windows Mica/Acrylic glass frame, `Ctrl + Shift + L` quick focus shortcut, OAuth 2.1 `logic-si://` deep linking, and automatic drag-and-drop file analysis.
                </p>
              </div>
              <div className="flex flex-col items-stretch gap-2.5 pt-2 sm:flex-row sm:justify-center md:justify-start">
                <Link
                  href="/api/downloads/desktop?platform=windows"
                  prefetch={false}
                  className={`${UNIFORM_DOWNLOAD_BTN} w-full bg-[#1D4ED8] text-white shadow-sm hover:brightness-110 sm:w-auto sm:min-w-[224px]`}
                >
                  <Download className="h-4 w-4 shrink-0" />
                  <span>Download Windows (.exe)</span>
                </Link>
                <Link
                  href="/api/downloads/desktop?platform=windows-msi"
                  prefetch={false}
                  className={`${UNIFORM_DOWNLOAD_BTN} w-full border border-[#DFE7EF] bg-white text-[#121826] shadow-2xs hover:bg-[#F7F9FC] sm:w-auto sm:min-w-[176px]`}
                >
                  <span>Download .msi</span>
                </Link>
              </div>
            </div>
            <div className="flex flex-col justify-center rounded-[24px] border border-[#DFE7EF] bg-white/95 p-5 text-center text-xs shadow-2xs md:text-left">
              <div className="mb-1.5 font-bold text-[#0B2545]">Windows SmartScreen Tip</div>
              <p className="leading-relaxed text-[#475569]">
                On unsigned direct `.exe` installers, choose <strong className="text-[#121826]">More info → Run anyway</strong> if Windows Defender SmartScreen prompts on first launch.
              </p>
            </div>
          </div>
        )}

        {tab === "cli" && (
          <div className="space-y-4">
            <div className="text-center md:text-left">
              <h2 className="text-xl font-bold text-[#0B2545]">Install Logic CLI (`logic`)</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                Works on macOS, Linux, and Windows (Node.js 20+). Includes animated first-run startup reveal, 35+ slash commands, Progressive Disclosure `SKILL.md` discovery, and OAuth 2.1 browser login.
              </p>
            </div>
            {[
              {
                id: "curl",
                label: "Shell Installer (macOS / Linux / WSL)",
                cmd: "curl -fsSL https://www.logicintelligencetechnologies.in/install.sh | bash",
              },
              {
                id: "ps1",
                label: "PowerShell Installer (Windows 10/11)",
                cmd: "irm https://www.logicintelligencetechnologies.in/install.ps1 | iex",
              },
              {
                id: "npm",
                label: "Direct npm Global Install (Zero E404)",
                cmd: "npm install -g https://www.logicintelligencetechnologies.in/downloads/logic-cli.tgz && logic login",
              },
              {
                id: "npx",
                label: "Zero-Install via npx",
                cmd: "npx -y https://www.logicintelligencetechnologies.in/downloads/logic-cli.tgz login",
              },
            ].map((row) => (
              <div key={row.id}>
                <div className="mb-1 flex items-center justify-between text-xs font-semibold text-[#475569]">
                  <span>{row.label}</span>
                  <button
                    type="button"
                    onClick={() => copy(row.id, row.cmd)}
                    className="inline-flex items-center gap-1 text-[#1565C0]"
                  >
                    {copiedId === row.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedId === row.id ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="max-w-full overflow-x-auto rounded-2xl bg-[#0F172A] p-3.5 text-left font-mono text-xs text-white">
                  {row.cmd}
                </pre>
              </div>
            ))}
          </div>
        )}

        {tab === "mcp" && (
          <div className="space-y-3 text-center md:text-left">
            <h2 className="text-xl font-bold text-[#0B2545]">Universal MCP Bridge (`logic mcp serve`)</h2>
            <p className="text-xs leading-relaxed text-[#475569]">
              Connect Claude Desktop, Claude Code, Codex CLI, Cursor, Antigravity, or VS Code directly via Streamable HTTP or self-hosted stdio (`npx -y https://www.logicintelligencetechnologies.in/downloads/logic-mcp.tgz`).
            </p>
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#0F172A] p-3.5 text-left font-mono text-xs text-white">
              <span className="overflow-x-auto">https://www.logicintelligencetechnologies.in/api/mcp</span>
              <button
                type="button"
                onClick={() => copy("mcp-endpoint", "https://www.logicintelligencetechnologies.in/api/mcp")}
                className="shrink-0 text-sky-400"
              >
                {copiedId === "mcp-endpoint" ? "Copied" : "Copy"}
              </button>
            </div>
            <Link href="/docs/mcp" className="inline-block text-xs font-semibold text-[#1565C0] underline">
              View All Editor &amp; IDE Configs →
            </Link>
          </div>
        )}
      </section>

      {/* Mobile Early-Access Beta Cards — White Glassmorphism w/ Black Ink & Larger Request Beta CTA */}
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
            className="flex h-full flex-col items-center justify-between gap-5 rounded-[28px] border border-[#DFE7EF] bg-white/85 p-6 text-center text-[#121826] shadow-[0_18px_46px_rgba(11,37,69,0.07),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl sm:p-7 md:flex-row md:items-center md:text-left"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#6D4AFF] md:justify-start">
                <Smartphone className="h-4 w-4 shrink-0" />
                <span>{app.subtitle}</span>
              </div>
              <h3 className="text-lg font-bold text-[#0B2545]">{app.name}</h3>
              <p className="text-xs leading-relaxed text-[#475569]">{app.desc}</p>
              <p className="text-[11px] leading-relaxed text-[#64748B]">{app.installHint}</p>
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
              className={`lit-specular-pill ${UNIFORM_DOWNLOAD_BTN} w-full shrink-0 border border-[#6D4AFF]/30 bg-white text-[#6D4AFF] shadow-[0_8px_22px_rgba(109,74,255,0.14)] backdrop-blur-md hover:-translate-y-0.5 hover:bg-[#F5F2FF] md:w-auto md:min-w-[176px]`}
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>Request Beta</span>
            </button>
          </div>
        ))}
      </section>

      <BetaRequestModal target={betaTarget} onClose={() => setBetaTarget(null)} />
    </div>
  );
}
