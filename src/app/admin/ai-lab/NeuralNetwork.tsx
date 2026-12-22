"use client";

import { useEffect, useRef } from "react";

/**
 * A live neural network: layers of neurons, every connection drawn, and signals
 * travelling forward through it. Neurons glow when a signal arrives, so the
 * activity ripples from input to output. Pure canvas, no data, no text.
 * Pauses when the tab is hidden; shows a still frame for reduced motion.
 */
const LAYERS = [6, 10, 14, 14, 10, 4];

type Neuron = { x: number; y: number; layer: number; glow: number; phase: number };
type Edge = { a: number; b: number; w: number };
type Pulse = { edge: number; t: number; speed: number };

export function NeuralNetwork() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dark = () => document.documentElement.classList.contains("dark");

    let neurons: Neuron[] = [];
    let edges: Edge[] = [];
    let outgoing: number[][] = [];
    let pulses: Pulse[] = [];
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = performance.now();
    let spawnAcc = 0;

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const padX = Math.max(28, w * 0.06);
      const padY = 26;
      neurons = [];
      LAYERS.forEach((count, li) => {
        const x = padX + (li * (w - padX * 2)) / (LAYERS.length - 1);
        for (let i = 0; i < count; i++) {
          const y = count === 1 ? h / 2 : padY + (i * (h - padY * 2)) / (count - 1);
          neurons.push({ x, y, layer: li, glow: 0, phase: Math.random() * Math.PI * 2 });
        }
      });
      edges = [];
      outgoing = neurons.map(() => []);
      let start = 0;
      for (let li = 0; li < LAYERS.length - 1; li++) {
        const next = start + LAYERS[li];
        for (let a = start; a < next; a++) {
          for (let b = next; b < next + LAYERS[li + 1]; b++) {
            outgoing[a].push(edges.length);
            edges.push({ a, b, w: 0.25 + Math.random() * 0.75 });
          }
        }
        start = next;
      }
      pulses = [];
    };

    const fire = (from: number) => {
      const outs = outgoing[from];
      if (!outs.length) return;
      // Each neuron passes the signal on to a few of its strongest links.
      const picks = 1 + Math.floor(Math.random() * 2);
      for (let k = 0; k < picks; k++) {
        const e = outs[Math.floor(Math.random() * outs.length)];
        pulses.push({ edge: e, t: 0, speed: 0.55 + edges[e].w * 0.6 });
      }
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const isDark = dark();
      ctx.clearRect(0, 0, w, h);

      // Connections
      ctx.lineWidth = 1;
      for (const e of edges) {
        const a = neurons[e.a];
        const b = neurons[e.b];
        ctx.strokeStyle = isDark ? `rgba(125,211,252,${0.05 + e.w * 0.08})` : `rgba(14,116,144,${0.05 + e.w * 0.08})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      if (!reduce) {
        // New signals enter at the input layer.
        spawnAcc += dt;
        while (spawnAcc > 0.18) {
          spawnAcc -= 0.18;
          const i = Math.floor(Math.random() * LAYERS[0]);
          neurons[i].glow = 1;
          fire(i);
        }
        // Move signals; when one arrives, that neuron lights up and fires on.
        const arrived: number[] = [];
        pulses = pulses.filter((p) => {
          p.t += p.speed * dt * 1.6;
          if (p.t >= 1) {
            arrived.push(edges[p.edge].b);
            return false;
          }
          return true;
        });
        for (const n of arrived) {
          neurons[n].glow = 1;
          if (Math.random() < 0.85) fire(n);
        }
        if (pulses.length > 260) pulses.splice(0, pulses.length - 260);
      }

      // Signals with short glowing trails
      for (const p of pulses) {
        const e = edges[p.edge];
        const a = neurons[e.a];
        const b = neurons[e.b];
        const x = a.x + (b.x - a.x) * p.t;
        const y = a.y + (b.y - a.y) * p.t;
        const tx = a.x + (b.x - a.x) * Math.max(0, p.t - 0.12);
        const ty = a.y + (b.y - a.y) * Math.max(0, p.t - 0.12);
        const grad = ctx.createLinearGradient(tx, ty, x, y);
        grad.addColorStop(0, "rgba(56,189,248,0)");
        grad.addColorStop(1, isDark ? "rgba(125,211,252,0.95)" : "rgba(2,132,199,0.9)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.fillStyle = isDark ? "#e0f2fe" : "#0369a1";
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Neurons
      const t = now / 1000;
      for (const n of neurons) {
        n.glow = Math.max(0, n.glow - dt * 1.4);
        const breathe = reduce ? 0 : (Math.sin(t * 1.6 + n.phase) + 1) * 0.08;
        const g = Math.min(1, n.glow + breathe);
        const r = 4.5 + g * 2.5;
        if (g > 0.05) {
          const halo = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 4);
          halo.addColorStop(0, `rgba(56,189,248,${0.35 * g})`);
          halo.addColorStop(1, "rgba(56,189,248,0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(n.x, n.y, r * 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = isDark ? `rgba(15,23,42,1)` : "#ffffff";
        ctx.strokeStyle = isDark ? `rgba(125,211,252,${0.55 + g * 0.45})` : `rgba(2,132,199,${0.5 + g * 0.5})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (g > 0.1) {
          ctx.fillStyle = isDark ? `rgba(186,230,253,${g})` : `rgba(14,165,233,${g})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, r * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reduce) raf = requestAnimationFrame(draw);
    };

    build();
    const ro = new ResizeObserver(() => {
      build();
      if (reduce) draw(performance.now());
    });
    ro.observe(canvas);
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) {
        last = performance.now();
        raf = requestAnimationFrame(draw);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-gradient-to-br from-sky-50 via-white to-indigo-50 shadow-2xs dark:border-white/10 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950">
      <canvas ref={canvasRef} className="block h-[280px] w-full sm:h-[360px] lg:h-[420px]" aria-hidden="true" />
    </div>
  );
}
