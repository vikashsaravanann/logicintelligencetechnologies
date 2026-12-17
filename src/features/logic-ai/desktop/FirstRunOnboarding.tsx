"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BellRing, Check, Cpu, Laptop, Monitor, Moon, PlugZap, ShieldCheck, Sun } from "lucide-react";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";
import { SPRING_GENTLE, SPRING_SHEET, SPRING_SNAPPY } from "./motion";
import { LiquidGlassBar } from "./LiquidGlassBar";
import {
  markDesktopOnboarded,
  markNotificationSoftDismissed,
  requestDesktopOrWebNotificationPermission,
} from "./useDesktopShell";
import type { LogicThemeMode } from "../logic-theme";

const HIGHLIGHTS = [
  {
    icon: Cpu,
    title: "3 Progressive Models",
    body: "Switch effortlessly between Logic Opus 0.1, Logic Cadence 0.1, and Logic Symphony 0.1.",
  },
  {
    icon: Laptop,
    title: "Instant Desktop Flow",
    body: "Global quick launch (Cmd/Ctrl + Shift + L), drag-and-drop PDF/OCR & full code analysis.",
  },
  {
    icon: PlugZap,
    title: "Connected Everywhere",
    body: "Built-in Universal MCP tools and Logic CLI credentials synced with your LIT account.",
  },
] as const;

const THEME_CHOICES: Array<{ id: LogicThemeMode; label: string; desc: string; icon: typeof Sun }> = [
  { id: "light", label: "Light", desc: "Crisp luminous white glass", icon: Sun },
  { id: "dark", label: "Dark", desc: "Exact-opposite midnight glass", icon: Moon },
  { id: "system", label: "System", desc: "Matches macOS / Windows look", icon: Monitor },
];

const STEP_PILLS = [
  { id: "1", label: "Welcome" },
  { id: "2", label: "Workspace" },
  { id: "3", label: "Appearance" },
  { id: "4", label: "Alerts" },
] as const;

/** Sunset Scroll inspired pastel atmospheric sky progression per onboarding stage (Light default). */
const SUNSET_GRADIENT_BY_STEP: Record<1 | 2 | 3 | 4, string> = {
  1: "radial-gradient(120% 80% at 50% 0%, rgba(191,227,245,0.42) 0%, rgba(255,255,255,0) 68%)",
  2: "radial-gradient(120% 80% at 62% 10%, rgba(255,217,160,0.42) 0%, rgba(255,255,255,0) 70%)",
  3: "radial-gradient(120% 85% at 42% 12%, rgba(199,210,254,0.45) 0%, rgba(255,255,255,0) 72%)",
  4: "radial-gradient(120% 85% at 55% 8%, rgba(167,243,208,0.40) 0%, rgba(255,255,255,0) 70%)",
};

export function FirstRunOnboarding({
  themeMode,
  resolvedTheme = "light",
  onThemeChange,
  onComplete,
}: {
  themeMode: LogicThemeMode;
  resolvedTheme?: "light" | "dark";
  onThemeChange: (mode: LogicThemeMode) => void;
  onComplete: () => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [notifPerm, setNotifPerm] = useState<"idle" | "granted" | "denied">("idle");

  async function acceptNotifications() {
    const res = await requestDesktopOrWebNotificationPermission();
    setNotifPerm(res === "granted" ? "granted" : "denied");
    void fetch("/api/logic/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        desktop_enabled: res === "granted",
        desktop_permission: res,
      }),
    }).catch(() => undefined);
    setTimeout(finish, 350);
  }

  function skipNotifications() {
    markNotificationSoftDismissed(true);
    finish();
  }

  function finish() {
    markDesktopOnboarded(true);
    onComplete();
  }

  return (
    <div className="relative z-10 flex h-dvh w-full flex-col items-center justify-between overflow-y-auto px-5 pb-8 pt-4 select-none">
      {/* Sunset Scroll atmospheric sky stratum shifting across steps */}
      {resolvedTheme === "light" ? (
        <motion.div
          aria-hidden="true"
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7 }}
          style={{ background: SUNSET_GRADIENT_BY_STEP[step] }}
          className="pointer-events-none fixed inset-0 z-0 transition-all duration-700"
        />
      ) : null}

      {/* Draggable header safe area + Floating Liquid Glass Step Bar + Skip button */}
      <div data-tauri-drag-region className="relative z-30 flex w-full max-w-2xl items-center justify-between gap-2 pt-2">
        <div className="hidden w-16 sm:block" />
        <LiquidGlassBar
          items={STEP_PILLS}
          activeId={String(step) as "1" | "2" | "3" | "4"}
          onSelect={(id) => setStep(Number(id) as 1 | 2 | 3 | 4)}
          className="mx-auto"
        />
        <button
          type="button"
          onClick={finish}
          className="lit-glass-bar px-3.5 py-1.5 text-xs font-semibold text-[var(--lit-text-muted,#52677C)] transition hover:text-[var(--lit-navy,#0B2545)]"
        >
          Skip
        </button>
      </div>

      {/* Main animated step stage */}
      <div className="relative z-10 my-auto flex w-full items-center justify-center py-6">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="onboard-step-1"
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.97 }}
              transition={SPRING_GENTLE}
              className="lit-desktop-glass w-full max-w-md rounded-3xl p-8 text-center"
            >
              <div className="mx-auto mb-5 flex justify-center">
                <LogicOrbLogo size={68} />
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1565C0]">
                Logic Super Intelligence Desktop
              </p>
              <h1 className="mt-2 font-poppins text-2xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)] sm:text-3xl">
                Meet Logic Super Intelligence
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)]">
                Fast reasoning, scanned PDF reading, Tamil &amp; Tanglish fluency, voice workflows, and Universal MCP — tuned natively for your desktop.
              </p>
              <motion.button
                type="button"
                whileHover={{ y: -1.5 }}
                whileTap={{ scale: 0.98 }}
                transition={SPRING_SNAPPY}
                onClick={() => setStep(2)}
                className="lit-specular-pill mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-5 py-3 text-sm font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] shadow-lg"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="onboard-step-2"
              initial={{ opacity: 0, x: 26 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -26 }}
              transition={SPRING_SHEET}
              className="lit-desktop-glass w-full max-w-xl rounded-3xl p-7 sm:p-8"
            >
              <div className="text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1565C0]">
                  Built for Speed &amp; Focus
                </p>
                <h2 className="mt-1.5 font-poppins text-2xl font-bold text-[var(--lit-navy,#0B2545)]">
                  Everything You Need, Right on Glass
                </h2>
              </div>

              <motion.div
                initial="hidden"
                animate="show"
                variants={{
                  hidden: {},
                  show: { transition: { staggerChildren: 0.08 } },
                }}
                className="mt-6 space-y-3"
              >
                {HIGHLIGHTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={item.title}
                      variants={{
                        hidden: { opacity: 0, y: 12 },
                        show: { opacity: 1, y: 0, transition: SPRING_GENTLE },
                      }}
                      className="lit-desktop-glass-tile flex items-start gap-3.5 rounded-2xl p-4"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-[#1565C0]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-[var(--lit-ink,#121826)]">{item.title}</h3>
                        <p className="mt-0.5 text-xs leading-relaxed text-[var(--lit-text-muted,#52677C)]">{item.body}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-xl px-4 py-2 text-xs font-medium text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-ink,#121826)]"
                >
                  Back
                </button>
                <motion.button
                  type="button"
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setStep(3)}
                  className="lit-specular-pill inline-flex items-center gap-2 rounded-2xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-5 py-2.5 text-sm font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)]"
                >
                  <span>Choose Appearance</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="onboard-step-3"
              initial={{ opacity: 0, x: 26 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={SPRING_SHEET}
              className="lit-desktop-glass w-full max-w-lg rounded-3xl p-7 sm:p-8"
            >
              <div className="text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1565C0]">
                  Live Liquid Glass Preview
                </p>
                <h2 className="mt-1.5 font-poppins text-2xl font-bold text-[var(--lit-navy,#0B2545)]">
                  Choose Your Look
                </h2>
                <p className="mt-1.5 text-xs text-[var(--lit-text-muted,#52677C)]">
                  Light Mode is enabled by default for clean porcelain clarity. Click Dark or System any time.
                </p>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {THEME_CHOICES.map((choice) => {
                  const Icon = choice.icon;
                  const active = themeMode === choice.id;
                  return (
                    <motion.button
                      key={choice.id}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => onThemeChange(choice.id)}
                      aria-pressed={active}
                      className={`lit-desktop-glass-tile relative flex flex-col items-center rounded-2xl p-4 text-center transition ${
                        active ? "ring-2 ring-[#1565C0]" : "opacity-85 hover:opacity-100"
                      }`}
                    >
                      {active && (
                        <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#1565C0] text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                      <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/12 text-[#1565C0]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-sm font-semibold text-[var(--lit-ink,#121826)]">{choice.label}</span>
                      <span className="mt-0.5 text-[11px] text-[var(--lit-text-muted,#52677C)]">{choice.desc}</span>
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-7 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-xl px-4 py-2 text-xs font-medium text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-ink,#121826)]"
                >
                  Back
                </button>
                <motion.button
                  type="button"
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setStep(4)}
                  className="lit-specular-pill inline-flex items-center gap-2 rounded-2xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-5 py-2.5 text-sm font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] shadow-lg"
                >
                  <span>Next: Notifications</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="onboard-step-4"
              initial={{ opacity: 0, x: 26 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={SPRING_SHEET}
              className="lit-desktop-glass w-full max-w-lg rounded-3xl p-7 text-center sm:p-8"
            >
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/12 text-[#1565C0]">
                <BellRing className="h-7 w-7" />
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1565C0]">
                Stay Effortlessly Informed
              </p>
              <h2 className="mt-1.5 font-poppins text-2xl font-bold text-[var(--lit-navy,#0B2545)]">
                Enable Desktop Alerts?
              </h2>
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--lit-text-muted,#52677C)]">
                Get instant macOS / Windows alerts when Deep Research reports complete, Scheduled Tasks finish, support replies arrive, or new logins occur. Microphone stays off until you tap Voice.
              </p>

              <div className="mt-5 flex items-center justify-center gap-2 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-4 py-2.5 text-xs text-[var(--lit-text-muted,#52677C)]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Respects Quiet Hours &amp; toggleable anytime in Settings → Notifications.</span>
              </div>

              {notifPerm === "granted" && (
                <p className="mt-3 text-xs font-semibold text-emerald-600">Notifications enabled cleanly!</p>
              )}
              {notifPerm === "denied" && (
                <p className="mt-3 text-xs text-amber-700">Notification permission was dismissed. You can enable it later in Settings.</p>
              )}

              <div className="mt-7 flex flex-col-reverse items-center justify-between gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={skipNotifications}
                  className="w-full rounded-2xl px-4 py-2.5 text-xs font-semibold text-[var(--lit-text-muted,#52677C)] transition hover:bg-black/5 hover:text-[var(--lit-ink,#121826)] sm:w-auto"
                >
                  Not Now
                </button>
                <motion.button
                  type="button"
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => void acceptNotifications()}
                  className="lit-specular-pill inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-6 py-2.5 text-sm font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] shadow-lg sm:w-auto"
                >
                  <BellRing className="h-4 w-4" />
                  <span>Allow Notifications</span>
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Campus Drivers inspired bottom pill indicator */}
      <div className="relative z-10 flex items-center gap-2 pb-1">
        {([1, 2, 3, 4] as const).map((idx) => (
          <button
            key={idx}
            type="button"
            aria-label={`Go to onboarding step ${idx}`}
            onClick={() => setStep(idx)}
            className={`h-2 rounded-full transition-all duration-300 ${
              idx === step ? "w-7 bg-[#1565C0]" : "w-2 bg-slate-300/80 hover:bg-slate-400"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
