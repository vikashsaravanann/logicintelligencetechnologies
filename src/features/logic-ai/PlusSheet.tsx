"use client";

import { useId } from "react";
import Link from "next/link";
import { BookOpen, Camera, FileUp, Images, Lock, PenSquare, Telescope, UserRoundCog, Paperclip } from "lucide-react";
import { ACCEPT_ATTR, ATTACH_LIMIT_TEXT, IMAGE_ACCEPT } from "@/config/logic-attachments";

export type ComposeMode = "default" | "deep" | "guided" | "canvas";

/**
 * The + sheet: Photos · Camera · Files tiles, then Canvas, Deep Research,
 * Guided Learning, More uploads and Personal Intelligence.
 */
export function PlusSheet({
  mode,
  onMode,
  onFiles,
  onClose,
  pro,
  memoryOn,
  onMemory,
}: {
  mode: ComposeMode;
  onMode: (m: ComposeMode) => void;
  onFiles: (files: File[]) => void;
  onClose: () => void;
  pro: boolean;
  memoryOn: boolean;
  onMemory: (on: boolean) => void;
}) {
  const uid = useId();
  const ids = { photos: `${uid}-photos`, camera: `${uid}-camera`, files: `${uid}-files` };
  const openPicker = (which: keyof typeof ids) => (document.getElementById(ids[which]) as HTMLInputElement | null)?.click();
  const pick = (list: FileList | null) => {
    if (list?.length) onFiles(Array.from(list));
    onClose();
  };

  const tile = (icon: React.ReactNode, label: string, onClick: () => void) => (
    <button type="button" onClick={onClick} className="flex h-[86px] flex-1 flex-col items-center justify-center gap-1.5 rounded-[22px] bg-black/[0.05] text-[13.5px] font-medium text-[var(--lit-ink,#0F172A)] hover:bg-black/[0.08]">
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
        className={`flex w-full items-center gap-3.5 rounded-2xl px-3 py-2.5 text-left hover:bg-black/[0.05] ${on ? "bg-sky-50 ring-1 ring-sky-200" : ""}`}
      >
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${on ? "bg-sky-500 text-white" : "bg-black/[0.05] text-[var(--lit-ink,#0F172A)]"}`}>{icon}</span>
        <span className="min-w-0">
          <span className="block text-[15px] font-medium text-[var(--lit-ink,#0F172A)]">{title}</span>
          <span className="block text-[12.5px] text-[var(--lit-text-muted,#52677C)]">{sub}</span>
        </span>
      </button>
    );
  };

  return (
    <div className="lit-glass lit-pop absolute bottom-[calc(100%+10px)] left-0 z-40 w-[min(360px,calc(100vw-24px))] rounded-[28px] p-3" role="dialog" aria-label="Add to your message">
      <div className="flex gap-2">
        {tile(<Images className="h-6 w-6" />, "Photos", () => openPicker("photos"))}
        {tile(<Camera className="h-6 w-6" />, "Camera", () => openPicker("camera"))}
        {tile(<FileUp className="h-6 w-6" />, "Files", () => openPicker("files"))}
      </div>
      <input id={ids.photos} type="file" accept={IMAGE_ACCEPT} multiple hidden onChange={(e) => pick(e.target.files)} />
      <input id={ids.camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files)} />
      <input id={ids.files} type="file" accept={ACCEPT_ATTR} multiple hidden onChange={(e) => pick(e.target.files)} />
      <div className="mt-2 space-y-0.5">
        {row(<PenSquare className="h-[18px] w-[18px]" />, "Canvas", "Code, write or build a full deliverable", "canvas")}
        {row(<Telescope className="h-[18px] w-[18px]" />, "Deep Research", "Get a detailed report with sources", "deep")}
        {row(<BookOpen className="h-[18px] w-[18px]" />, "Guided Learning", "Get step-by-step explanations", "guided")}
        {row(<Paperclip className="h-[18px] w-[18px]" />, "More uploads", "PDF, DOCX, TXT, MD, CSV, HTML and images", null, () => openPicker("files"))}
        {pro ? (
          <label className="flex w-full cursor-pointer items-center gap-3.5 rounded-2xl px-3 py-2.5 hover:bg-black/[0.05]">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-black/[0.05]"><UserRoundCog className="h-[18px] w-[18px]" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium text-[var(--lit-ink,#0F172A)]">Personal Intelligence</span>
              <span className="block text-[12.5px] text-[var(--lit-text-muted,#52677C)]">Use what Logic remembers about you</span>
            </span>
            <input type="checkbox" checked={memoryOn} onChange={(e) => onMemory(e.target.checked)} className="peer sr-only" />
            <span className="relative h-7 w-12 shrink-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-sky-500 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" aria-hidden />
          </label>
        ) : (
          <Link href="/logic/plans" className="flex w-full items-center gap-3.5 rounded-2xl px-3 py-2.5 hover:bg-black/[0.05]">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-black/[0.05]"><Lock className="h-[18px] w-[18px]" /></span>
            <span className="min-w-0">
              <span className="block text-[15px] font-medium text-[var(--lit-ink,#0F172A)]">Personal Intelligence</span>
              <span className="block text-[12.5px] text-sky-700">Upgrade to Pro or Max to unlock</span>
            </span>
          </Link>
        )}
      </div>
      <p className="mt-2 px-3 text-[11.5px] leading-snug text-[var(--lit-text-muted,#52677C)]">{ATTACH_LIMIT_TEXT}</p>
    </div>
  );
}
