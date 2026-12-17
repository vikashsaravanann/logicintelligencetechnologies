"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";
import { SPRING_FLUID, SPRING_SNAPPY } from "@/lib/sensory/motionTokens";
import { triggerSensory } from "@/lib/sensory/useSensory";

/**
 * Signature 3-Beat macOS Liquid Glass Post-Login Workspace Morph (~800ms, non-blocking):
 * 1) Success Bloom + Orb checkmark + Welcome greeting + double haptic & chime
 * 2) Liquid Glass outward spring expansion dissolving login chrome
 * 3) Clean handoff into staggered Workspace reveal
 */
export function WorkspaceMorphTransition({
  displayName,
  onFinished,
}: {
  displayName: string;
  onFinished: () => void;
}) {
  useEffect(() => {
    triggerSensory("auth_success");
    const timer = setTimeout(onFinished, 780);
    return () => clearTimeout(timer);
  }, [onFinished]);

  return (
    <motion.div
      key="workspace-morph"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.06 }}
      transition={SPRING_FLUID}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden px-4"
    >
      {/* Beat 2: Expanding Translucent Liquid Glass Field */}
      <motion.div
        initial={{ scale: 0.72, borderRadius: "28px", opacity: 0.92 }}
        animate={{ scale: 1.35, borderRadius: "48px", opacity: 1 }}
        transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
        className="lit-liquid-surface flex h-[340px] w-full max-w-[460px] flex-col items-center justify-center px-6 text-center"
      >
        {/* Beat 1: Luminous Success Bloom + Orb Checkmark */}
        <motion.div
          initial={{ scale: 0.65, opacity: 0 }}
          animate={{ scale: [0.85, 1.08, 1], opacity: 1 }}
          transition={SPRING_SNAPPY}
          className="relative flex h-16 w-16 items-center justify-center"
        >
          <span
            aria-hidden="true"
            className="absolute -inset-3 rounded-full border border-emerald-400/50 animate-ping"
          />
          <LogicOrbLogo size={54} />
          <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md">
            <CheckCircle2 className="h-4 w-4" />
          </span>
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_FLUID, delay: 0.1 }}
          className="mt-5 font-poppins text-2xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)]"
        >
          Welcome back{displayName ? `, ${displayName}` : ""}
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.8 }}
          transition={{ delay: 0.18 }}
          className="mt-1 text-xs font-medium text-[var(--lit-text-muted,#52677C)]"
        >
          Opening Logic Super Intelligence…
        </motion.p>
      </motion.div>
    </motion.div>
  );
}
