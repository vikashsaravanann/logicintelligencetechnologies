"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BellRing, Check, Clock, Sparkles, X } from "lucide-react";
import { SPRING_FLUID } from "@/lib/sensory/motionTokens";
import { triggerSensory } from "@/lib/sensory/useSensory";
import { useLogicTheme } from "../logic-theme";
import type { LogicPlanId } from "@/config/logic-plans";

export interface QuotaModalState {
  kind: "80" | "100";
  usedPct: number;
  resetsAt: string | null;
  currentPlanId: LogicPlanId;
}

function nextUpgradeTier(planId: LogicPlanId): { id: "plus" | "pro" | "max"; label: string; cta: string; perk: string } {
  if (planId === "included") {
    return {
      id: "pro",
      label: "Pro",
      cta: "Get Pro",
      perk: "10× higher weekly token capacity, rapid 5h resets & Personal Intelligence.",
    };
  }
  if (planId === "plus") {
    return {
      id: "pro",
      label: "Pro",
      cta: "Get Pro",
      perk: "10× token limits, 5-hour session resets, Task, Voice & Browser modes.",
    };
  }
  return {
    id: "max",
    label: "Max",
    cta: "Get Max",
    perk: "50× capacity, Developer API keys unlocked & earliest flagship releases.",
  };
}

function formatCountdown(resetsAt: string | null, nowMs: number): string {
  if (!resetsAt) return "Soon";
  const diff = Math.max(0, new Date(resetsAt).getTime() - nowMs);
  if (diff === 0) return "Any moment now";
  const totalMin = Math.floor(diff / 60_000);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

/**
 * Proactive 80% Soft Warning & 100% Hard Limit Reached Liquid Glass Pop-Up.
 * Never clears drafted composer prompts and offers 1-tap transition to Pure In-App Checkout.
 */
export function UpgradeLimitModal({
  state,
  onClose,
  onUpgrade,
}: {
  state: QuotaModalState | null;
  onClose: () => void;
  onUpgrade: (suggestedPlan: "plus" | "pro" | "max") => void;
}) {
  const reduce = useReducedMotion();
  const { resolved: portalTheme } = useLogicTheme("system");
  const [mounted, setMounted] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [remindOnReset, setRemindOnReset] = useState(false);
  const [remindSaved, setRemindSaved] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!state) return;
    triggerSensory(state.kind === "100" ? "error" : "menu_toggle");
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [state]);

  const suggestion = useMemo(
    () => nextUpgradeTier(state?.currentPlanId ?? "included"),
    [state?.currentPlanId],
  );

  if (!mounted || !state) return null;

  const isHard = state.kind === "100";
  const pct = Math.min(100, Math.max(state.usedPct, isHard ? 100 : 80));
  const countdown = formatCountdown(state.resetsAt, nowMs);

  async function toggleReminder() {
    const next = !remindOnReset;
    setRemindOnReset(next);
    triggerSensory("toggle_flip");
    if (next) {
      await fetch("/api/logic/notifications/quota-reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetsAt: state?.resetsAt }),
      })
        .then((r) => {
          if (r.ok) setRemindSaved(true);
        })
        .catch(() => undefined);
    }
  }

  return createPortal(
    <AnimatePresence>
      <div
        data-logic-theme={portalTheme}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lit-quota-title"
        className={`fixed inset-0 z-[140] flex items-center justify-center bg-[#0A0A0C]/40 p-4 backdrop-blur-md ${portalTheme === "dark" ? "dark" : ""}`}
      >
        <motion.div
          initial={reduce ? { opacity: 1 } : { opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={SPRING_FLUID}
          className="lit-liquid-surface relative w-full max-w-[440px] rounded-[28px] p-6 text-[#0A0A0C] shadow-2xl dark:text-white"
        >
          <button
            type="button"
            onClick={() => {
              triggerSensory("drawer_close");
              onClose();
            }}
            aria-label="Close"
            className="lit-liquid-circle absolute right-4 top-4 grid h-10 w-10 shrink-0 place-items-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Animated Progress Ring + Indicator */}
          <div className="mb-4 flex items-center gap-3.5">
            <div className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--lit-fade-sky,rgba(125,211,252,0.24))]">
              <svg viewBox="0 0 36 36" className="h-12 w-12 -rotate-90">
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.12"
                  strokeWidth="3"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke={isHard ? "#EF4444" : "#0284C7"}
                  strokeWidth="3"
                  strokeDasharray={`${pct * 0.942} 100`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-[11px] font-bold tabular-nums">{pct}%</span>
            </div>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--lit-fade-sky,rgba(125,211,252,0.24))] px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#0A0A0C] dark:text-sky-200">
                {isHard ? "Limit Reached" : "Quota Heads Up"}
              </span>
              <h2 id="lit-quota-title" className="mt-1 text-lg font-bold tracking-tight">
                {isHard ? "Usage limit reached" : "You’re approaching your limit"}
              </h2>
            </div>
          </div>

          <p className="text-[13px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">
            {isHard
              ? `You’ve used 100% of your current window. Past chats, uploads, and downloads stay fully accessible. Resets in ${countdown}.`
              : `You’ve used ${pct}% of your current window (resets in ${countdown}). Starting shorter new chats stretches remaining capacity, or upgrade seamlessly for uninterrupted throughput.`}
          </p>

          {/* Live Reset Countdown Pill + Upgrade Perk Card */}
          <div className="mt-4 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-fade-sky,rgba(125,211,252,0.16))] p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#0284C7] dark:text-sky-300" />
                Logic SI {suggestion.label}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--lit-text-muted,#52677C)]">
                <Clock className="h-3 w-3" />
                Resets in {countdown}
              </span>
            </div>
            <p className="mt-1.5 text-[12px] leading-snug text-[#0A0A0C]/80 dark:text-white/80">
              {suggestion.perk}
            </p>
          </div>

          {isHard ? (
            <button
              type="button"
              onClick={() => void toggleReminder()}
              className="mt-3 flex w-full items-center justify-between rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] px-3.5 py-2.5 text-left text-xs font-semibold transition hover:bg-black/[0.03] dark:hover:bg-white/[0.06]"
            >
              <span className="inline-flex items-center gap-2">
                <BellRing className="h-3.5 w-3.5 text-[#0284C7] dark:text-sky-300" />
                <span>{remindSaved ? "Reminder armed for reset" : "Remind me when limit resets"}</span>
              </span>
              <span
                className={`grid h-5 w-5 place-items-center rounded-full ${
                  remindOnReset
                    ? "bg-[#0A0A0C] text-white dark:bg-white dark:text-[#0A0A0C]"
                    : "border border-slate-300 dark:border-slate-600"
                }`}
              >
                {remindOnReset ? <Check className="h-3 w-3" /> : null}
              </span>
            </button>
          ) : null}

          {/* Primary Actions */}
          <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
            <button
              type="button"
              onClick={() => {
                triggerSensory("tab_switch");
                onUpgrade(suggestion.id);
              }}
              className="lit-send-contrast inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full px-5 text-xs font-bold tracking-wide"
            >
              {suggestion.cta}
            </button>
            <button
              type="button"
              onClick={() => {
                triggerSensory("drawer_close");
                onClose();
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--lit-border-light,#DFE7EF)] px-5 text-xs font-semibold text-[var(--lit-text-muted,#52677C)] hover:bg-black/[0.03] dark:hover:bg-white/[0.06]"
            >
              {isHard ? "Close" : "Continue for now"}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body,
  );
}
