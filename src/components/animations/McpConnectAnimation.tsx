"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Lock, PlugZap, Radio, Sparkles, Terminal } from "lucide-react";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";

const STAGES = [
  {
    id: "discover",
    badge: "Step 1 · OAuth 2.1 Discovery",
    headline: "Locating Universal MCP Endpoint",
    detail: "Reading /.well-known/oauth-protected-resource & PKCE metadata",
    status: "Discovering…",
  },
  {
    id: "authorize",
    badge: "Step 2 · PKCE S256 Handshake",
    headline: "Verifying Scoped Access",
    detail: "Granting mcp:read · mcp:ask · logic_memory with short-lived S256 verifier",
    status: "Handshaking…",
  },
  {
    id: "connected",
    badge: "Step 3 · Live Streamable HTTP",
    headline: "MCP Connected — 7 Tools Ready",
    detail: "POST /api/mcp active for Claude, Cursor, Antigravity & Logic CLI",
    status: "Connected",
  },
] as const;

/**
 * Self-explanatory White Liquid Glass MCP Connection Animation.
 * Visualizes Client <-> PKCE/Streamable HTTP Signal Conduit <-> Logic MCP Hub cleanly
 * across 375px mobile, tablet, and desktop screens.
 */
export function McpConnectAnimation({
  clientName = "Claude · Cursor · VS Code",
  variant = "showcase",
  compact = false,
  className = "",
}: {
  clientName?: string;
  variant?: "showcase" | "authorizing" | "connected";
  compact?: boolean;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [autoIdx, setAutoIdx] = useState(0);

  useEffect(() => {
    if (variant !== "showcase" || prefersReduced) return;
    const timer = setInterval(() => {
      setAutoIdx((i) => (i + 1) % STAGES.length);
    }, 2800);
    return () => clearInterval(timer);
  }, [prefersReduced, variant]);

  const activeIdx = variant === "connected" ? 2 : variant === "authorizing" ? 1 : autoIdx;
  const stage = STAGES[activeIdx];
  const isConnected = activeIdx === 2;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[26px] border border-[#DFE7EF] bg-white/85 shadow-[0_18px_48px_rgba(11,37,69,0.1)] backdrop-blur-2xl dark:border-[#27272D] dark:bg-[#13141B]/85 ${
        compact ? "p-4 sm:p-5" : "p-5 sm:p-7"
      } ${className}`}
    >
      {/* Subtle Light Liquid Glass gradient wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isConnected
            ? "radial-gradient(90% 80% at 50% 0%, rgba(16,185,129,0.12) 0%, rgba(56,189,248,0.06) 45%, transparent 75%)"
            : "radial-gradient(90% 80% at 50% 0%, rgba(56,189,248,0.16) 0%, rgba(99,102,241,0.08) 45%, transparent 75%)",
        }}
      />

      {/* Top status bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFE7EF] bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#0B2545] shadow-xs dark:border-[#2C2E3A] dark:bg-[#1C1E28] dark:text-[#E2E8F0]">
          <PlugZap className="h-3.5 w-3.5 text-[#1565C0] dark:text-sky-400" />
          <span>{stage.badge}</span>
        </span>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
            isConnected
              ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
              : "bg-sky-500/12 text-[#1565C0] dark:text-sky-300"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isConnected
                ? "bg-emerald-500"
                : prefersReduced
                  ? "bg-sky-500"
                  : "animate-pulse bg-sky-500"
            }`}
          />
          {stage.status}
        </span>
      </div>

      {/* Main Client <-> Signal Bridge <-> Logic MCP Hub Visualization */}
      <div
        className={`relative z-10 flex items-center justify-between gap-2 sm:gap-4 ${
          compact ? "my-4 sm:my-5" : "my-6 sm:my-7"
        }`}
      >
        {/* Left Node: MCP Client */}
        <motion.div
          animate={
            prefersReduced
              ? undefined
              : activeIdx === 0
                ? { scale: [1, 1.04, 1] }
                : { scale: 1 }
          }
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          className="flex min-w-0 flex-1 flex-col items-center rounded-2xl border border-[#DFE7EF] bg-white/90 px-2.5 py-3 text-center shadow-sm dark:border-[#2A2C38] dark:bg-[#191B24]"
        >
          <div className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#EEF4FF] to-[#E0F2FE] text-[#1565C0] ring-1 ring-sky-500/15 dark:from-sky-900/40 dark:to-indigo-900/40 dark:text-sky-300">
            <Terminal className="h-4 w-4" />
          </div>
          <span className="max-w-full truncate text-xs font-bold text-[#0B2545] dark:text-white">
            {clientName}
          </span>
          <span className="mt-0.5 text-[10px] font-medium text-[#52677C] dark:text-slate-400">
            MCP Client
          </span>
        </motion.div>

        {/* Center Animated Conduit & PKCE Lock */}
        <div className="relative flex w-20 shrink-0 flex-col items-center justify-center sm:w-32">
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#E6EFF8] dark:bg-[#232634]">
            <motion.div
              animate={
                prefersReduced
                  ? { width: "100%" }
                  : { x: ["-60%", "140%"] }
              }
              transition={{ duration: 1.45, repeat: Infinity, ease: "easeInOut" }}
              className={`h-full w-1/2 rounded-full ${
                isConnected
                  ? "bg-gradient-to-r from-emerald-400 via-teal-400 to-sky-400"
                  : "bg-gradient-to-r from-[#1565C0] via-[#38BDF8] to-[#6366F1]"
              }`}
            />
          </div>

          {/* Floating PKCE / Connected Shield Center Node */}
          <motion.div
            animate={
              prefersReduced
                ? undefined
                : isConnected
                  ? { scale: [1, 1.12, 1] }
                  : { y: [0, -2, 0] }
            }
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            className={`mt-2 flex h-7 w-7 items-center justify-center rounded-full border shadow-sm ${
              isConnected
                ? "border-emerald-300 bg-emerald-50 text-emerald-600 dark:border-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300"
                : "border-sky-200 bg-white text-[#1565C0] dark:border-sky-800 dark:bg-[#1A1D28] dark:text-sky-300"
            }`}
          >
            {isConnected ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : activeIdx === 1 ? (
              <Lock className="h-3.5 w-3.5" />
            ) : (
              <Radio className="h-3.5 w-3.5" />
            )}
          </motion.div>
        </div>

        {/* Right Node: Logic Universal MCP Server */}
        <div className="relative flex min-w-0 flex-1 flex-col items-center rounded-2xl border border-[#DFE7EF] bg-white/90 px-2.5 py-3 text-center shadow-sm dark:border-[#2A2C38] dark:bg-[#191B24]">
          <div className="relative mb-1.5 flex h-9 w-9 items-center justify-center">
            {!prefersReduced && (
              <motion.span
                aria-hidden="true"
                animate={{ scale: [0.85, 1.45], opacity: [0.6, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
                className={`pointer-events-none absolute inset-0 rounded-full border ${
                  isConnected ? "border-emerald-400/50" : "border-sky-400/50"
                }`}
              />
            )}
            <LogicOrbLogo size={34} />
          </div>
          <span className="max-w-full truncate text-xs font-bold text-[#0B2545] dark:text-white">
            Logic MCP
          </span>
          <span className="mt-0.5 font-mono text-[10px] font-medium text-[#52677C] dark:text-slate-400">
            /api/mcp
          </span>
        </div>
      </div>

      {/* Bottom Human-Readable Explanation & Step Pills */}
      <div className="relative z-10 flex flex-col gap-3 rounded-2xl border border-[#DFE7EF]/90 bg-[#F8FAFC]/90 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-[#252734] dark:bg-[#181A24]/90">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0B2545] dark:text-white">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#1565C0] dark:text-sky-400" />
            <span className="truncate">{stage.headline}</span>
          </div>
          <p className="mt-0.5 text-[11.5px] leading-snug text-[#475569] dark:text-slate-400">
            {stage.detail}
          </p>
        </div>

        {/* Interactive Stage Selector Pills */}
        {variant === "showcase" && (
          <div className="flex shrink-0 items-center gap-1.5 self-start sm:self-center">
            {STAGES.map((item, i) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setAutoIdx(i)}
                aria-label={`Preview ${item.badge}`}
                className={`h-2 rounded-full transition-all ${
                  i === activeIdx
                    ? "w-6 bg-[#1565C0] dark:bg-sky-400"
                    : "w-2 bg-[#CBD5E1] hover:bg-[#94A3B8] dark:bg-slate-700"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
