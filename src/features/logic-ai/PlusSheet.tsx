"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { BookOpen, Camera, FileUp, Images, Lock, PenSquare, Telescope, UserRoundCog, Paperclip, X } from "lucide-react";
import { ACCEPT_ATTR, ATTACH_LIMIT_TEXT, IMAGE_ACCEPT } from "@/config/logic-attachments";

export type ComposeMode = "default" | "deep" | "guided" | "canvas";

type DesktopAnchor = { top?: number; bottom?: number; left: number; maxHeight: number; origin: string };

/**
 * The + sheet: Photos · Camera · Files tiles, then Canvas, Deep Research,
 * Guided Learning, More uploads and Personal Intelligence.
 * Portaled cleanly to document.body so .lit-glass's backdrop-filter never
 * traps the backdrop inside the composer (gray overlay bug) or clips the top.
 */
export function PlusSheet({
  mode,
  onMode,
  onFiles,
  onClose,
  pro,
  memoryOn,
  onMemory,
  anchorEl,
  theme = "light",
}: {
  mode: ComposeMode;
  onMode: (m: ComposeMode) => void;
  onFiles: (files: File[]) => void;
  onClose: () => void;
  pro: boolean;
  memoryOn: boolean;
  onMemory: (on: boolean) => void;
  anchorEl?: HTMLElement | null;
  theme?: "light" | "dark";
}) {
  const uid = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<DesktopAnchor | null>(null);
  const ids = { photos: `${uid}-photos`, camera: `${uid}-camera`, files: `${uid}-files` };
  const openPicker = (which: keyof typeof ids) => (document.getElementById(ids[which]) as HTMLInputElement | null)?.click();
  const pick = (list: FileList | null) => {
    if (list?.length) onFiles(Array.from(list));
    onClose();
  };

  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    const sync = () => {
      const rect = anchorEl?.getBoundingClientRect();
      if (!rect) return;
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const spaceAbove = rect.top - 14;
      const spaceBelow = vh - rect.bottom - 14;
      const openBelow = spaceAbove < 340 && spaceBelow > spaceAbove;
      const left = Math.max(12, Math.min(vw - 372, rect.left));
      setAnchor({
        ...(openBelow
          ? { top: Math.round(rect.bottom + 10), maxHeight: Math.max(260, Math.min(540, Math.round(spaceBelow))) }
          : { bottom: Math.round(vh - rect.top + 10), maxHeight: Math.max(260, Math.min(540, Math.round(spaceAbove))) }),
        left: Math.round(left),
        origin: openBelow ? "top left" : "bottom left",
      });
    };
    sync();
    window.addEventListener("resize", sync);
    window.addEventListener("scroll", sync, true);
    return () => {
      window.removeEventListener("resize", sync);
      window.removeEventListener("scroll", sync, true);
    };
  }, [anchorEl]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (sheetRef.current?.contains(t) || anchorEl?.contains(t)) return;
      onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDoc);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDoc);
    };
  }, [onClose, anchorEl]);

  const tile = (icon: React.ReactNode, label: string, onClick: () => void) => (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[76px] sm:h-[84px] flex-1 flex-col items-center justify-center gap-1.5 rounded-[20px] sm:rounded-[22px] bg-black/[0.05] text-[13px] sm:text-[13.5px] font-medium text-[var(--lit-ink,#0F172A)] [-webkit-tap-highlight-color:transparent] hover:bg-black/[0.08]"
    >
      {icon}
      {label}
    </button>
  );
  const row = (icon: React.ReactNode, title: string, sub: string, m: ComposeMode | null, onClick?: () => void) => {
    const on = m !== null && mode === m;
    return (
      <button
        type="button"
        onClick={onClick ?? (() => { onMode(on ? "default" : (m as ComposeMode)); onClose(); })}
        aria-pressed={m !== null ? on : undefined}
        className={`flex w-full items-center gap-3.5 rounded-2xl px-3 py-2.5 text-left [-webkit-tap-highlight-color:transparent] hover:bg-black/[0.05] ${on ? "bg-sky-50 ring-1 ring-sky-300/60" : ""}`}
      >
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${on ? "bg-sky-500 text-white" : "bg-black/[0.05] text-[var(--lit-ink,#0F172A)]"}`}>{icon}</span>
        <span className="min-w-0">
          <span className="block text-[14.5px] sm:text-[15px] font-medium text-[var(--lit-ink,#0F172A)]">{title}</span>
          <span className="block text-[12px] sm:text-[12.5px] text-[var(--lit-text-muted,#52677C)]">{sub}</span>
        </span>
      </button>
    );
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div data-logic-theme={theme} className="select-none">
      <button
        type="button"
        aria-label="Close tools menu"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 z-[88] bg-black/25 backdrop-blur-[2px] sm:bg-transparent sm:backdrop-blur-none"
      />
      <div
        ref={sheetRef}
        style={{
          ...(typeof window !== "undefined" && window.innerWidth >= 640 && anchor
            ? {
                top: anchor.top,
                bottom: anchor.bottom,
                left: anchor.left,
                maxHeight: `${anchor.maxHeight}px`,
                transformOrigin: anchor.origin,
              }
            : undefined),
        }}
        className="lit-popover lit-sheet sm:lit-pop fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-[90] mx-auto max-h-[82dvh] w-auto max-w-[400px] overflow-y-auto overscroll-contain rounded-[28px] p-3 sm:inset-x-auto sm:mx-0 sm:w-[360px] sm:max-w-[calc(100vw-24px)]"
        role="dialog"
        aria-label="Add to your message"
      >
        <div className="mb-2 flex items-center justify-between px-1 sm:hidden">
          <span className="text-[13px] font-semibold text-[var(--lit-text-muted,#52677C)]">Add to your message</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 place-items-center rounded-full bg-black/[0.05] text-[var(--lit-ink,#0F172A)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex gap-2">
          {tile(<Images className="h-6 w-6" />, "Photos", () => openPicker("photos"))}
          {tile(<Camera className="h-6 w-6" />, "Camera", () => openPicker("camera"))}
          {tile(<FileUp className="h-6 w-6" />, "Files", () => openPicker("files"))}
        </div>
        <input id={ids.photos} type="file" accept={`${IMAGE_ACCEPT},.heic,.heif,image/*`} multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
        <input id={ids.camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
        <input id={ids.files} type="file" accept={ACCEPT_ATTR} multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
        <div className="mt-2 space-y-0.5">
          {row(<PenSquare className="h-[18px] w-[18px]" />, "Canvas", "Code, write or build a full deliverable", "canvas")}
          {row(<Telescope className="h-[18px] w-[18px]" />, "Deep Research", "Get a detailed report with sources", "deep")}
          {row(<BookOpen className="h-[18px] w-[18px]" />, "Guided Learning", "Get step-by-step explanations", "guided")}
          {row(<Paperclip className="h-[18px] w-[18px]" />, "More uploads", "PDF, Word, text, Markdown, CSV, HTML, JSON, code and images", null, () => openPicker("files"))}
          {pro ? (
            <label className="flex w-full cursor-pointer items-center gap-3.5 rounded-2xl px-3 py-2.5 [-webkit-tap-highlight-color:transparent] hover:bg-black/[0.05]">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-black/[0.05] text-[var(--lit-ink,#0F172A)]"><UserRoundCog className="h-[18px] w-[18px]" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] sm:text-[15px] font-medium text-[var(--lit-ink,#0F172A)]">Personal Intelligence</span>
                <span className="block text-[12px] sm:text-[12.5px] text-[var(--lit-text-muted,#52677C)]">Use what Logic remembers about you</span>
              </span>
              <input type="checkbox" checked={memoryOn} onChange={(e) => onMemory(e.target.checked)} className="peer sr-only" />
              <span className="relative h-7 w-12 shrink-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-sky-500 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" aria-hidden />
            </label>
          ) : (
            <Link href="/logic/plans" onClick={onClose} className="flex w-full items-center gap-3.5 rounded-2xl px-3 py-2.5 [-webkit-tap-highlight-color:transparent] hover:bg-black/[0.05]">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-black/[0.05] text-[var(--lit-ink,#0F172A)]"><Lock className="h-[18px] w-[18px]" /></span>
              <span className="min-w-0">
                <span className="block text-[14.5px] sm:text-[15px] font-medium text-[var(--lit-ink,#0F172A)]">Personal Intelligence</span>
                <span className="block text-[12px] sm:text-[12.5px] text-sky-600">Upgrade to Pro or Max to unlock</span>
              </span>
            </Link>
          )}
        </div>
        <p className="mt-2 px-3 text-[11.5px] leading-snug text-[var(--lit-text-muted,#52677C)]">{ATTACH_LIMIT_TEXT}</p>
      </div>
    </div>,
    document.body,
  );
}
