"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, BellRing, Check, Monitor, Moon, Sun } from "lucide-react";
import { SPRING_SHEET, SPRING_SNAPPY } from "./motion";
import { LiquidGlassBar } from "./LiquidGlassBar";
import { EcosystemHubStage, ModelsOrbitStage, ResearchCodeStage } from "./OnboardingSlideAnimations";
import {
  markDesktopOnboarded,
  requestDesktopOrWebNotificationPermission,
} from "./useDesktopShell";
import type { LogicThemeMode } from "../logic-theme";

const SLIDES = [
  {
    id: "1" as const,
    pill: "Models",
    eyebrow: "Slide 1 · Super Intelligence Architecture",
    title: "Meet Logic Super Intelligence",
    subtitle:
      "Engineered by Logic Intelligence Technologies — switch fluidly across Logic Opus 0.1, Logic Cadence 0.1, and Logic Symphony 0.1 with fluent English, Tamil & Tanglish precision.",
    bg: "radial-gradient(120% 80% at 50% 0%, rgba(191,227,245,0.42) 0%, rgba(255,255,255,0) 70%)",
    Stage: ModelsOrbitStage,
  },
  {
    id: "2" as const,
    pill: "Research & Code",
    eyebrow: "Slide 2 · Verified Grounding & Execution",
    title: "Deep Research, Grounded Docs & Production Code",
    subtitle:
      "Every technical answer cites live verified web sources, extracts clean structured insights from PDFs & images, and builds clean TypeScript & Python code right in one workspace.",
    bg: "radial-gradient(120% 80% at 62% 10%, rgba(255,217,160,0.38) 0%, rgba(255,255,255,0) 70%)",
    Stage: ResearchCodeStage,
  },
  {
    id: "3" as const,
    pill: "MCP & Desktop",
    eyebrow: "Slide 3 · Unified Developer Ecosystem",
    title: "Connected Everywhere — MCP, CLI & Native Desktop",
    subtitle:
      "Link seamlessly to Universal MCP (/api/mcp), Logic CLI, and your editors with instant desktop launcher hotkeys (Cmd/Ctrl + Shift + L) and smart OS alerts.",
    bg: "radial-gradient(120% 85% at 48% 10%, rgba(167,243,208,0.38) 0%, rgba(255,255,255,0) 72%)",
    Stage: EcosystemHubStage,
  },
] as const;

const THEME_PILLS: Array<{ id: LogicThemeMode; label: string; icon: typeof Sun }> = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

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
  const [index, setIndex] = useState(0);
  const [notifPerm, setNotifPerm] = useState<"idle" | "granted" | "denied">("idle");
  const dragStartX = useRef<number | null>(null);

  const current = SLIDES[index];
  const StageComponent = current.Stage;

  const finish = useCallback(() => {
    markDesktopOnboarded(true);
    onComplete();
  }, [onComplete]);

  const goNext = useCallback(() => {
    if (index < SLIDES.length - 1) {
      setIndex((i) => i + 1);
    } else {
      finish();
    }
  }, [finish, index]);

  const goPrev = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev]);

  async function enableAlerts() {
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
  }

  return (
    <div
      onPointerDown={(e) => {
        dragStartX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (dragStartX.current === null) return;
        const dx = e.clientX - dragStartX.current;
        dragStartX.current = null;
        if (dx < -60) goNext();
        else if (dx > 60) goPrev();
      }}
      className="relative z-10 flex h-dvh w-full flex-col items-center justify-between overflow-y-auto px-5 pb-7 pt-4 select-none"
    >
      {/* Sunset Scroll horizon wash per slide in Light Mode */}
      {resolvedTheme === "light" ? (
        <div
          aria-hidden="true"
          style={{ background: current.bg }}
          className="pointer-events-none fixed inset-0 z-0 transition-all duration-700"
        />
      ) : null}

      {/* Top Bar: Liquid Glass Slide Pill Switcher + Skip (safe below macOS traffic lights) */}
      <div data-tauri-drag-region className="relative z-30 flex w-full max-w-[840px] items-center justify-between gap-2 pt-8 sm:pt-9">
        <div className="hidden w-16 sm:block" />
        <LiquidGlassBar
          items={SLIDES.map((s) => ({ id: s.id, label: s.pill }))}
          activeId={current.id}
          onSelect={(id) => setIndex(Math.max(0, SLIDES.findIndex((s) => s.id === id)))}
        />
        <button
          type="button"
          onClick={finish}
          className="lit-glass-bar px-3.5 py-1.5 text-xs font-semibold text-[var(--lit-text-muted,#52677C)] transition hover:text-[var(--lit-navy,#0B2545)]"
        >
          Skip
        </button>
      </div>

      {/* Centered Desktop-Scaled 3-Slide Showcase */}
      <div className="relative z-10 my-auto flex w-full max-w-[840px] flex-col items-center py-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, x: 24, scale: 0.985 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -24, scale: 0.985 }}
            transition={SPRING_SHEET}
            className="lit-desktop-glass w-full overflow-hidden rounded-3xl p-4 sm:p-6"
          >
            {/* Prominent Campus Drivers-inspired Top Live Animation Zone */}
            <StageComponent />

            {/* Lower Copy, Quick Appearance + Alerts Row on Final Slide & Navigation Controls */}
            <div className="px-2 pb-2 pt-6 text-center sm:px-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#1565C0] dark:text-sky-400">
                {current.eyebrow}
              </p>
              <h1 className="mt-2 font-poppins text-2xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)] sm:text-3xl">
                {current.title}
              </h1>
              <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)]">
                {current.subtitle}
              </p>

              {/* Final slide compact Appearance + Native Alerts quick toggles */}
              {index === SLIDES.length - 1 && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <div className="inline-flex items-center gap-1 rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] p-1">
                    {THEME_PILLS.map((t) => {
                      const Icon = t.icon;
                      const active = themeMode === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onThemeChange(t.id)}
                          aria-pressed={active}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                            active
                              ? "bg-[var(--lit-pill-active-bg,#FFFFFF)] text-[var(--lit-navy,#0B2545)] shadow-xs"
                              : "text-[var(--lit-text-muted,#52677C)]"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => void enableAlerts()}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      notifPerm === "granted"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : "border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] text-[var(--lit-navy,#0B2545)] hover:bg-white"
                    }`}
                  >
                    {notifPerm === "granted" ? <Check className="h-3.5 w-3.5" /> : <BellRing className="h-3.5 w-3.5" />}
                    <span>{notifPerm === "granted" ? "Desktop Alerts Enabled" : "Enable Desktop Alerts"}</span>
                  </button>
                </div>
              )}

              {/* Bottom Progress Dots + Back / Next / Get Started Controls */}
              <div className="mt-7 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  {SLIDES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Slide ${idx + 1}: ${s.pill}`}
                      onClick={() => setIndex(idx)}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        idx === index ? "w-7 bg-[#1565C0]" : "w-2 bg-slate-300/80 hover:bg-slate-400"
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2.5">
                  {index > 0 ? (
                    <button
                      type="button"
                      onClick={goPrev}
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white/75 px-4 text-xs font-semibold text-[var(--lit-ink,#121826)] transition hover:bg-white dark:bg-white/10"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                    </button>
                  ) : null}

                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    transition={SPRING_SNAPPY}
                    onClick={goNext}
                    className="lit-specular-pill inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-6 text-sm font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] shadow-lg"
                  >
                    <span>{index === SLIDES.length - 1 ? "Get Started" : "Next"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <p className="relative z-10 text-center text-[11px] text-[var(--lit-text-muted,#52677C)]">
        Use Left / Right arrow keys or click dots to explore · Logic Intelligence Technologies
      </p>
    </div>
  );
}
