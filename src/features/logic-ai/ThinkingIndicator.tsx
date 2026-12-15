"use client";

import { useEffect, useState } from "react";

const STEPS = [
  { at: 0, text: "Thinking" },
  { at: 3, text: "Initialising" },
  { at: 7, text: "Deep analysing" },
  { at: 13, text: "Deep researching" },
  { at: 20, text: "Composing the answer" },
  { at: 28, text: "Almost there" },
];

/**
 * Shown while a reply is on its way. Three bouncing dots first; if the reply
 * takes longer than a few seconds, a ring fills gradually (about 30 seconds
 * for a full circle) with a short note on what is happening.
 */
export function ThinkingIndicator({ status }: { status?: string }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const t = setInterval(() => setSeconds((Date.now() - started) / 1000), 200);
    return () => clearInterval(t);
  }, []);

  const timed = [...STEPS].reverse().find((s) => seconds >= s.at) ?? STEPS[0];
  // A server status (for example "Searching the web") takes over while it is current.
  const step = status ? { at: 0, text: status } : timed;
  // The ring appears once the wait is noticeable; the label shows from the start.
  const long = seconds >= 3 || !!status;
  // Eases towards a full ring but never claims to be finished.
  const progress = Math.min(0.97, 1 - Math.exp(-seconds / 14));
  const r = 9;
  const c = 2 * Math.PI * r;

  return (
    <div className="flex items-center gap-3 py-2" role="status" aria-live="polite" aria-label={`Logic Super Intelligence is ${step.text.toLowerCase()}`}>
      {long ? (
        <svg width="24" height="24" viewBox="0 0 24 24" className="shrink-0 -rotate-90" aria-hidden>
          <circle cx="12" cy="12" r={r} fill="none" stroke="var(--lit-border-light,#DFE7EF)" strokeWidth="3" />
          <circle
            cx="12"
            cy="12"
            r={r}
            fill="none"
            stroke="var(--lit-teal,#1FA9A2)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - progress)}
            style={{ transition: "stroke-dashoffset 200ms linear" }}
          />
        </svg>
      ) : null}
      <span className="flex items-end gap-1" aria-hidden>
        <span className="h-2 w-2 animate-[lit-dot_1.1s_ease-in-out_infinite] rounded-full bg-[var(--lit-teal,#1FA9A2)]" />
        <span className="h-2 w-2 animate-[lit-dot_1.1s_ease-in-out_0.15s_infinite] rounded-full bg-[var(--lit-teal,#1FA9A2)]" />
        <span className="h-2 w-2 animate-[lit-dot_1.1s_ease-in-out_0.3s_infinite] rounded-full bg-[var(--lit-teal,#1FA9A2)]" />
      </span>
      <span className="text-[13px] text-[var(--lit-text-muted,#52677C)]">
          {step.text}… <span className="tabular-nums">{Math.floor(seconds)}s</span>
        </span>
      <style>{`@keyframes lit-dot{0%,60%,100%{transform:translateY(0);opacity:.55}30%{transform:translateY(-6px);opacity:1}}`}</style>
    </div>
  );
}
