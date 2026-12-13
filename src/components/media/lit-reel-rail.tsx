"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Play, Volume2, VolumeX, X } from "lucide-react";
import { PORTRAIT_REELS, type PortraitReel } from "@/config/videos";

/** One 9:16 card: a short muted preview that plays only while on screen. */
function ReelCard({ reel, onOpen }: { reel: PortraitReel; onOpen: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) setSrc(reel.preview);
        if (entry.intersectionRatio >= 0.6 && !document.hidden && !reduce) void video.play().catch(() => {});
        else video.pause();
      },
      { threshold: [0, 0.6], rootMargin: "200px 0px" }
    );
    io.observe(video);
    return () => io.disconnect();
  }, [reel.preview]);

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative shrink-0 snap-start w-[62vw] max-w-[220px] sm:w-[220px] overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[#0B2545] text-left shadow-xs transition-transform hover:-translate-y-1"
      aria-label={`Play: ${reel.title}`}
    >
      <video
        ref={ref}
        src={src ?? undefined}
        poster={reel.poster}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden
        className="block w-full aspect-[9/16] object-cover"
      />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 pt-10">
        <span className="flex items-center gap-2 text-xs font-semibold text-white">
          <Play className="w-3.5 h-3.5 shrink-0" aria-hidden />
          {reel.title}
        </span>
      </span>
    </button>
  );
}

/** Full reel with sound in a modal player. */
function ReelPlayer({ reel, onClose }: { reel: PortraitReel; onClose: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    void ref.current?.play().catch(() => {
      // Autoplay with sound can be blocked; fall back to muted playback.
      if (ref.current) {
        ref.current.muted = true;
        setMuted(true);
        void ref.current.play().catch(() => {});
      }
    });
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={reel.title}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div className="relative h-[min(86vh,760px)] aspect-[9/16]" onClick={(e) => e.stopPropagation()}>
        <video
          ref={ref}
          src={reel.full}
          poster={reel.poster}
          muted={muted}
          playsInline
          controls={false}
          loop
          className="h-full w-full rounded-2xl object-cover bg-black"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 rounded-full bg-white/90 p-2 text-[#0B2545] shadow-sm hover:bg-white"
        >
          <X className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-pressed={!muted}
          onClick={() => {
            const next = !muted;
            if (ref.current) ref.current.muted = next;
            setMuted(next);
          }}
          className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-[#0B2545] shadow-sm hover:bg-white"
        >
          {muted ? <VolumeX className="w-4 h-4" aria-hidden /> : <Volume2 className="w-4 h-4" aria-hidden />}
          {muted ? "Sound on" : "Sound off"}
        </button>
      </div>
    </div>,
    document.body
  );
}

interface Props {
  ids: string[];
  title?: string;
  subtitle?: string;
  className?: string;
}

/** Horizontal snap row of portrait reels in LIT's card style. */
export default function LitReelRail({ ids, title, subtitle, className = "" }: Props) {
  const reels = ids.map((id) => PORTRAIT_REELS[id]).filter((r): r is PortraitReel => Boolean(r));
  const [open, setOpen] = useState<PortraitReel | null>(null);
  const close = useCallback(() => setOpen(null), []);
  if (reels.length === 0) return null;

  return (
    <section className={className} aria-label={title ?? "Short videos"}>
      {title ? (
        <div className="mb-5">
          <h2 className="text-xl sm:text-2xl font-bold font-display text-[var(--lit-navy,#0B2545)]">{title}</h2>
          {subtitle ? <p className="text-sm text-[var(--lit-text-muted,#52677C)] mt-1">{subtitle}</p> : null}
        </div>
      ) : null}
      <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-3 -mx-1 px-1 [scrollbar-width:thin]">
        {reels.map((r) => (
          <ReelCard key={r.id} reel={r} onOpen={() => setOpen(r)} />
        ))}
      </div>
      {open ? <ReelPlayer reel={open} onClose={close} /> : null}
    </section>
  );
}
