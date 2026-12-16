"use client";

import { motion } from "framer-motion";
import { SPRING_GENTLE } from "./motion";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";

export function DesktopSplash({ fastTrack = false }: { fastTrack?: boolean }) {
  return (
    <motion.div
      key="desktop-splash"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={SPRING_GENTLE}
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden px-6 select-none"
    >
      {/* Top draggable titlebar strip safe for macOS traffic lights */}
      <div data-tauri-drag-region className="fixed inset-x-0 top-0 z-30 h-10" />

      <div className="relative flex flex-col items-center text-center">
        {/* Luminous Circular Animated Logic Orb */}
        <motion.div
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...SPRING_GENTLE, delay: 0.04 }}
          data-sweep="once"
          className="relative flex items-center justify-center"
        >
          <LogicOrbLogo size={72} />
        </motion.div>

        {/* Stage 2 wordmark glide */}
        <motion.h1
          initial={{ opacity: 0, y: 10, letterSpacing: "0.06em" }}
          animate={{ opacity: 1, y: 0, letterSpacing: "-0.02em" }}
          transition={{ ...SPRING_GENTLE, delay: fastTrack ? 0.08 : 0.25 }}
          className="mt-6 font-poppins text-2xl font-bold text-[var(--lit-ink,#121826)] sm:text-3xl"
        >
          Logic Super Intelligence
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 0.72, y: 0 }}
          transition={{ ...SPRING_GENTLE, delay: fastTrack ? 0.12 : 0.38 }}
          className="mt-1.5 text-xs font-medium tracking-wide text-[var(--lit-text-muted,#52677C)]"
        >
          by Logic Intelligence Technologies
        </motion.p>
      </div>
    </motion.div>
  );
}
