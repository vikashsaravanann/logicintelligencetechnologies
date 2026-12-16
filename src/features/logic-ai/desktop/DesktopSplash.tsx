"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { SPRING_GENTLE } from "./motion";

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
        {/* Luminous Logic SI Orb inside translucent Liquid Glass ring */}
        <motion.div
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...SPRING_GENTLE, delay: 0.04 }}
          data-sweep="once"
          className="lit-desktop-glass lit-specular-pill relative flex h-20 w-20 items-center justify-center rounded-[24px] p-2.5 shadow-2xl"
        >
          <Image
            src="/logic-app/icon-192.png"
            alt="Logic Super Intelligence"
            width={64}
            height={64}
            priority
            className="h-14 w-14 rounded-2xl object-cover"
          />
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
