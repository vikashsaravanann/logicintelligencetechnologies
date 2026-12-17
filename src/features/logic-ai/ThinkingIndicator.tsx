"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";

/**
 * Calm Liquid Glass response-wait indicator in crisp Black + soft-faded Light Blue
 * (with delicate Light Pink perimeter warmth):
 * - Beat 1 (~480ms): Three crisp micro-dots converge toward center.
 * - Beat 2 (continuous until first token): Morphs seamlessly into the circular
 *   Logic Super Intelligence emblem pulsing small -> slightly larger -> small.
 * - Shows a status caption ONLY when the backend emits a real execution stage
 *   (web search, PDF parsing, deep reasoning) — never fake labels for "Hello".
 */
export function ThinkingIndicator({ status }: { status?: string }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"dots" | "logo">(reduce ? "logo" : "dots");
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    const morphTimer = reduce ? undefined : setTimeout(() => setPhase("logo"), 480);
    const start = Date.now();
    const tick = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => {
      if (morphTimer) clearTimeout(morphTimer);
      clearInterval(tick);
    };
  }, [reduce]);

  const cleanStatus = status?.trim() || "";

  return (
    <div
      className="flex items-center gap-3 py-2.5"
      role="status"
      aria-live="polite"
      aria-label={cleanStatus ? `Logic Super Intelligence: ${cleanStatus}` : "Logic Super Intelligence is responding"}
    >
      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center" aria-hidden="true">
        {phase === "dots" && !reduce ? (
          <motion.span
            initial={{ opacity: 0.9, scale: 1 }}
            animate={{ opacity: 1, scale: [1, 0.94, 0.72] }}
            transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-1"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#0A0A0C] dark:bg-white motion-safe:animate-[lit-ws-dot_0.9s_ease-in-out_infinite]" />
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#38BDF8] motion-safe:animate-[lit-ws-dot_0.9s_ease-in-out_infinite]"
              style={{ animationDelay: "120ms" }}
            />
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#F9A8D4] dark:bg-[#BAE6FD] motion-safe:animate-[lit-ws-dot_0.9s_ease-in-out_infinite]"
              style={{ animationDelay: "240ms" }}
            />
          </motion.span>
        ) : (
          <span className="relative grid h-8 w-8 place-items-center">
            <span
              className="pointer-events-none absolute inset-0 rounded-full motion-safe:animate-[lit-ws-halo-soft_1.8s_ease-in-out_infinite]"
              style={{
                background:
                  "radial-gradient(circle, rgba(125,211,252,0.34) 0%, rgba(249,168,212,0.16) 55%, rgba(125,211,252,0) 80%)",
              }}
            />
            <motion.span
              initial={reduce ? false : { scale: 0.65, opacity: 0.4 }}
              animate={
                reduce
                  ? { scale: 1, opacity: 1 }
                  : { scale: [0.86, 1.08, 0.86], opacity: [0.88, 1, 0.88] }
              }
              transition={
                reduce
                  ? { duration: 0 }
                  : { duration: 1.75, repeat: Infinity, ease: "easeInOut" }
              }
              className="relative grid h-6 w-6 place-items-center rounded-full ring-1 ring-[#0A0A0C]/15 dark:ring-white/25"
            >
              <LogicOrbLogo size={22} />
            </motion.span>
          </span>
        )}
      </span>

      {cleanStatus ? (
        <span className="text-[13px] font-medium text-[#0A0A0C]/75 dark:text-white/80">
          <span className="rounded-full bg-[var(--lit-fade-sky,rgba(125,211,252,0.22))] px-2.5 py-0.5 text-[#0A0A0C] dark:bg-sky-400/15 dark:text-sky-200">
            {cleanStatus}…
          </span>
          {elapsedSec >= 8 ? (
            <span className="ml-2 text-[11.5px] tabular-nums text-[var(--lit-text-muted,#52677C)]">
              {elapsedSec}s
            </span>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
