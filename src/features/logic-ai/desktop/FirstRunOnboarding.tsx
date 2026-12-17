"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Monitor, Moon, Sun } from "lucide-react";
import { SPRING_FLUID, SPRING_SNAPPY } from "@/lib/sensory/motionTokens";
import { triggerSensory } from "@/lib/sensory/useSensory";
import { AmbientMotionBackground, type AmbientPreset } from "@/components/motion/AmbientMotionBackground";
import { NotificationEnableButton } from "../NotificationEnableButton";
import {
  ChaosArcsStage,
  ConvergingBeamsStage,
  DotMatrixWaveStage,
  EffortlessPillsStage,
  ModelFanArcStage,
} from "./OnboardingSlideAnimations";
import { markDesktopOnboarded, markMobileOnboarded } from "./useDesktopShell";
import type { LogicThemeMode } from "../logic-theme";

type SlideItem = {
  id: string;
  pill: string;
  preset: AmbientPreset;
  ctaLabel: string;
  Stage: React.ComponentType;
};

/** Strictly 3 slides for Mobile Apps: Tools -> Connect -> Ready */
const MOBILE_SLIDES: ReadonlyArray<SlideItem> = [
  { id: "1", pill: "Tools", preset: "converging-mesh", ctaLabel: "Next", Stage: ConvergingBeamsStage },
  { id: "2", pill: "Connect", preset: "dot-matrix-field", ctaLabel: "Next", Stage: DotMatrixWaveStage },
  { id: "3", pill: "Ready", preset: "water-ripple", ctaLabel: "Enter Workspace", Stage: EffortlessPillsStage },
];

/** Laptop & Desktop App showcase flow (no top pill bar) */
const DESKTOP_SLIDES: ReadonlyArray<SlideItem> = [
  { id: "1", pill: "Overview", preset: "water-ripple", ctaLabel: "Next", Stage: ChaosArcsStage },
  { id: "2", pill: "Tools", preset: "converging-mesh", ctaLabel: "Next", Stage: ConvergingBeamsStage },
  { id: "3", pill: "Models", preset: "water-ripple", ctaLabel: "Next", Stage: ModelFanArcStage },
  { id: "4", pill: "Connect", preset: "dot-matrix-field", ctaLabel: "Next", Stage: DotMatrixWaveStage },
  { id: "5", pill: "Ready", preset: "water-ripple", ctaLabel: "Enter Workspace", Stage: EffortlessPillsStage },
];

const THEME_PILLS: Array<{ id: LogicThemeMode; label: string; icon: typeof Sun }> = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

/**
 * Full-screen (`100vw x 100dvh`) Installed-App First-Run Onboarding.
 * - Top step-header pill bar (`Overview | Tools | Models | Connect | Ready`) removed globally.
 * - Mobile runs strictly 3 slides (`Tools -> Connect -> Ready`), zero Back, zero Skip, single-line `Enter Workspace`.
 * - Dark / Light contrast explicitly paired with `.dark` + `--lit-pill-active-fg`.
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
  const isMobile = modeTarget === "mobile";
  const slides = isMobile ? MOBILE_SLIDES : DESKTOP_SLIDES;
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const dragStartX = useRef<number | null>(null);

  const safeIndex = Math.min(index, slides.length - 1);
  const current = slides[safeIndex];
  const StageComponent = current.Stage;

  const finish = useCallback(() => {
    triggerSensory("tab_switch");
    if (isMobile) markMobileOnboarded(true);
    else markDesktopOnboarded(true);
    onComplete();
  }, [isMobile, onComplete]);

  const goTo = useCallback(
    (nextIdx: number) => {
      if (nextIdx === safeIndex) return;
      setDirection(nextIdx > safeIndex ? 1 : -1);
      setIndex(nextIdx);
      triggerSensory("slide_change");
    },
    [safeIndex],
  );

  const goNext = useCallback(() => {
    if (safeIndex < slides.length - 1) goTo(safeIndex + 1);
    else finish();
  }, [finish, goTo, safeIndex, slides.length]);

  const goPrev = useCallback(() => {
    if (!isMobile && safeIndex > 0) goTo(safeIndex - 1);
  }, [goTo, isMobile, safeIndex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft" && !isMobile) {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev, isMobile]);

  const isDark = resolvedTheme === "dark";

  return (
    <div
      data-logic-theme={resolvedTheme}
      onPointerDown={(e) => {
        dragStartX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (dragStartX.current === null) return;
        const dx = e.clientX - dragStartX.current;
        dragStartX.current = null;
        if (dx < -55) goNext();
        else if (dx > 55 && !isMobile) goPrev();
      }}
      className={`relative z-10 flex h-dvh w-screen flex-col items-center justify-between overflow-hidden px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(20px,env(safe-area-inset-top))] select-none sm:px-8 ${
        isDark ? "dark text-white" : "text-[#0A0A0C]"
      }`}
    >
      <AmbientMotionBackground preset={current.preset} theme={resolvedTheme} />

      {/* Draggable macOS titlebar space cleanly without step pills or square close button */}
      {!isMobile ? (
        <div
          data-tauri-drag-region
          className="relative z-30 flex w-full max-w-5xl items-center justify-end pt-6"
        >
          <button
            type="button"
            onClick={finish}
            className="lit-glass-bar rounded-full px-4 py-1.5 text-xs font-semibold text-[#475569] transition hover:text-[#0A0A0C] dark:text-zinc-300 dark:hover:text-white"
          >
            Skip
          </button>
        </div>
      ) : (
        <div className="h-3 shrink-0" />
      )}

      {/* Center Full-Screen Slide Content */}
      <div className="relative z-10 my-auto flex w-full flex-1 items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={`${modeTarget}-${current.id}`}
            custom={direction}
            initial={{ opacity: 0, x: direction > 0 ? 44 : -44, scale: 0.985 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: direction > 0 ? -44 : 44, scale: 0.985 }}
            transition={SPRING_FLUID}
            className="flex w-full flex-col items-center justify-center"
          >
            <StageComponent />

            {/* Light / Dark / System Switcher & Liquid Glass Notifications CTA on Final Ready Slide */}
            {safeIndex === slides.length - 1 ? (
              <div className="mt-6 flex flex-col items-center justify-center gap-3.5 px-4">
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
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? "bg-[var(--lit-pill-active-bg,#0A0A0C)] text-[var(--lit-pill-active-fg,#FFFFFF)] shadow-xs"
                            : "text-[#475569] hover:text-[#0A0A0C] dark:text-zinc-300 dark:hover:text-white"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                <NotificationEnableButton size="hero" />
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Controls Row: Pagination Dots + Single-Line Action CTA (with generous breathing space) */}
      <div className="relative z-20 mt-4 flex w-full max-w-4xl items-center justify-between gap-4 pt-2 pb-1">
        <div className="flex shrink-0 items-center gap-2">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Slide ${idx + 1}: ${s.pill}`}
              onClick={() => goTo(idx)}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === safeIndex ? "w-7 bg-[#1565C0] dark:bg-sky-400" : "w-2 bg-slate-300/85 dark:bg-zinc-700"
              }`}
            />
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {!isMobile && safeIndex > 0 ? (
            <button
              type="button"
              onClick={goPrev}
              className="lit-liquid-surface inline-flex min-h-[48px] items-center gap-1.5 whitespace-nowrap rounded-full px-5 text-xs font-semibold text-[#0A0A0C] transition hover:-translate-y-0.5 dark:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span>Back</span>
            </button>
          ) : null}

          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            onClick={goNext}
            className="lit-specular-pill lit-send-contrast inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 py-3 text-sm font-semibold shadow-lg sm:px-7"
          >
            <span className="whitespace-nowrap">{current.ctaLabel}</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </motion.button>
        </div>
      </div>
    </div>
  );
}
