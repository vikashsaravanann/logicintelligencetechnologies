"use client";

import { motion } from "framer-motion";
import { SPRING_GENTLE } from "./motion";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";

/**
 * Crisp White/Light App Opening Animation blending Campus Drivers' zoomed emblem + shimmer progress pill
 * with Vikash-Portfolio-main's serene Liquid Glass timing.
 */
export function DesktopSplash({ fastTrack = false }: { fastTrack?: boolean }) {
  return (
    <motion.div
      key="desktop-splash"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={SPRING_GENTLE}
      className="relative z-10 flex h-dvh w-full flex-col items-center justify-between overflow-hidden px-6 py-8 select-none"
    >
      {/* Top draggable titlebar strip safe for macOS traffic lights */}
      <div data-tauri-drag-region className="fixed inset-x-0 top-0 z-30 h-10" />

      <div />

      <div className="lit-splash-zoom relative flex flex-col items-center text-center">
        {/* Expanding serene Pond Ripple halo around the Logic Orb */}
        <motion.div
          aria-hidden="true"
          initial={{ scale: 0.72, opacity: 0.65 }}
          animate={{ scale: 1.75, opacity: 0 }}
          transition={{ duration: fastTrack ? 0.55 : 1.05, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute -inset-6 rounded-full border border-sky-400/35"
        />

        <div data-sweep="once" className="relative flex items-center justify-center rounded-full p-1">
          <LogicOrbLogo size={82} />
        </div>

        <motion.h1
          initial={{ opacity: 0, y: 10, letterSpacing: "0.04em" }}
          animate={{ opacity: 1, y: 0, letterSpacing: "-0.025em" }}
          transition={{ ...SPRING_GENTLE, delay: fastTrack ? 0.06 : 0.22 }}
          className="mt-6 font-poppins text-2xl font-bold text-[var(--lit-navy,#0B2545)] sm:text-3xl"
        >
          Logic Super Intelligence
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 0.85, y: 0 }}
          transition={{ ...SPRING_GENTLE, delay: fastTrack ? 0.1 : 0.32 }}
          className="mt-1.5 text-xs font-medium tracking-wide text-[var(--lit-text-muted,#52677C)]"
        >
          Opus 0.1 · Cadence 0.1 · Symphony 0.1
        </motion.p>

        {/* Campus Drivers inspired sleek shimmer progress pill */}
        <div className="mt-5 h-1.5 w-44 overflow-hidden rounded-full bg-sky-500/12">
          <div className="lit-shimmer-slide h-full w-20 rounded-full bg-gradient-to-r from-[#1565C0] via-[#38BDF8] to-[#6366F1]" />
        </div>
      </div>

      <div className="text-center">
        <p className="text-xs font-semibold text-[var(--lit-ink,#121826)]">
          Engineered by Logic Intelligence Technologies
        </p>
        <p className="mt-0.5 text-[11px] text-[var(--lit-text-muted,#52677C)]">
          Coimbatore · Light Liquid Glass Desktop Shell
        </p>
      </div>
    </motion.div>
  );
}
