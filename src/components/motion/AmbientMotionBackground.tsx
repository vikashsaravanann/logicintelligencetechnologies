"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useDesktopAmbientActive } from "@/features/logic-ai/desktop/motion";

export type AmbientPreset =
  | "liquid-aurora"
  | "dot-matrix-field"
  | "spatial-constellation"
  | "converging-mesh"
  | "water-ripple";

const PRESET_VIDEOS: Record<AmbientPreset, string | undefined> = {
  "liquid-aurora": "/videos/ambient/ambient-peach-rose.mp4",
  "dot-matrix-field": undefined,
  "spatial-constellation": "/videos/ambient/ambient-orange-magenta.mp4",
  "converging-mesh": "/videos/ambient/ambient-lavender.mp4",
  "water-ripple": undefined,
};

/**
 * 5-Viewport (Mobile, Tablet, Laptop, Desktop, TV) GPU-composited ambient backdrop
 * supporting procedural Dot-Matrix Canvas waves, Light/Dark Liquid Glass scrims,
 * and drop-in looping motion videos (`public/videos/ambient/*.mp4`).
 */
export function AmbientMotionBackground({
  preset = "liquid-aurora",
  theme = "light",
  videoSrc,
  className = "",
}: {
  preset?: AmbientPreset;
  theme?: "light" | "dark";
  videoSrc?: string | null;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const ambientActive = useDesktopAmbientActive();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const resolvedVideo = videoSrc === null ? undefined : videoSrc || PRESET_VIDEOS[preset];
  const running = ambientActive && !prefersReduced;

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (running) {
      void vid.play().catch(() => undefined);
    } else {
      vid.pause();
    }
  }, [running, resolvedVideo]);

  useEffect(() => {
    if (preset !== "dot-matrix-field" && preset !== "water-ripple") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (ms: number) => {
      ctx.clearRect(0, 0, w, h);
      const t = running ? ms * 0.0014 : 0;

      if (preset === "water-ripple") {
        const cx = w * 0.5;
        const cy = h * 0.42;
        const maxR = Math.hypot(w, h) * 0.62;
        const rings = 6;
        for (let i = 0; i < rings; i++) {
          const progress = ((t * 0.14 + i / rings) % 1);
          const r = 42 + progress * maxR;
          const alpha = Math.sin(progress * Math.PI) * (theme === "dark" ? 0.22 : 0.26);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.strokeStyle =
            i % 2 === 0
              ? `rgba(125, 211, 252, ${alpha.toFixed(3)})`
              : `rgba(249, 168, 212, ${(alpha * 0.72).toFixed(3)})`;
          ctx.lineWidth = i % 2 === 0 ? 1.6 : 1.1;
          ctx.stroke();
        }
        const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, maxR * 0.75);
        grad.addColorStop(0, theme === "dark" ? "rgba(125, 211, 252, 0.10)" : "rgba(186, 230, 253, 0.28)");
        grad.addColorStop(0.55, theme === "dark" ? "rgba(249, 168, 212, 0.05)" : "rgba(249, 168, 212, 0.12)");
        grad.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        if (running) raf = window.requestAnimationFrame(draw);
        return;
      }

      const spacing = w >= 2560 ? 28 : w >= 1280 ? 22 : 18;
      const dotColor = theme === "dark" ? "rgba(148, 163, 184, 0.32)" : "rgba(15, 23, 42, 0.24)";
      ctx.fillStyle = dotColor;

      const cols = Math.ceil(w / spacing);
      const rows = Math.ceil(h / spacing);
      for (let ix = 0; ix <= cols; ix++) {
        const x = ix * spacing;
        const normX = x / Math.max(w, 1);
        // Converge left and right dot waves subtly toward the center horizon (IMG_7343 geometry)
        const edgeStrength = Math.abs(normX - 0.5) * 2;
        if (edgeStrength < 0.22) continue;

        for (let iy = 0; iy <= rows; iy++) {
          const y = iy * spacing;
          const wave = Math.sin(ix * 0.32 + t) * Math.cos(iy * 0.28 - t * 0.7);
          const centerBand = 1 - Math.min(1, Math.abs(y / Math.max(h, 1) - 0.5) * 2.2);
          const r = Math.max(0, (edgeStrength - 0.2) * centerBand * (2.1 + wave * 1.1));
          if (r > 0.35) {
            ctx.beginPath();
            ctx.arc(x, y, Math.min(r, 2.8), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (running) {
        raf = window.requestAnimationFrame(draw);
      }
    };

    resize();
    raf = window.requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [preset, running, theme]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${className}`}
    >
      {resolvedVideo && !prefersReduced ? (
        <video
          ref={videoRef}
          key={resolvedVideo}
          src={resolvedVideo}
          autoPlay
          loop
          muted
          playsInline
          className={`h-full w-full object-cover transition-opacity duration-700 ${
            theme === "dark" ? "opacity-28 saturate-125" : "opacity-24 saturate-110"
          }`}
        />
      ) : null}

      {preset === "dot-matrix-field" ? (
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      ) : null}

      {/* Dual-theme readable Liquid Glass veil preserving crisp WCAG contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            theme === "dark"
              ? "radial-gradient(120% 95% at 50% 45%, rgba(11,13,20,0.68) 0%, rgba(7,8,13,0.92) 85%)"
              : "radial-gradient(120% 95% at 50% 45%, rgba(255,255,255,0.78) 0%, rgba(248,250,252,0.94) 85%)",
        }}
      />
    </div>
  );
}
