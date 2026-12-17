"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  Globe,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";

const LOGIN_PHASES = [
  {
    id: "command",
    pill: "1. Terminal Trigger",
    title: "Generating PKCE Challenge",
    subtitle: "`logic login` creates a one-time S256 verifier & launches secure browser sign-in",
  },
  {
    id: "browser",
    pill: "2. Google / LIT Sign-In",
    title: "Authenticating Your Account",
    subtitle: "Sign in once in Chrome or Safari — zero passwords leave your browser",
  },
  {
    id: "saved",
    pill: "3. Session Hydrated",
    title: "Token Stored in ~/.logic/credentials.json",
    subtitle: "Terminal automatically receives scoped OAuth 2.1 credentials & activates `logic`",
  },
] as const;

const AUTH_PHASES = [
  {
    id: "consent",
    pill: "Review Scopes",
    title: "Confirm Developer Permissions",
    detail: "Verify account identity & scoped capabilities (mcp:read · mcp:ask · messages)",
    status: "Awaiting Approval",
  },
  {
    id: "authorizing",
    pill: "PKCE Signing",
    title: "Minting Signed Authorization Code",
    detail: "Sealing single-use S256 code bound strictly to your active user session",
    status: "Signing Code…",
  },
  {
    id: "issued",
    pill: "Code Issued",
    title: "Ready to Paste or Loopback",
    detail: "Copy the code above or return to your terminal to unlock Logic CLI instantly",
    status: "Authorized",
  },
] as const;

/**
 * Mobile-responsive Light Liquid Glass CLI Login Animation:
 * Visualizes `$ logic login` -> Browser Google Auth -> `~/.logic/credentials.json`.
 */
export function CliLoginAnimation({ className = "" }: { className?: string }) {
  const prefersReduced = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (prefersReduced) return;
    const timer = setInterval(() => {
      setStep((s) => (s + 1) % LOGIN_PHASES.length);
    }, 2700);
    return () => clearInterval(timer);
  }, [prefersReduced]);

  const phase = LOGIN_PHASES[step];
  const isDone = step === 2;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[26px] border border-[#DFE7EF] bg-white/85 p-5 shadow-[0_18px_46px_rgba(11,37,69,0.09)] backdrop-blur-2xl sm:p-6 dark:border-[#27272D] dark:bg-[#13141B]/85 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(85% 75% at 20% 0%, rgba(56,189,248,0.15) 0%, rgba(99,102,241,0.08) 45%, transparent 75%)",
        }}
      />

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFE7EF] bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#0B2545] dark:border-[#2D3040] dark:bg-[#1C1E28] dark:text-slate-200">
          <Terminal className="h-3.5 w-3.5 text-[#1565C0] dark:text-sky-400" />
          <span>CLI Login Flow</span>
        </span>
        <span className="rounded-full bg-sky-500/12 px-3 py-1 text-[11px] font-semibold text-[#1565C0] dark:text-sky-300">
          {phase.pill}
        </span>
      </div>

      {/* Responsive 3-Step Visual Track */}
      <div className="relative z-10 my-5 grid grid-cols-3 items-center gap-2 sm:gap-3">
        {/* 1. Terminal Node */}
        <motion.div
          animate={
            !prefersReduced && step === 0 ? { y: -2, scale: 1.03 } : { y: 0, scale: 1 }
          }
          transition={{ duration: 0.35 }}
          className={`flex flex-col items-center rounded-2xl border p-2.5 text-center transition-colors sm:p-3 ${
            step === 0
              ? "border-sky-300 bg-sky-50/90 shadow-sm dark:border-sky-700 dark:bg-sky-950/60"
              : "border-[#DFE7EF] bg-white/90 dark:border-[#27272D] dark:bg-[#191B24]"
          }`}
        >
          <Terminal className="mb-1.5 h-5 w-5 text-[#0B2545] dark:text-sky-300" />
          <span className="font-mono text-[11px] font-bold text-[#0B2545] dark:text-white">
            $ logic login
          </span>
          <span className="mt-0.5 text-[10px] text-[#52677C] dark:text-slate-400">PKCE S256</span>
        </motion.div>

        {/* 2. Browser OAuth Node */}
        <motion.div
          animate={
            !prefersReduced && step === 1 ? { y: -2, scale: 1.03 } : { y: 0, scale: 1 }
          }
          transition={{ duration: 0.35 }}
          className={`flex flex-col items-center rounded-2xl border p-2.5 text-center transition-colors sm:p-3 ${
            step === 1
              ? "border-indigo-300 bg-indigo-50/90 shadow-sm dark:border-indigo-700 dark:bg-indigo-950/60"
              : "border-[#DFE7EF] bg-white/90 dark:border-[#27272D] dark:bg-[#191B24]"
          }`}
        >
          <Globe className="mb-1.5 h-5 w-5 text-[#4338CA] dark:text-indigo-300" />
          <span className="text-[11px] font-bold text-[#0B2545] dark:text-white">
            Browser Login
          </span>
          <span className="mt-0.5 text-[10px] text-[#52677C] dark:text-slate-400">
            Google / Email
          </span>
        </motion.div>

        {/* 3. Credentials Stored Node */}
        <motion.div
          animate={
            !prefersReduced && isDone ? { y: -2, scale: 1.03 } : { y: 0, scale: 1 }
          }
          transition={{ duration: 0.35 }}
          className={`flex flex-col items-center rounded-2xl border p-2.5 text-center transition-colors sm:p-3 ${
            isDone
              ? "border-emerald-300 bg-emerald-50/90 shadow-sm dark:border-emerald-700 dark:bg-emerald-950/60"
              : "border-[#DFE7EF] bg-white/90 dark:border-[#27272D] dark:bg-[#191B24]"
          }`}
        >
          {isDone ? (
            <CheckCircle2 className="mb-1.5 h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <KeyRound className="mb-1.5 h-5 w-5 text-[#52677C] dark:text-slate-400" />
          )}
          <span className="text-[11px] font-bold text-[#0B2545] dark:text-white">
            Token Saved
          </span>
          <span className="mt-0.5 max-w-full truncate font-mono text-[9.5px] text-[#52677C] dark:text-slate-400">
            ~/.logic
          </span>
        </motion.div>
      </div>

      {/* Animated Progress Indicator Bar */}
      <div className="relative z-10 mb-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E6EFF8] dark:bg-[#232634]">
        <motion.div
          animate={{ width: `${((step + 1) / LOGIN_PHASES.length) * 100}%` }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className={`h-full rounded-full ${
            isDone
              ? "bg-gradient-to-r from-[#1565C0] via-sky-500 to-emerald-500"
              : "bg-gradient-to-r from-[#1565C0] via-[#38BDF8] to-[#6366F1]"
          }`}
        />
      </div>

      <div className="relative z-10 flex items-start justify-between gap-3 rounded-2xl border border-[#DFE7EF]/90 bg-[#F8FAFC]/90 px-3.5 py-2.5 dark:border-[#252734] dark:bg-[#181A24]/90">
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#0B2545] dark:text-white">{phase.title}</div>
          <p className="mt-0.5 text-[11px] leading-snug text-[#475569] dark:text-slate-400">
            {phase.subtitle}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1 pt-1">
          {LOGIN_PHASES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStep(idx)}
              aria-label={item.pill}
              className={`h-1.5 rounded-full transition-all ${
                idx === step ? "w-5 bg-[#1565C0] dark:bg-sky-400" : "w-1.5 bg-[#CBD5E1] dark:bg-slate-700"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Self-explanatory Light Liquid Glass CLI & OAuth 2.1 Authorization Animation.
 * Used both interactively inside `/oauth/authorize` (`mode="consent" | "authorizing" | "issued"`)
 * and auto-cycling on `/docs/cli` (`mode="showcase"`).
 */
export function CliAuthorizationAnimation({
  mode = "showcase",
  clientName = "Logic CLI",
  compact = false,
  className = "",
}: {
  mode?: "showcase" | "consent" | "authorizing" | "issued";
  clientName?: string;
  compact?: boolean;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [autoStep, setAutoStep] = useState(0);

  useEffect(() => {
    if (mode !== "showcase" || prefersReduced) return;
    const timer = setInterval(() => {
      setAutoStep((s) => (s + 1) % AUTH_PHASES.length);
    }, 2600);
    return () => clearInterval(timer);
  }, [mode, prefersReduced]);

  const activeIdx =
    mode === "issued" ? 2 : mode === "authorizing" ? 1 : mode === "consent" ? 0 : autoStep;
  const phase = AUTH_PHASES[activeIdx];
  const isIssued = activeIdx === 2;
  const isSigning = activeIdx === 1;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[26px] border border-[#DFE7EF] bg-white/85 shadow-[0_18px_46px_rgba(11,37,69,0.09)] backdrop-blur-2xl dark:border-[#27272D] dark:bg-[#13141B]/85 ${
        compact ? "p-4 sm:p-5" : "p-5 sm:p-6"
      } ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isIssued
            ? "radial-gradient(90% 80% at 50% 0%, rgba(16,185,129,0.14) 0%, rgba(56,189,248,0.06) 45%, transparent 75%)"
            : "radial-gradient(90% 80% at 50% 0%, rgba(99,102,241,0.14) 0%, rgba(56,189,248,0.08) 45%, transparent 75%)",
        }}
      />

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFE7EF] bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#0B2545] dark:border-[#2D3040] dark:bg-[#1C1E28] dark:text-slate-200">
          <ShieldCheck className="h-3.5 w-3.5 text-[#1565C0] dark:text-sky-400" />
          <span>CLI Authorization · {clientName}</span>
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
            isIssued
              ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
              : "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300"
          }`}
        >
          <Sparkles className="h-3 w-3" />
          {phase.status}
        </span>
      </div>

      {/* Central Lock -> PKCE Pulse -> Issued Code Graphic */}
      <div className={`relative z-10 flex items-center justify-center gap-3 sm:gap-5 ${compact ? "my-4" : "my-6"}`}>
        <motion.div
          animate={
            prefersReduced
              ? undefined
              : isSigning
                ? { rotate: [0, -6, 6, 0], scale: [1, 1.06, 1] }
                : { y: [0, -3, 0] }
          }
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border shadow-md ${
            isIssued
              ? "border-emerald-300 bg-emerald-50 text-emerald-600 dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
              : "border-sky-200 bg-white text-[#1565C0] dark:border-sky-800 dark:bg-[#1A1D28] dark:text-sky-300"
          }`}
        >
          {!prefersReduced && (
            <motion.span
              aria-hidden="true"
              animate={{ scale: [0.9, 1.5], opacity: [0.55, 0] }}
              transition={{ duration: 2.1, repeat: Infinity, ease: "easeOut" }}
              className={`pointer-events-none absolute inset-0 rounded-2xl border ${
                isIssued ? "border-emerald-400/50" : "border-indigo-400/45"
              }`}
            />
          )}
          {isIssued ? (
            <CheckCircle2 className="h-6 w-6" />
          ) : isSigning ? (
            <KeyRound className="h-6 w-6" />
          ) : (
            <Lock className="h-6 w-6" />
          )}
        </motion.div>

        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-center gap-1.5">
            {AUTH_PHASES.map((p, idx) => (
              <span
                key={p.id}
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition-colors ${
                  idx === activeIdx
                    ? isIssued
                      ? "bg-emerald-600 text-white"
                      : "bg-[#0B2545] text-white dark:bg-sky-500 dark:text-slate-950"
                    : "bg-[#EFF4FA] text-[#52677C] dark:bg-[#1E2130] dark:text-slate-400"
                }`}
              >
                {p.pill}
              </span>
            ))}
          </div>
          <div className="truncate text-xs font-bold text-[#0B2545] sm:text-sm dark:text-white">
            {phase.title}
          </div>
          <p className="mt-0.5 text-[11.5px] leading-snug text-[#475569] dark:text-slate-400">
            {phase.detail}
          </p>
        </div>
      </div>
    </div>
  );
}
