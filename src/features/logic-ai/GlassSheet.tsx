"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

/**
 * Frosted-glass sheet: slides up from the bottom on phones, a centred card on
 * larger screens. Escape and the backdrop close it; adapts to mobile virtual
 * keyboards so inputs inside the sheet stay visible while typing.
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
  const [vvHeight, setVvHeight] = useState<number | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();

    const vv = window.visualViewport;
    const syncVv = () => {
      if (!vv) return;
      setVvHeight(vv.height < window.innerHeight - 60 ? Math.round(vv.height) : null);
    };
    vv?.addEventListener("resize", syncVv);
    syncVv();

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      vv?.removeEventListener("resize", syncVv);
    };
  }, [onClose]);

  const close = (
    <button type="button" onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-black/10 bg-black/[0.04] text-[var(--lit-ink,#0F172A)] hover:bg-black/[0.08]" aria-label="Close">
      <X className="h-5 w-5" />
    </button>
  );

  return (
    <div
      style={vvHeight ? { height: `${vvHeight}px` } : undefined}
      className="fixed inset-x-0 top-0 z-[80] flex h-dvh items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button type="button" className="lit-fade absolute inset-0 bg-[#0B2545]/40" onClick={onClose} aria-label="Close" tabIndex={-1} />
      <div
        ref={ref}
        tabIndex={-1}
        className={`lit-popover lit-sheet relative flex max-h-[min(88dvh,100%-16px)] w-full flex-col overflow-hidden rounded-t-[28px] outline-none sm:rounded-[28px] ${wide ? "sm:max-w-2xl" : "sm:max-w-lg"}`}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-12 shrink-0 rounded-full bg-black/15 sm:hidden" aria-hidden />
        <div className="flex shrink-0 items-center gap-3 px-5 pb-2 pt-3 sm:pt-5">
          {closeSide === "left" ? close : null}
          <h2 className="min-w-0 flex-1 text-[18px] sm:text-[19px] font-semibold leading-snug text-[var(--lit-ink,#0F172A)]">{title}</h2>
          {closeSide === "right" ? close : null}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-2">{children}</div>
      </div>
    </div>
  );
}
