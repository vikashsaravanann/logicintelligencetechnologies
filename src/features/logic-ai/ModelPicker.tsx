"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Check, ChevronDown, Lock, X } from "lucide-react";
import { LOGIC_MODELS, canUseModel, type LogicModelId } from "@/config/logic-models";
import type { LogicPlanId } from "@/config/logic-plans";
import { triggerSensory } from "@/lib/sensory/useSensory";

type PopStyle = { top?: number; bottom?: number; right?: number; left?: number; maxHeight: number; origin: string };

/**
 * Model menu next to Send: Swift · Core · Prism · Forge · Apex.
 * Portaled to document.body so ancestor overflow-y-auto or backdrop-filter never
 * clips the top option (Logic Swift 1.0) on mobile or desktop opening pages.
 */
export function ModelPicker({
  value,
  onChange,
  planId,
  theme = "light",
  onUpgrade,
}: {
  value: LogicModelId;
  onChange: (m: LogicModelId) => void;
  planId: LogicPlanId;
  theme?: "light" | "dark";
  onUpgrade?: (suggestedPlan: "plus" | "pro" | "max") => void;
}) {
  const [open, setOpen] = useState(false);
  const [popStyle, setPopStyle] = useState<PopStyle | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || typeof window === "undefined") return;
    const update = () => {
      const rect = btnRef.current?.getBoundingClientRect();
      if (!rect) return;
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const spaceAbove = rect.top - 14;
      const spaceBelow = vh - rect.bottom - 14;
      const openBelow = spaceAbove < 280 && spaceBelow > spaceAbove;
      const right = Math.max(12, Math.min(vw - 312, vw - rect.right));
      setPopStyle({
        ...(openBelow
          ? { top: Math.round(rect.bottom + 8), maxHeight: Math.max(220, Math.min(390, Math.round(spaceBelow))) }
          : { bottom: Math.round(vh - rect.top + 8), maxHeight: Math.max(220, Math.min(390, Math.round(spaceAbove))) }),
        right: Math.round(right),
        origin: openBelow ? "top right" : "bottom right",
      });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("touchstart", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("touchstart", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current = LOGIC_MODELS.find((m) => m.id === value) ?? LOGIC_MODELS[0];

  const menuContent = (
    <>
      <div className="mb-1.5 flex items-center justify-between px-2 pt-0.5 sm:hidden">
        <span className="text-[12.5px] font-semibold text-[var(--lit-text-muted,#52677C)]">Select model</span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close model menu"
          className="grid h-7 w-7 place-items-center rounded-full bg-black/[0.05] text-[var(--lit-ink,#0F172A)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      {LOGIC_MODELS.map((m) => {
        const allowed = canUseModel(planId, m.id);
        const inner = (
          <>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-[14.5px] font-semibold text-[var(--lit-ink,#0F172A)]">
                {m.label}
                {!allowed ? (
                  <span className="rounded-full bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-700">
                    {m.minPlan === "plus" ? "Plus" : "Pro · Max · Team"}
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
              triggerSensory("model_switch");
              onChange(m.id);
              setOpen(false);
            }}
            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left [-webkit-tap-highlight-color:transparent] hover:bg-black/[0.05]"
          >
            {inner}
          </button>
        ) : onUpgrade ? (
          <button
            key={m.id}
            type="button"
            role="menuitem"
            onClick={() => {
              triggerSensory("menu_toggle");
              setOpen(false);
              onUpgrade(m.minPlan === "pro" ? "pro" : "plus");
            }}
            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left [-webkit-tap-highlight-color:transparent] hover:bg-black/[0.05]"
          >
            {inner}
          </button>
        ) : (
          <Link
            key={m.id}
            href="/logic/plans"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left [-webkit-tap-highlight-color:transparent] hover:bg-black/[0.05]"
          >
            {inner}
          </Link>
        );
      })}
      <p className="px-3 pb-1 pt-2 text-[11px] text-[var(--lit-text-muted,#52677C)]">Built on leading open models by Logic&nbsp;Intelligence&nbsp;Technologies.</p>
    </>
  );

  return (
    <div className="relative">
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          triggerSensory("menu_toggle");
          setOpen((v) => !v);
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        className="lit-liquid-inner flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-[var(--lit-navy,#0B2545)] transition hover:-translate-y-0.5 active:scale-[0.97]"
      >
        <span className="max-w-[10.5rem] truncate">{current.label}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-75" />
      </button>
      {open && typeof document !== "undefined"
        ? createPortal(
            <div data-logic-theme={theme} className="select-none">
              <button
                type="button"
                aria-label="Close model menu"
                tabIndex={-1}
                onClick={() => setOpen(false)}
                className="fixed inset-0 z-[88] bg-black/25 backdrop-blur-[2px] sm:hidden"
              />
              <div
                ref={menuRef}
                role="menu"
                style={{
                  ...(typeof window !== "undefined" && window.innerWidth >= 640 && popStyle
                    ? {
                        top: popStyle.top,
                        bottom: popStyle.bottom,
                        right: popStyle.right,
                        maxHeight: `${popStyle.maxHeight}px`,
                        transformOrigin: popStyle.origin,
                      }
                    : undefined),
                }}
                className="lit-popover lit-sheet sm:lit-pop fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-[90] mx-auto max-h-[80dvh] w-auto max-w-[380px] overflow-y-auto overscroll-contain rounded-[26px] p-2.5 sm:inset-x-auto sm:mx-0 sm:w-[300px] sm:p-2"
              >
                {menuContent}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
