"use client";

import { useEffect, useRef } from "react";
import type { Network } from "@/lib/admin/ai-lab-network";

/**
 * The training network: every neuron is a real source, skill, training run or model. A neuron glows as strongly as its
 * number, and signals travel only along links that carry data. Pauses when the tab is hidden; stands still for reduced motion.
 */
export function NeuralNetwork({ network }: { network: Network }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const columns = network.layers.map((_, layer) => network.neurons.flatMap((n, i) => (n.layer === layer ? [i] : [])));
    let points: { x: number; y: number }[] = [];
    let w = 0;
    let h = 0;
    let raf = 0;

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const side = w < 640 ? 40 : 90;
      const top = 54;
      const usable = h - top - 46;
      points = [];
      columns.forEach((members, layer) => {
        const x = side + (layer * (w - side * 2)) / (columns.length - 1);
        members.forEach((i, k) => {
          points[i] = { x, y: members.length === 1 ? top + usable / 2 : top + (k * usable) / (members.length - 1) };
        });
      });
    };

    const draw = (now: number) => {
      const dark = document.documentElement.classList.contains("dark");
      const blue = dark ? "125,211,252" : "2,132,199";
      const ink = dark ? "#e2e8f0" : "#0B2545";
      const soft = dark ? "#94a3b8" : "#64748B";
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);

      network.links.forEach((l) => {
        const a = points[l.from];
        const b = points[l.to];
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(${blue},${0.07 + l.strength * 0.22})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });

      // One signal per link that carries data; a stronger link sends faster. Offsets are spread evenly.
      if (!reduce) {
        network.links.forEach((l, i) => {
          if (l.strength <= 0) return;
          const a = points[l.from];
          const b = points[l.to];
          const p = (t * (0.12 + l.strength * 0.22) + i * 0.618) % 1;
          const q = Math.max(0, p - 0.1);
          const x = a.x + (b.x - a.x) * p;
          const y = a.y + (b.y - a.y) * p;
          const tx = a.x + (b.x - a.x) * q;
          const ty = a.y + (b.y - a.y) * q;
          const grad = ctx.createLinearGradient(tx, ty, x, y);
          grad.addColorStop(0, `rgba(${blue},0)`);
          grad.addColorStop(1, `rgba(${blue},0.9)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(x, y);
          ctx.stroke();
        });
      }

      network.neurons.forEach((n, i) => {
        const { x, y } = points[i];
        const g = n.level === 0 ? 0 : n.level * (reduce ? 1 : 0.88 + 0.12 * Math.sin(t * 1.6 + i));
        const r = n.layer === 3 ? 11 : 6.5;
        if (g > 0) {
          const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 3.6);
          halo.addColorStop(0, `rgba(56,189,248,${0.4 * g})`);
          halo.addColorStop(1, "rgba(56,189,248,0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(x, y, r * 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = dark ? "#0f172a" : "#ffffff";
        ctx.strokeStyle = `rgba(${blue},${0.45 + g * 0.55})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (g > 0) {
          ctx.fillStyle = `rgba(14,165,233,${0.25 + g * 0.75})`;
          ctx.beginPath();
          ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        if (w >= 640) {
          ctx.textAlign = "center";
          ctx.font = "600 11px system-ui, sans-serif";
          ctx.lineWidth = 3;
          ctx.strokeStyle = dark ? "rgba(15,23,42,0.85)" : "rgba(255,255,255,0.9)";
          const text = n.layer === 1 ? `${n.label} · ${n.detail}` : n.label;
          ctx.strokeText(text, x, y + r + 13);
          ctx.fillStyle = ink;
          ctx.fillText(text, x, y + r + 13);
          if (n.layer !== 1) {
            ctx.font = "400 11px system-ui, sans-serif";
            ctx.strokeText(n.detail, x, y + r + 27);
            ctx.fillStyle = soft;
            ctx.fillText(n.detail, x, y + r + 27);
          }
        }
      });

      ctx.textAlign = "center";
      ctx.fillStyle = soft;
      ctx.font = `600 ${w < 640 ? 9.5 : 12}px system-ui, sans-serif`;
      network.layers.forEach((name, layer) => {
        const first = columns[layer][0];
        if (first === undefined) return;
        const [a, b] = w < 640 && name.includes(" ") ? name.split(" ") : [name, ""];
        ctx.fillText(a, points[first].x, 18);
        if (b) ctx.fillText(b, points[first].x, 30);
      });

      if (!reduce) raf = requestAnimationFrame(draw);
    };

    build();
    const observer = new ResizeObserver(() => {
      build();
      if (reduce) draw(performance.now());
    });
    observer.observe(canvas);
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) raf = requestAnimationFrame(draw);
    };
    document.addEventListener("visibilitychange", onVisibility);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [network]);

  const height = Math.max(420, 90 + Math.max(...network.layers.map((_, l) => network.neurons.filter((n) => n.layer === l).length)) * 44);
  return (
    <figure className="relative overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-gradient-to-br from-sky-50 via-white to-indigo-50 shadow-2xs dark:border-white/10 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950">
      <canvas ref={canvasRef} className="block w-full" style={{ height }} role="img" aria-label={`Training network. ${network.neurons.map((n) => `${n.label}: ${n.detail}`).join("; ")}`} />
      <figcaption className="border-t border-[var(--lit-border-light,#DFE7EF)] px-4 py-3 text-center text-xs text-neutral-600 dark:border-white/10 dark:text-neutral-300">
        Each neuron shows a real number from training. An empty neuron has no data yet.
      </figcaption>
    </figure>
  );
}
