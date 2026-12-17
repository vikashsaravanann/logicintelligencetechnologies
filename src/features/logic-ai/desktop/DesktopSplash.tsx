"use client";

import { useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { SPRING_GENTLE, SPRING_SNAPPY } from "./motion";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";

/**
 * Crisp White/Light Liquid Glass App Opening Animation:
 * Interactive gyroscope orb + double Pond Ripple halo + liquid progress fill.
 * Advances immediately on click/Space/Enter, or automatically after 10 seconds.
 */
export function DesktopSplash({
  fastTrack = false,
  onContinue,
}: {
  fastTrack?: boolean;
  onContinue?: () => void;
}) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!onContinue) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onContinue]);

  return (
    <motion.div
      key="desktop-splash"
      role={onContinue ? "button" : undefined}
      tabIndex={onContinue ? 0 : undefined}
      aria-label={onContinue ? "Click anywhere to continue to Logic Super Intelligence" : undefined}
      onClick={onContinue}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03, filter: "blur(6px)" }}
      transition={SPRING_GENTLE}
      className={`relative z-10 flex h-dvh w-full flex-col items-center justify-between overflow-hidden px-6 py-9 select-none ${
        onContinue ? "cursor-pointer" : ""
      }`}
    >
      {/* Top draggable titlebar strip safe for macOS traffic lights */}
      <div
        data-tauri-drag-region
        onClick={(e) => e.stopPropagation()}
        className="fixed inset-x-0 top-0 z-30 h-10"
      />

      <div />

      {/* Center Interactive Kinetic Emblem Stage */}
      <div className="relative flex flex-col items-center text-center">
        {/* Soft Luminous Liquid-Glass Aura behind Orb */}
        <motion.div
          aria-hidden="true"
          animate={
            prefersReduced
              ? { opacity: 0.45 }
              : {
                  scale: [0.92, 1.14, 0.92],
                  opacity: [0.42, 0.72, 0.42],
                }
          }
          transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute -top-10 h-56 w-56 rounded-full blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(56,189,248,0.28) 0%, rgba(99,102,241,0.18) 50%, rgba(255,255,255,0) 75%)",
          }}
        />

        {/* Orb Container with Continuous Pond Ripples & Gyroscope Orbit */}
        <motion.div
          initial={prefersReduced ? false : { scale: 0.84, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={SPRING_GENTLE}
          className="relative flex h-44 w-44 items-center justify-center sm:h-48 sm:w-48"
        >
          {/* Pond Ripple Ring 1 */}
          {!prefersReduced && (
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.65, opacity: 0.7 }}
              animate={{ scale: 1.55, opacity: 0 }}
              transition={{ duration: 2.8, repeat: Infinity, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-4 rounded-full border border-sky-400/45"
            />
          )}

          {/* Pond Ripple Ring 2 (staggered) */}
          {!prefersReduced && (
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.65, opacity: 0.6 }}
              animate={{ scale: 1.65, opacity: 0 }}
              transition={{ duration: 2.8, delay: 1.4, repeat: Infinity, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-4 rounded-full border border-indigo-400/35"
            />
          )}

          {/* Outer Precision Rotating Gyroscope Ring */}
          <motion.div
            aria-hidden="true"
            animate={prefersReduced ? undefined : { rotate: 360 }}
            transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
            className="pointer-events-none absolute inset-2 rounded-full border border-dashed border-sky-500/30"
          >
            <span className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-gradient-to-tr from-[#0284C7] to-[#6366F1] shadow-[0_0_12px_rgba(56,189,248,0.8)]" />
          </motion.div>

          {/* Counter-Rotating Inner Glass Ring */}
          <motion.div
            aria-hidden="true"
            animate={prefersReduced ? undefined : { rotate: -360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="pointer-events-none absolute inset-7 rounded-full border border-indigo-500/20"
          >
            <span className="absolute -bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#38BDF8] shadow-[0_0_8px_rgba(56,189,248,0.7)]" />
          </motion.div>

          {/* Breathing Central Emblem */}
          <motion.div
            data-sweep="once"
            animate={
              prefersReduced
                ? undefined
                : {
                    y: [0, -5, 0],
                    scale: [1, 1.035, 1],
                  }
            }
            transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
            className="relative z-10 flex items-center justify-center rounded-full bg-white/60 p-2 shadow-[0_14px_40px_rgba(14,165,233,0.16)] ring-1 ring-black/5 backdrop-blur-md dark:bg-white/10 dark:ring-white/15"
          >
            <LogicOrbLogo size={88} />
          </motion.div>
        </motion.div>

        {/* Crisp Brand Headline Only (Zero model names) */}
        <motion.h1
          initial={prefersReduced ? false : { opacity: 0, y: 12, letterSpacing: "0.06em" }}
          animate={{ opacity: 1, y: 0, letterSpacing: "-0.025em" }}
          transition={{ ...SPRING_GENTLE, delay: fastTrack ? 0.05 : 0.16 }}
          className="mt-5 font-poppins text-3xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)] sm:text-4xl"
        >
          Logic Super Intelligence
        </motion.h1>

        {/* Smooth 10-Second Liquid Progress Bar + Shimmer */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_SNAPPY, delay: 0.24 }}
          className="mt-6 flex flex-col items-center gap-3.5"
        >
          <div className="relative h-1.5 w-52 overflow-hidden rounded-full bg-sky-500/12 ring-1 ring-black/[0.04] dark:ring-white/10">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 10, ease: "linear" }}
              style={{ transformOrigin: "left center" }}
              className="h-full w-full rounded-full bg-gradient-to-r from-[#1565C0] via-[#0EA5E9] to-[#6366F1]"
            />
            <div className="lit-shimmer-slide pointer-events-none absolute inset-y-0 w-16 rounded-full bg-white/45 blur-[2px]" />
          </div>

          <motion.span
            animate={prefersReduced ? undefined : { opacity: [0.72, 1, 0.72] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            className="lit-desktop-glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-[var(--lit-ink,#121826)] shadow-sm"
          >
            <span>Click anywhere to continue</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#1565C0]" />
          </motion.span>
        </motion.div>
      </div>

      {/* Serene Minimal Company Footer */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.35 }}
        className="text-center"
      >
        <p className="text-xs font-semibold text-[var(--lit-ink,#121826)]">
          Engineered by Logic Intelligence Technologies
        </p>
        <p className="mt-0.5 text-[11px] text-[var(--lit-text-muted,#52677C)]">
          Coimbatore · Light Liquid Glass Desktop Shell
        </p>
      </motion.div>
    </motion.div>
  );
}
