"use client";

import { useEffect, useRef } from "react";

type Particle = {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  length: number;
  color: string;
  alpha: number;
  drift: number;
};

const PALETTE_LIGHT = [
  "#4338CA", // deep indigo
  "#2563EB", // cobalt blue
  "#7C3AED", // violet
  "#D97706", // warm amber
  "#EAB308", // golden yellow
  "#DC2626", // coral red
];

const PALETTE_DARK = [
  "#818CF8",
  "#60A5FA",
  "#A78BFA",
  "#FBBF24",
  "#FACC15",
  "#F87171",
];

/**
 * Radial swirling multicolor particle field matching the Google Antigravity
 * copy-paste code authorization screen. GPU-accelerated, retina-scaled, and
 * honors both dark mode and prefers-reduced-motion.
 */
export function SwirlingParticleBackdrop({ dark = false }: { dark?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];

    const buildParticles = () => {
      const palette = dark ? PALETTE_DARK : PALETTE_LIGHT;
      const maxDim = Math.max(width, height, 800);
      const count = Math.min(260, Math.max(140, Math.floor((width * height) / 6200)));
      particles = Array.from({ length: count }, (_, i) => {
        const ringT = (i % 45) / 45;
        const radius = 150 + ringT * (maxDim * 0.48) + Math.random() * 28;
        const sector = (Math.cos((i * 1.618) % (Math.PI * 2)) + 1) / 2;
        const paletteIdx = Math.min(
          palette.length - 1,
          Math.floor((sector * 0.7 + Math.random() * 0.3) * palette.length),
        );
        return {
          angle: Math.random() * Math.PI * 2,
          radius,
          speed: (0.00045 + Math.random() * 0.0009) * (1 - ringT * 0.35),
          size: 1.3 + Math.random() * 2.1,
          length: 2.5 + ringT * 7.5,
          color: palette[paletteIdx]!,
          alpha: 0.35 + Math.random() * 0.55,
          drift: Math.random() * Math.PI * 2,
        };
      });
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildParticles();
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;

      for (const p of particles) {
        if (!reducedMotion) {
          p.angle += p.speed;
        }
        const wobble = reducedMotion ? 0 : Math.sin(t * 0.0006 + p.drift) * 6;
        const r = p.radius + wobble;
        const x = cx + Math.cos(p.angle) * r;
        const y = cy + Math.sin(p.angle) * r * 0.88;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.roundRect(-p.length / 2, -p.size / 2, p.length, p.size, p.size / 2);
        ctx.fill();
        ctx.restore();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    resize();
    rafId = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [dark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
