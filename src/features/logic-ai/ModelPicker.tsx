"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Lock } from "lucide-react";
import { LOGIC_MODELS, canUseModel, type LogicModelId } from "@/config/logic-models";
import type { LogicPlanId } from "@/config/logic-plans";

/** Model menu next to Send: Opus · Cadence · Symphony (locked ones lead to the plans page). */
export function ModelPicker({ value, onChange, planId }: { value: LogicModelId; onChange: (m: LogicModelId) => void; planId: LogicPlanId }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const current = LOGIC_MODELS.find((m) => m.id === value) ?? LOGIC_MODELS[0];
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-9 items-center gap-1 rounded-full px-2.5 text-[12.5px] font-semibold text-[var(--lit-text-muted,#52677C)] hover:bg-black/[0.05] hover:text-[var(--lit-ink,#0F172A)]"
      >
        <span className="max-w-[9.5rem] truncate">{current.label}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0" />
      </button>
      {open ? (
        <div
          role="menu"
          className="lit-popover lit-pop absolute bottom-[calc(100%+8px)] right-0 z-50 max-h-[min(65dvh,380px)] w-[min(300px,calc(100vw-24px))] overflow-y-auto rounded-[24px] p-2"
          style={{ transformOrigin: "bottom right" }}
        >
          {LOGIC_MODELS.map((m) => {
            const allowed = canUseModel(planId, m.id);
            const inner = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[14.5px] font-semibold text-[var(--lit-ink,#0F172A)]">
                    {m.label}
                    {!allowed ? (
                      <span className="rounded-full bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-700">
                        {m.minPlan === "plus" ? "Plus" : "Pro · Max"}
                      </span>
                    ) : null}
                  </span>
                  <span className="block text-[12.5px] text-[var(--lit-text-muted,#52677C)]">{m.description}</span>
                </span>
                {allowed ? (value === m.id ? <Check className="h-4 w-4 shrink-0 text-sky-500" /> : null) : <Lock className="h-4 w-4 shrink-0 text-violet-500" />}
              </>
            );
            return allowed ? (
              <button
                key={m.id}
                type="button"
                role="menuitemradio"
                aria-checked={value === m.id}
                onClick={() => {
                  onChange(m.id);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-black/[0.05]"
              >
                {inner}
              </button>
            ) : (
              <Link key={m.id} href="/logic/plans" role="menuitem" className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-black/[0.05]">
                {inner}
              </Link>
            );
          })}
          <p className="px-3 pb-1 pt-2 text-[11px] text-[var(--lit-text-muted,#52677C)]">Built on leading open models by Logic Intelligence Technologies.</p>
        </div>
      ) : null}
    </div>
  );
}
