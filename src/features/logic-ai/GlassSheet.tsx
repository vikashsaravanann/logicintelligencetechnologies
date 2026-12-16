"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/**
 * Frosted-glass sheet portaled directly into document.body so ancestor
 * backdrop-filter or scroll containers never trap fixed positioning or
 * block iOS Safari software keyboards inside nested textareas.
 */
export function GlassSheet({
  title,
  onClose,
  children,
  closeSide = "left",
  wide = false,
  theme = "light",
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  closeSide?: "left" | "right";
  wide?: boolean;
  theme?: "light" | "dark";
}) {
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const [vvBox, setVvBox] = useState<{ height: number; top: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    // Prevent background scroll on touch devices without toggling body.overflow (which breaks iOS input focus).
    const preventBgScroll = (e: TouchEvent) => {
      if (scrollBodyRef.current?.contains(e.target as Node)) return;
      e.preventDefault();
    };
    document.addEventListener("touchmove", preventBgScroll, { passive: false });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("touchmove", preventBgScroll);
    };
  }, [onClose]);

  useLayoutEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const sync = () => {
      setVvBox(vv.height < window.innerHeight - 60 ? { height: Math.round(vv.height), top: Math.round(vv.offsetTop) } : null);
    };
    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
    };
  }, []);

  if (typeof document === "undefined") return null;

  const close = (
    <button
      type="button"
      onClick={onClose}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-black/10 bg-black/[0.04] text-[var(--lit-ink,#0F172A)] [-webkit-tap-highlight-color:transparent] hover:bg-black/[0.08]"
      aria-label="Close"
    >
      <X className="h-5 w-5" />
    </button>
  );

  return createPortal(
    <div
      data-logic-theme={theme}
      style={vvBox ? { height: `${vvBox.height}px`, transform: `translateY(${vvBox.top}px)` } : undefined}
      className="fixed inset-x-0 top-0 z-[95] flex h-dvh items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button type="button" className="lit-fade absolute inset-0 bg-black/35 backdrop-blur-[2px]" onClick={onClose} aria-label="Close" tabIndex={-1} />
      <div
        className={`lit-popover lit-sheet relative flex max-h-[min(88dvh,100%-16px)] w-full flex-col overflow-hidden rounded-t-[28px] outline-none sm:rounded-[28px] ${wide ? "sm:max-w-2xl" : "sm:max-w-lg"}`}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-12 shrink-0 rounded-full bg-black/15 sm:hidden" aria-hidden />
        <div className="flex shrink-0 items-center gap-3 px-5 pb-2 pt-3 sm:pt-5">
          {closeSide === "left" ? close : null}
          <h2 className="min-w-0 flex-1 text-[18px] sm:text-[19px] font-semibold leading-snug text-[var(--lit-ink,#0F172A)]">{title}</h2>
          {closeSide === "right" ? close : null}
        </div>
        <div
          ref={scrollBodyRef}
          className="lit-sheet-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-2"
        >
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
