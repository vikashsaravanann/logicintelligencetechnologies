"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Globe, Laptop, Lock, PlugZap, ShieldCheck, Smartphone, Terminal } from "lucide-react";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";
import { AmbientMotionBackground } from "@/components/motion/AmbientMotionBackground";
import { SPRING_GENTLE } from "@/lib/sensory/motionTokens";
import { triggerSensory } from "@/lib/sensory/useSensory";

export type LandscapeConnectMode = "mcp" | "cli" | "desktop" | "mobile";
export type LandscapeConnectState = "ready" | "authorizing" | "connected" | "error";

interface LandscapeConnectStageProps {
  mode?: LandscapeConnectMode;
  clientName?: string;
  state?: LandscapeConnectState;
  subtitle?: string;
  badges?: readonly string[];
  className?: string;
}

const MODE_META: Record<
  LandscapeConnectMode,
  {
    eyebrow: string;
    defaultClient: string;
    protocolLabel: string;
    endpointLabel: string;
    Icon: typeof Terminal;
  }
> = {
  mcp: {
    eyebrow: "Universal MCP · Streamable HTTP",
    defaultClient: "Claude · Cursor · VS Code",
    protocolLabel: "OAuth 2.1 PKCE · S256",
    endpointLabel: "POST /api/mcp · 7 Tools",
    Icon: PlugZap,
  },
  cli: {
    eyebrow: "Logic CLI · Terminal Agent",
    defaultClient: "logic login · Terminal",
    protocolLabel: "PKCE Loopback / Manual Code",
    endpointLabel: "~/.logic/credentials.json",
    Icon: Terminal,
  },
  desktop: {
    eyebrow: "Logic SI Desktop · Native Bridge",
    defaultClient: "macOS & Windows App",
    protocolLabel: "RFC 8252 Loopback Handoff",
    endpointLabel: "127.0.0.1 PKCE Ticket",
    Icon: Laptop,
  },
  mobile: {
    eyebrow: "Logic SI Mobile · Deep Link",
    defaultClient: "iOS & Android App",
    protocolLabel: "ASWebAuth / Custom Tabs",
    endpointLabel: "logic-si://auth/callback",
    Icon: Smartphone,
  },
};

export function LandscapeConnectStage({
  mode = "mcp",
  clientName,
  state = "ready",
  subtitle,
  badges,
  className = "",
}: LandscapeConnectStageProps) {
  // The server cannot know this setting, so the first picture is the same for everyone.
  const hydrated = useSyncExternalStore(() => () => undefined, () => true, () => false);
  const prefersLess = useReducedMotion();
  const reduce = hydrated && Boolean(prefersLess);
  const prevStateRef = useRef<LandscapeConnectState>(state);
  const meta = MODE_META[mode];
  const ClientIcon = meta.Icon;

  useEffect(() => {
    const prev = prevStateRef.current;
    prevStateRef.current = state;
    if (prev !== state) {
      if (state === "authorizing") triggerSensory("connect_pulse");
      else if (state === "connected") triggerSensory("auth_success");
      else if (state === "error") triggerSensory("error");
    }
  }, [state]);

  const statusPill =
    state === "connected"
      ? { label: "Connected", tone: "border-emerald-300/70 bg-emerald-50/90 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-300" }
      : state === "authorizing"
        ? { label: "Verifying…", tone: "border-sky-300/80 bg-sky-50/90 text-sky-800 dark:border-sky-500/40 dark:bg-sky-950/60 dark:text-sky-300" }
        : state === "error"
          ? { label: "Attention needed", tone: "border-red-300/80 bg-red-50/90 text-red-800 dark:border-red-500/40 dark:bg-red-950/60 dark:text-red-300" }
          : { label: "Ready", tone: "border-[#DFE7EF] bg-white/85 text-[#0B2545] dark:border-white/15 dark:bg-white/10 dark:text-white" };

  return (
    <section
      aria-label={meta.eyebrow}
      className={`lit-liquid-surface relative mx-auto w-full max-w-[880px] overflow-hidden rounded-[28px] p-5 sm:p-6 ${className}`}
    >
      <AmbientMotionBackground preset="dot-matrix-field" />

      <div className="relative z-10 flex flex-col gap-5">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#DFE7EF]/90 bg-white/80 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#0B2545] shadow-2xs dark:border-white/12 dark:bg-white/10 dark:text-white">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1565C0] dark:text-sky-400" />
            <span>{meta.eyebrow}</span>
          </div>

          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-semibold ${statusPill.tone}`}>
            {state === "connected" ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <span className={`h-2 w-2 rounded-full ${state === "authorizing" ? "animate-ping bg-sky-500" : state === "error" ? "bg-red-500" : "bg-emerald-500"}`} />
            )}
            <span>{statusPill.label}</span>
          </span>
        </div>

        {/* Wide Horizontal 3-Node Stage (stacks cleanly on phones) */}
        <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(130px,180px)_minmax(0,1fr)]">
          {/* Left Node: Client */}
          <motion.div
            initial={false}
            animate={{ opacity: 1, x: 0 }}
            transition={SPRING_GENTLE}
            className="lit-liquid-inner flex items-center gap-3.5 rounded-2xl p-4"
          >
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#0B2545]/6 text-[#0B2545] dark:bg-white/10 dark:text-white">
              <ClientIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-normal text-[var(--lit-text-muted,#52677C)]">
                Client Surface
              </p>
              <p className="break-words text-[14.5px] font-semibold text-[var(--lit-ink,#0B2545)]">
                {clientName || meta.defaultClient}
              </p>
              <p className="break-words font-mono text-[11px] text-[var(--lit-text-muted,#52677C)]">
                {meta.endpointLabel}
              </p>
            </div>
          </motion.div>

          {/* Center Flow Conduit (Horizontal on md+, concise pill on mobile) */}
          <div className="relative flex flex-col items-center justify-center py-1">
            <div className="relative hidden h-10 w-full items-center justify-center lg:flex">
              <svg viewBox="0 0 180 40" className="h-10 w-full overflow-visible" aria-hidden="true">
                <defs>
                  <linearGradient id="lit-conduit-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#1565C0" stopOpacity="0.45" />
                    <stop offset="50%" stopColor="#7C3AED" stopOpacity="0.7" />
                    <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.55" />
                  </linearGradient>
                </defs>
                <path
                  d="M 4 20 C 48 6, 132 34, 176 20"
                  fill="none"
                  stroke="url(#lit-conduit-grad)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M 4 20 C 48 34, 132 6, 176 20"
                  fill="none"
                  stroke="url(#lit-conduit-grad)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                {!reduce && (
                  <>
                    <motion.circle
                      r="4"
                      fill="#0EA5E9"
                      animate={{ cx: [6, 174], cy: [20, 14, 26, 20] }}
                      transition={{ duration: state === "authorizing" ? 1.15 : 2.2, repeat: Infinity, ease: "easeInOut" }}
                    />
                    <motion.circle
                      r="3"
                      fill="#7C3AED"
                      animate={{ cx: [174, 6], cy: [20, 26, 14, 20] }}
                      transition={{ duration: state === "authorizing" ? 1.35 : 2.6, repeat: Infinity, ease: "easeInOut" }}
                    />
                  </>
                )}
              </svg>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DFE7EF]/90 bg-white/85 px-2.5 py-1 text-[10.5px] font-semibold text-[#1565C0] shadow-2xs dark:border-white/15 dark:bg-white/10 dark:text-sky-300">
              <Lock className="h-3 w-3" />
              <span>{meta.protocolLabel}</span>
            </div>
          </div>

          {/* Right Node: Logic Hub */}
          <motion.div
            initial={false}
            animate={{ opacity: 1, x: 0 }}
            transition={SPRING_GENTLE}
            className="lit-liquid-inner flex flex-col items-start gap-2.5 rounded-2xl p-4 min-[380px]:flex-row min-[380px]:items-center min-[380px]:gap-3.5"
          >
            <div className="shrink-0">
              <LogicOrbLogo size={44} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-normal text-[var(--lit-text-muted,#52677C)]">
                Logic&nbsp;Intelligence&nbsp;Technologies
              </p>
              <p className="break-words text-[14.5px] font-semibold text-[var(--lit-ink,#0B2545)]">
                Logic Super Intelligence
              </p>
              <p className="flex items-start gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                <Globe className="h-3 w-3 shrink-0" />
                <span>Verified OAuth &amp; MCP Gateway</span>
              </p>
            </div>
          </motion.div>
        </div>

        {(subtitle || (badges && badges.length > 0)) && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--lit-border-light,#DFE7EF)]/70 pt-3 text-[12px] text-[var(--lit-text-muted,#52677C)]">
            <span>{subtitle}</span>
            {badges && badges.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {badges.map((b) => (
                  <span
                    key={b}
                    className="rounded-full bg-black/[0.04] px-2.5 py-0.5 font-mono text-[11px] text-[var(--lit-ink,#0B2545)] dark:bg-white/10 dark:text-white"
                  >
                    {b}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
