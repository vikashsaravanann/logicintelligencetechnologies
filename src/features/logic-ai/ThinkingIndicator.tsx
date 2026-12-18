"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";

/**
 * Preserves the exact spinning Logic Super Intelligence emblem untouched
 * while rendering dynamic Claude/ChatGPT-style shimmering status labels
 * directly to its right (`Thinking…`, `Analyzing…`, `Deep thinking…`,
 * `Deep analyzing…`, `Deep researching…`, `Reading project context…`).
 */
export function ThinkingIndicator({ status }: { status?: string }) {
  const reduce = useReducedMotion();
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const tick = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => clearInterval(tick);
  }, []);

  const rawStatus = status?.trim() || (elapsedSec >= 4 ? "Analyzing" : "Thinking");
  const displayStatus = rawStatus.endsWith("...") || rawStatus.endsWith("…")
    ? rawStatus.replace(/\.{3}$/, "…")
    : `${rawStatus}…`;

  return (
    <div
      className="inline-flex items-center gap-2 py-1.5"
      role="status"
      aria-live="polite"
      aria-label={`Logic Super Intelligence: ${rawStatus}`}
    >
      {/* Existing spinning Logic SI logo animation preserved 100% intact */}
      <span className="relative flex h-6 w-6 shrink-0 items-center justify-center" aria-hidden="true">
        <span className="relative grid h-6 w-6 place-items-center">
          <span
            className="pointer-events-none absolute inset-0 rounded-full motion-safe:animate-[lit-ws-halo-soft_1.8s_ease-in-out_infinite]"
            style={{
              background:
                "radial-gradient(circle, rgba(125,211,252,0.34) 0%, rgba(249,168,212,0.16) 55%, rgba(125,211,252,0) 80%)",
            }}
          />
          <motion.span
            initial={reduce ? false : { scale: 0.72, opacity: 0.6 }}
            animate={
              reduce
                ? { scale: 1, opacity: 1 }
                : { scale: [0.88, 1.07, 0.88], opacity: [0.9, 1, 0.9] }
            }
            transition={
              reduce
                ? { duration: 0 }
                : { duration: 1.75, repeat: Infinity, ease: "easeInOut" }
            }
            className="relative grid h-5 w-5 place-items-center rounded-full ring-1 ring-[#0A0A0C]/15 dark:ring-white/25"
          >
            <LogicOrbLogo size={18} />
          </motion.span>
        </span>
      </span>

      {/* Claude / ChatGPT-style shimmering + crossfading status text directly beside the spinning logo */}
      <div className="flex min-w-0 items-center gap-2">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={displayStatus}
            initial={reduce ? false : { opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -3 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="lit-shimmer-text truncate text-[12.5px] leading-none font-medium tracking-[-0.01em]"
          >
            {displayStatus}
          </motion.span>
        </AnimatePresence>
        {elapsedSec >= 8 ? (
          <span className="shrink-0 text-[11.5px] tabular-nums text-[var(--lit-text-muted,#52677C)]">
            {elapsedSec}s
          </span>
        ) : null}
      </div>
    </div>
  );
}
