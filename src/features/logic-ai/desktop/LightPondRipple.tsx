"use client";

import { useEffect, useRef } from "react";

/**
 * Interactive 2D wave-equation Pond Ripple canvas adapted from Vikash-Portfolio-main's `MAKERS.ripple`
 * onto a crisp White/Light (or Dark when explicitly active) Liquid Glass stage.
 * Uses only GPU-friendly 2D grid math at 96x64 scaled cleanly via bilinear canvas draw,
 * automatically pausing when `active` is false or `prefers-reduced-motion` is enabled.
 */
export function LightPondRipple({
  active = true,
  theme = "light",
  seedPulse = 0,
}: {
  active?: boolean;
  theme?: "light" | "dark";
  seedPulse?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dropQueueRef = useRef<Array<{ x: number; y: number; r: number; f: number }>>([]);

  useEffect(() => {
    dropQueueRef.current.push({ x: 0.5, y: 0.44, r: 5.5, f: 2.6 });
  }, [seedPulse]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    const SW = 96;
    const SH = 64;
    let cur = new Float32Array(SW * SH);
    let prev = new Float32Array(SW * SH);

    const off = document.createElement("canvas");
    off.width = SW;
    off.height = SH;
    const offCtx = off.getContext("2d");
    if (!offCtx) return;
    const imgData = offCtx.createImageData(SW, SH);

    function drop(nx: number, ny: number, radius: number, force: number) {
      const cx = nx * SW;
      const cy = ny * SH;
      const yMin = Math.max(1, Math.floor(cy - radius));
      const yMax = Math.min(SH - 1, Math.ceil(cy + radius));
      const xMin = Math.max(1, Math.floor(cx - radius));
      const xMax = Math.min(SW - 1, Math.ceil(cx + radius));
      for (let j = yMin; j < yMax; j++) {
        for (let i = xMin; i < xMax; i++) {
          const d = Math.hypot(i - cx, j - cy) / radius;
          if (d < 1) {
            cur[j * SW + i] += force * (0.5 + 0.5 * Math.cos(d * Math.PI));
          }
        }
      }
    }

    function step() {
      for (let j = 1; j < SH - 1; j++) {
        for (let i = 1; i < SW - 1; i++) {
          const k = j * SW + i;
          prev[k] = ((cur[k - 1] + cur[k + 1] + cur[k - SW] + cur[k + SW]) * 0.5 - prev[k]) * 0.984;
        }
      }
      const swap = prev;
      prev = cur;
      cur = swap;
    }

    function syncSize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(window.innerWidth * dpr));
      const h = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas!.width !== w || canvas!.height !== h) {
        canvas!.width = w;
        canvas!.height = h;
      }
    }

    syncSize();
    drop(0.5, 0.44, 6, 2.8);

    const onPointerDown = (e: PointerEvent) => {
      if (reduce || !active) return;
      drop(e.clientX / Math.max(1, window.innerWidth), e.clientY / Math.max(1, window.innerHeight), 4.5, 2.4);
    };

    let lastMove = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (reduce || !active) return;
      const now = performance.now();
      if (now - lastMove < 36) return;
      lastMove = now;
      drop(e.clientX / Math.max(1, window.innerWidth), e.clientY / Math.max(1, window.innerHeight), 2.8, 0.65);
    };

    window.addEventListener("resize", syncSize);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let rafId = 0;
    let nextDrop = performance.now() + 900;

    function render(now: number) {
      while (dropQueueRef.current.length > 0) {
        const d = dropQueueRef.current.shift()!;
        drop(d.x, d.y, d.r, d.f);
      }

      if (!reduce && active) {
        if (now > nextDrop) {
          drop(0.18 + Math.random() * 0.64, 0.18 + Math.random() * 0.64, 3.2, 1.35);
          nextDrop = now + 1500 + Math.random() * 1100;
        }
        step();
      }

      const px = imgData.data;
      const isDark = theme === "dark";

      for (let j = 1; j < SH - 1; j++) {
        for (let i = 1; i < SW - 1; i++) {
          const k = j * SW + i;
          const dx = cur[k + 1] - cur[k - 1];
          const dy = cur[k + SW] - cur[k - SW];
          const caustic = Math.max(0, Math.min(1, Math.abs(dx) * 0.45 + Math.abs(dy) * 0.45));
          const highlight = Math.max(0, Math.min(1, (dx - dy) * 0.38));
          const idx = k * 4;

          if (isDark) {
            px[idx] = 56 + highlight * 140;
            px[idx + 1] = 189 + highlight * 55;
            px[idx + 2] = 248;
            px[idx + 3] = Math.round(caustic * 72);
          } else {
            // Soft sky/cobalt light refraction over crisp white porcelain
            px[idx] = Math.round(14 + highlight * 210);
            px[idx + 1] = Math.round(116 + highlight * 125);
            px[idx + 2] = 245;
            px[idx + 3] = Math.round(caustic * 48);
          }
        }
      }

      offCtx!.putImageData(imgData, 0, 0);
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      ctx!.imageSmoothingEnabled = true;
      ctx!.imageSmoothingQuality = "high";
      ctx!.drawImage(off, 0, 0, canvas!.width, canvas!.height);

      if (!reduce && active) {
        rafId = requestAnimationFrame(render);
      }
    }

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", syncSize);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [active, theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
