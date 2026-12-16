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
 * Unique pastel status animation in light blue, light purple and light pink:
 * smoothly alternates between an orbital halo ring and three floating harmonic dots
 * across Thinking -> Analyzing -> Deep Researching.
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
  const showDots = Math.floor(seconds / 2.4) % 2 === 1;

  return (
    <div className="flex items-center gap-3 py-2" role="status" aria-live="polite" aria-label={`Logic Super Intelligence is ${text.toLowerCase()}`}>
      <span className="relative flex h-7 w-9 shrink-0 items-center justify-center" aria-hidden>
        {showDots ? (
          <span className="lit-fade flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full motion-safe:animate-[lit-ws-dot_1.05s_ease-in-out_infinite]"
              style={{ backgroundColor: "#7DD3FC", animationDelay: "0ms" }}
            />
            <span
              className="h-2 w-2 rounded-full motion-safe:animate-[lit-ws-dot_1.05s_ease-in-out_infinite]"
              style={{ backgroundColor: "#C4B5FD", animationDelay: "160ms" }}
            />
            <span
              className="h-2 w-2 rounded-full motion-safe:animate-[lit-ws-dot_1.05s_ease-in-out_infinite]"
              style={{ backgroundColor: "#F9A8D4", animationDelay: "320ms" }}
            />
          </span>
        ) : (
          <span className="lit-fade relative grid h-7 w-7 place-items-center">
            <span
              className="absolute inset-0 rounded-full motion-safe:animate-[lit-ws-spin_1.15s_linear_infinite]"
              style={{
                background:
                  "conic-gradient(from 0deg, rgba(147,197,253,0.12) 0deg, #93C5FD 115deg, #C4B5FD 225deg, #F9A8D4 315deg, rgba(147,197,253,0.12) 360deg)",
                WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))",
                mask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))",
              }}
            />
            <span
              className="h-2.5 w-2.5 rounded-full motion-safe:animate-[lit-ws-breathe_1.6s_ease-in-out_infinite]"
              style={{ background: "linear-gradient(135deg, #93C5FD 0%, #C4B5FD 50%, #F9A8D4 100%)" }}
            />
          </span>
        )}
      </span>
      <span
        className="bg-[linear-gradient(90deg,#64748B_0%,#93C5FD_32%,#C4B5FD_52%,#F9A8D4_72%,#64748B_100%)] bg-[length:220%_100%] bg-clip-text text-[13.5px] font-medium text-transparent motion-safe:animate-[lit-ws-shimmer_2.3s_linear_infinite]"
      >
        {text}…
      </span>
      {seconds >= 6 ? <span className="text-[12px] tabular-nums text-[var(--lit-text-muted,#52677C)]">{Math.floor(seconds)}s</span> : null}
    </div>
  );
}
