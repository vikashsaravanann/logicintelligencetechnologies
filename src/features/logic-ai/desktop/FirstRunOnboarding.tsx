"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, BellRing, Check, Monitor, Moon, Sun } from "lucide-react";
import { SPRING_FLUID, SPRING_SNAPPY } from "@/lib/sensory/motionTokens";
import { triggerSensory } from "@/lib/sensory/useSensory";
import { AmbientMotionBackground, type AmbientPreset } from "@/components/motion/AmbientMotionBackground";
import { LiquidGlassBar } from "./LiquidGlassBar";
import {
  ChaosArcsStage,
  ConvergingBeamsStage,
  DotMatrixWaveStage,
  EffortlessPillsStage,
  ModelFanArcStage,
} from "./OnboardingSlideAnimations";
import {
  markDesktopOnboarded,
  markMobileOnboarded,
  requestDesktopOrWebNotificationPermission,
} from "./useDesktopShell";
import type { LogicThemeMode } from "../logic-theme";

const SLIDES: ReadonlyArray<{
  id: string;
  pill: string;
  preset: AmbientPreset;
  ctaLabel: string;
  Stage: React.ComponentType;
}> = [
  { id: "1", pill: "Overview", preset: "liquid-aurora", ctaLabel: "Next", Stage: ChaosArcsStage },
  { id: "2", pill: "Tools", preset: "converging-mesh", ctaLabel: "Next", Stage: ConvergingBeamsStage },
  { id: "3", pill: "Models", preset: "spatial-constellation", ctaLabel: "Next", Stage: ModelFanArcStage },
  { id: "4", pill: "Connect", preset: "dot-matrix-field", ctaLabel: "Next", Stage: DotMatrixWaveStage },
  { id: "5", pill: "Ready", preset: "liquid-aurora", ctaLabel: "Continue to Sign In", Stage: EffortlessPillsStage },
];

const THEME_PILLS: Array<{ id: LogicThemeMode; label: string; icon: typeof Sun }> = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

/**
 * Full-screen (`100vw x 100dvh`, zero scrollbar) 5-Slide Liquid Glass Showcase
 * scaled seamlessly for Mobile, Tablet, Laptop, Desktop, Desktop App, and TV.
 */
export function FirstRunOnboarding({
  themeMode,
  resolvedTheme = "light",
  onThemeChange,
  onComplete,
  modeTarget = "desktop",
}: {
  themeMode: LogicThemeMode;
  resolvedTheme?: "light" | "dark";
  onThemeChange: (mode: LogicThemeMode) => void;
  onComplete: () => void;
  modeTarget?: "desktop" | "mobile";
}) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [notifPerm, setNotifPerm] = useState<"idle" | "granted" | "denied">("idle");
  const dragStartX = useRef<number | null>(null);

  const current = SLIDES[index];
  const StageComponent = current.Stage;

  const finish = useCallback(() => {
    triggerSensory("tab_switch");
    if (modeTarget === "mobile") markMobileOnboarded(true);
    else markDesktopOnboarded(true);
    onComplete();
  }, [modeTarget, onComplete]);

  const goTo = useCallback(
    (nextIdx: number) => {
      if (nextIdx === index) return;
      setDirection(nextIdx > index ? 1 : -1);
      setIndex(nextIdx);
      triggerSensory("slide_change");
    },
    [index],
  );

  const goNext = useCallback(() => {
    if (index < SLIDES.length - 1) goTo(index + 1);
    else finish();
  }, [finish, goTo, index]);

  const goPrev = useCallback(() => {
    if (index > 0) goTo(index - 1);
  }, [goTo, index]);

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
    triggerSensory("toggle_flip");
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
        if (dx < -55) goNext();
        else if (dx > 55) goPrev();
      }}
      className="relative z-10 flex h-dvh w-screen flex-col items-center justify-between overflow-hidden px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(14px,env(safe-area-inset-top))] select-none sm:px-8"
    >
      <AmbientMotionBackground preset={current.preset} theme={resolvedTheme} />

      {/* Top Chrome: Safe below macOS traffic lights + Liquid Glass Bar + Skip */}
      <div
        data-tauri-drag-region
        className="relative z-30 flex w-full max-w-5xl items-center justify-between gap-2 pt-7 sm:pt-8"
      >
        <div className="hidden w-16 sm:block" />
        <LiquidGlassBar
          items={SLIDES.map((s) => ({ id: s.id, label: s.pill }))}
          activeId={current.id}
          onSelect={(id) => {
            const idx = SLIDES.findIndex((s) => s.id === id);
            if (idx >= 0) goTo(idx);
          }}
        />
        <button
          type="button"
          onClick={finish}
          className="lit-glass-bar px-3.5 py-1.5 text-xs font-semibold text-[var(--lit-text-muted,#52677C)] transition hover:text-[var(--lit-navy,#0B2545)]"
        >
          Skip
        </button>
      </div>

      {/* Center Full-Screen Slide Content (Zero Card Box Constraint) */}
      <div className="relative z-10 my-auto flex w-full flex-1 items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={current.id}
            custom={direction}
            initial={{ opacity: 0, x: direction > 0 ? 48 : -48, scale: 0.985 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: direction > 0 ? -48 : 48, scale: 0.985 }}
            transition={SPRING_FLUID}
            className="flex w-full flex-col items-center justify-center"
          >
            <StageComponent />

            {/* Compact Appearance + Alerts Controls on Slide 5 */}
            {index === SLIDES.length - 1 ? (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 px-4">
                <div className="lit-liquid-surface inline-flex items-center gap-1 rounded-full p-1">
                  {THEME_PILLS.map((t) => {
                    const Icon = t.icon;
                    const active = themeMode === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          triggerSensory("toggle_flip");
                          onThemeChange(t.id);
                        }}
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
                  className={`lit-liquid-surface inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    notifPerm === "granted"
                      ? "border-emerald-300 text-emerald-700 dark:text-emerald-300"
                      : "text-[var(--lit-navy,#0B2545)]"
                  }`}
                >
                  {notifPerm === "granted" ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <BellRing className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {notifPerm === "granted" ? "Alerts Enabled" : "Enable Alerts"}
                  </span>
                </button>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Controls Row: Dots + Back / Next */}
      <div className="relative z-20 flex w-full max-w-4xl items-center justify-between gap-4 pb-1">
        <div className="flex items-center gap-2">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Slide ${idx + 1}: ${s.pill}`}
              onClick={() => goTo(idx)}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === index ? "w-7 bg-[#1565C0] dark:bg-sky-400" : "w-2 bg-slate-300/80 dark:bg-slate-700"
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          {index > 0 ? (
            <button
              type="button"
              onClick={goPrev}
              className="lit-liquid-surface inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-[var(--lit-ink,#121826)] transition hover:-translate-y-0.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
          ) : null}

          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            onClick={goNext}
            className="lit-specular-pill lit-send-contrast inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold shadow-lg"
          >
            <span>{current.ctaLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        </div>
      </div>
    </div>
  );
}
