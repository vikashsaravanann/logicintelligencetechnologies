"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/**
 * Frosted-glass sheet: slides up from the bottom on phones, a centred card on
 * larger screens. Escape and the backdrop close it; the page behind can't scroll.
 */
export function GlassSheet({
  title,
  onClose,
  children,
  closeSide = "left",
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  closeSide?: "left" | "right";
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const close = (
    <button type="button" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-black/10 bg-white text-[var(--lit-ink,#0F172A)] shadow-sm hover:opacity-90" aria-label="Close">
      <X className="h-5 w-5" />
    </button>
  );

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="lit-fade absolute inset-0 bg-[#0B2545]/40" onClick={onClose} aria-label="Close" tabIndex={-1} />
      <div
        ref={ref}
        tabIndex={-1}
        className={`lit-popover lit-sheet relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[32px] outline-none sm:rounded-[28px] ${wide ? "sm:max-w-2xl" : "sm:max-w-lg"}`}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-12 shrink-0 rounded-full bg-black/15 sm:hidden" aria-hidden />
        <div className="flex shrink-0 items-center gap-3 px-5 pb-2 pt-3 sm:pt-5">
          {closeSide === "left" ? close : null}
          <h2 className={`min-w-0 flex-1 text-[19px] font-semibold leading-snug text-[var(--lit-ink,#0F172A)] ${closeSide === "right" ? "" : ""}`}>{title}</h2>
          {closeSide === "right" ? close : null}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-2">{children}</div>
      </div>
    </div>
  );
}
