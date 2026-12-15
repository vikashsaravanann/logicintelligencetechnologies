"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { LANDSCAPE_FILMS } from "@/config/videos";

interface Props {
  id: keyof typeof LANDSCAPE_FILMS | string;
  className?: string;
  caption?: string;
}

/**
 * Landscape brand film. Plays muted only while at least ~35% is on screen,
 * pauses when the tab is hidden, and offers a Sound on / off control.
 * Phones get the 720p file; desktops the 1080p file. Nothing downloads until
 * the film nears the viewport.
 */
export default function LitFilm({ id, className = "", caption }: Props) {
  const film = LANDSCAPE_FILMS[id];
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [muted, setMuted] = useState(true);

  // Whether the film is on screen right now (kept in a ref so the play attempts below can read it).
  const visibleRef = useRef(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || !film) return;
    const wide = window.matchMedia("(min-width: 1024px)").matches;
    // Phones only autoplay video that is muted and inline; set both on the element itself.
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;

    const tryPlay = () => {
      if (!visibleRef.current || document.hidden || !video.currentSrc) return;
      const p = video.play();
      if (p) p.catch(() => {
        // Some browsers refuse the first call while the file is still buffering; retry once it can play.
        video.addEventListener("canplay", () => void video.play().catch(() => {}), { once: true });
      });
    };

    const loader = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSrc(wide && film.src1080 ? film.src1080 : film.src720);
          loader.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    loader.observe(video);

    const player = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        visibleRef.current = entry.intersectionRatio >= 0.25;
        if (visibleRef.current) tryPlay();
        else video.pause();
      },
      { threshold: [0, 0.25, 0.6] }
    );
    player.observe(video);

    // The file arrives after the first visibility check, so try again once it has data.
    video.addEventListener("loadeddata", tryPlay);
    video.addEventListener("canplay", tryPlay);
    const onVisibility = () => {
      if (document.hidden) video.pause();
      else tryPlay();
    };
    document.addEventListener("visibilitychange", onVisibility);
    // Safety net: some mobile browsers skip the events above when returning to a page from history.
    const retry = window.setInterval(() => {
      if (visibleRef.current && video.paused && video.readyState >= 2 && !document.hidden) tryPlay();
    }, 1500);
    return () => {
      loader.disconnect();
      player.disconnect();
      video.removeEventListener("loadeddata", tryPlay);
      video.removeEventListener("canplay", tryPlay);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(retry);
    };
  }, [film]);

  if (!film) return null;

  function toggleSound() {
    const video = ref.current;
    if (!video) return;
    const next = !muted;
    video.muted = next;
    setMuted(next);
    if (!next) void video.play().catch(() => {});
  }

  return (
    <figure className={`relative overflow-hidden rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-[#0B2545] shadow-sm ${className}`}>
      <video
        ref={ref}
        src={src ?? undefined}
        poster={film.poster}
        muted={muted}
        autoPlay
        loop
        playsInline
        preload="metadata"
        aria-label={film.title}
        className="block w-full aspect-video object-cover"
      />
      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={!muted}
        className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-[#0B2545] shadow-sm backdrop-blur hover:bg-white"
      >
        {muted ? <VolumeX className="w-4 h-4" aria-hidden /> : <Volume2 className="w-4 h-4" aria-hidden />}
        {muted ? "Sound on" : "Sound off"}
      </button>
      {caption ? (
        <figcaption className="absolute bottom-4 left-4 max-w-[60%] text-xs sm:text-sm font-semibold text-white drop-shadow">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
