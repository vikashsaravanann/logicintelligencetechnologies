"use client";

import { useEffect, useState } from "react";

/** Stages shown while a reply is on its way (the server's own status takes over when it sends one). */
const STEPS = [
  { at: 0, text: "Thinking" },
  { at: 4, text: "Analyzing" },
  { at: 10, text: "Deep Researching" },
  { at: 20, text: "Composing the answer" },
  { at: 32, text: "Almost there" },
];

/**
 * A rotating gradient ring with a breathing core, and the current stage:
 * Thinking… → Analyzing… → Deep Researching…
 */
export function ThinkingIndicator({ status }: { status?: string }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const t = setInterval(() => setSeconds((Date.now() - started) / 1000), 250);
    return () => clearInterval(t);
  }, []);

  const timed = [...STEPS].reverse().find((s) => seconds >= s.at) ?? STEPS[0];
  const text = status?.trim() ? status.trim() : timed.text;

  return (
    <div className="flex items-center gap-3 py-2" role="status" aria-live="polite" aria-label={`Logic Super Intelligence is ${text.toLowerCase()}`}>
      <span className="relative grid h-7 w-7 shrink-0 place-items-center" aria-hidden>
        <span
          className="absolute inset-0 rounded-full motion-safe:animate-[lit-ws-spin_1.1s_linear_infinite]"
          style={{
            background: "conic-gradient(from 0deg, rgba(14,165,233,0) 0deg, #38BDF8 120deg, #6366F1 250deg, #A855F7 330deg, rgba(168,85,247,0) 360deg)",
            WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))",
            mask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))",
          }}
        />
        <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 motion-safe:animate-[lit-ws-breathe_1.6s_ease-in-out_infinite]" />
      </span>
      <span
        className="bg-[linear-gradient(90deg,#52677C_0%,#52677C_40%,#0EA5E9_50%,#52677C_60%,#52677C_100%)] bg-[length:200%_100%] bg-clip-text text-[13.5px] font-medium text-transparent motion-safe:animate-[lit-ws-shimmer_2.2s_linear_infinite]"
      >
        {text}…
      </span>
      {seconds >= 6 ? <span className="text-[12px] tabular-nums text-[var(--lit-text-muted,#52677C)]">{Math.floor(seconds)}s</span> : null}
    </div>
  );
}
