"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  Code2,
  Cpu,
  FileText,
  Globe,
  MessageSquare,
  Mic,
  PlugZap,
  Sparkles,
  Terminal,
} from "lucide-react";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";
import { SPRING_FLUID, SPRING_GENTLE } from "@/lib/sensory/motionTokens";

/**
 * Slide 1 (IMG_7337): "End Workflow Chaos" — thin orbital trajectory arcs & 6 frosted tool icons
 * floating cleanly around the centered editorial headline + 3 aligned insight columns.
 */
export function ChaosArcsStage() {
  const reduce = useReducedMotion();
  const tools = [
    { icon: Code2, label: "Editor", pos: "left-[4%] top-[16%] sm:left-[10%] sm:top-[18%]", badge: "12" },
    { icon: Terminal, label: "CLI", pos: "left-[20%] top-[6%] sm:left-[26%] sm:top-[10%]", badge: "99+" },
    { icon: MessageSquare, label: "Chat", pos: "right-[20%] top-[7%] sm:right-[24%] sm:top-[12%]", badge: "3" },
    { icon: Globe, label: "Browser", pos: "right-[4%] top-[20%] sm:right-[10%] sm:top-[22%]", badge: "Live" },
    { icon: FileText, label: "PDFs", pos: "left-[10%] bottom-[16%] sm:left-[18%] sm:bottom-[16%]", badge: "OCR" },
    { icon: BookOpen, label: "Docs", pos: "right-[10%] bottom-[15%] sm:right-[18%] sm:bottom-[15%]", badge: "API" },
  ];

  return (
    <div className="relative flex w-full flex-col items-center justify-center overflow-hidden px-4 py-10 sm:py-14">
      <svg
        aria-hidden="true"
        viewBox="0 0 800 400"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35 dark:opacity-25"
      >
        <path
          d="M 70 110 Q 220 190 310 150"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          className="text-slate-400"
        />
        <path
          d="M 720 115 Q 600 200 490 155"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          className="text-slate-400"
        />
        <path
          d="M 160 320 Q 320 270 395 305"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          className="text-slate-400"
        />
        <path
          d="M 650 320 Q 520 265 445 300"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          className="text-slate-400"
        />
      </svg>

      {tools.map((t, idx) => {
        const Icon = t.icon;
        return (
          <motion.div
            key={t.label}
            animate={reduce ? undefined : { y: idx % 2 === 0 ? [-4, 4, -4] : [4, -4, 4] }}
            transition={{ duration: 3.4 + idx * 0.25, repeat: Infinity, ease: "easeInOut" }}
            className={`lit-liquid-surface absolute hidden rounded-2xl p-2.5 sm:flex sm:items-center sm:gap-2 ${t.pos}`}
          >
            <Icon className="h-4 w-4 text-[#1565C0] dark:text-sky-400" />
            <span className="text-[11px] font-semibold text-[var(--lit-navy,#0B2545)]">{t.label}</span>
            <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
              {t.badge}
            </span>
          </motion.div>
        );
      })}

      <div className="relative z-10 max-w-2xl text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#1565C0] dark:text-sky-400">
          Slide 1 · End Workflow Chaos
        </p>
        <h1 className="mt-3 font-poppins text-3xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)] sm:text-5xl">
          The current way we work is fragmented.
        </h1>
        <div className="mt-8 grid grid-cols-1 gap-4 text-left sm:grid-cols-3">
          {[
            { k: "Zero tab switching", d: "Unite PDF analysis, web citations & coding inside one thread." },
            { k: "Unified context", d: "Every file, preference & conversation stays coherent across devices." },
            { k: "Instant recall", d: "Jump cleanly from mobile PWA to macOS Desktop without losing state." },
          ].map((col) => (
            <div key={col.k} className="lit-liquid-inner rounded-2xl p-3.5">
              <p className="text-xs font-bold text-[var(--lit-navy,#0B2545)]">{col.k}</p>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--lit-text-muted,#52677C)]">{col.d}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 2 (IMG_7338): "Your Tools. One Intelligence." — 5 top frosted icon nodes
 * with converging multi-color gradient flow beams pouring into LogicOrbLogo.
 */
export function ConvergingBeamsStage() {
  const reduce = useReducedMotion();
  const nodes = [
    { label: "Chat", icon: MessageSquare },
    { label: "Voice", icon: Mic },
    { label: "CLI", icon: Terminal },
    { label: "MCP", icon: PlugZap },
    { label: "SDK", icon: Code2 },
  ];

  return (
    <div className="relative flex w-full max-w-3xl flex-col items-center px-4 text-center">
      {/* Top Row of 5 Frosted Liquid Glass Nodes */}
      <div className="relative z-10 grid w-full max-w-xl grid-cols-5 gap-2 sm:gap-4">
        {nodes.map((n, i) => {
          const Icon = n.icon;
          const offset = Math.abs(i - 2) * 8;
          return (
            <motion.div
              key={n.label}
              initial={reduce ? false : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: offset }}
              transition={{ ...SPRING_FLUID, delay: i * 0.05 }}
              className="lit-liquid-surface flex flex-col items-center rounded-2xl px-2 py-3 sm:py-4"
            >
              <Icon className="h-5 w-5 text-[#1565C0] dark:text-sky-400" />
              <span className="mt-1.5 text-[11px] font-semibold text-[var(--lit-navy,#0B2545)]">
                {n.label}
              </span>
            </motion.div>
          );
        })}
      </div>

      {/* Converging Luminous Gradient Curves Flowing Downward */}
      <svg aria-hidden="true" viewBox="0 0 600 120" className="my-1 h-16 w-full max-w-xl sm:h-24">
        <defs>
          <linearGradient id="litBeamGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#A855F7" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#EC4899" stopOpacity="0.95" />
          </linearGradient>
        </defs>
        {[60, 180, 300, 420, 540].map((x, idx) => (
          <motion.path
            key={x}
            d={`M ${x} 0 C ${x} 60, 300 72, 300 120`}
            fill="none"
            stroke="url(#litBeamGrad)"
            strokeWidth="2"
            strokeDasharray="6 6"
            animate={reduce ? undefined : { strokeDashoffset: [24, 0] }}
            transition={{ duration: 1.4, delay: idx * 0.12, repeat: Infinity, ease: "linear" }}
          />
        ))}
      </svg>

      {/* Center Headline + Bottom Glowing Logic Core */}
      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#1565C0] dark:text-sky-400">
        Slide 2 · Unified Surface
      </p>
      <h1 className="mt-2 font-poppins text-3xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)] sm:text-5xl">
        Your Tools. One Intelligence.
      </h1>
      <p className="mt-2.5 max-w-xl text-sm text-[var(--lit-text-muted,#52677C)]">
        Logic Super Intelligence connects Voice, CLI, MCP, and APIs seamlessly in your own environment.
      </p>

      <motion.div
        animate={reduce ? undefined : { scale: [1, 1.05, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="lit-liquid-surface mt-5 flex items-center justify-center rounded-3xl p-3.5 shadow-[0_14px_40px_rgba(236,72,153,0.22)]"
      >
        <LogicOrbLogo size={54} />
      </motion.div>
    </div>
  );
}

/**
 * Slide 3 (IMG_7340–7342): "Three Models. One Seamless Arc." — arched fan of frosted preview
 * cards gently responding to pointer movement over the centered headline.
 */
export function ModelFanArcStage() {
  const reduce = useReducedMotion();
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const cards = [
    { label: "Logic Opus 0.1", tone: "from-sky-500/15 to-blue-500/5", rot: -18, y: 24 },
    { label: "Deep Research", tone: "from-emerald-500/15 to-teal-500/5", rot: -9, y: 8 },
    { label: "Logic Cadence 0.1", tone: "from-violet-500/15 to-purple-500/5", rot: 0, y: 0 },
    { label: "Canvas Code", tone: "from-amber-500/15 to-orange-500/5", rot: 9, y: 8 },
    { label: "Logic Symphony 0.1", tone: "from-rose-500/15 to-pink-500/5", rot: 18, y: 24 },
  ];

  return (
    <div
      onMouseMove={(e) => {
        if (reduce) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setTilt({
          x: ((e.clientX - rect.left) / rect.width - 0.5) * 14,
          y: ((e.clientY - rect.top) / rect.height - 0.5) * 10,
        });
      }}
      className="relative flex w-full max-w-4xl flex-col items-center px-4 text-center"
    >
      {/* Arched Semi-Circular Fan of Preview Cards */}
      <div className="mb-6 flex items-end justify-center gap-2 sm:gap-3.5">
        {cards.map((c, idx) => (
          <motion.div
            key={c.label}
            animate={
              reduce
                ? { rotate: c.rot * 0.45, y: c.y * 0.6 }
                : {
                    rotate: c.rot * 0.65 + tilt.x * 0.15,
                    y: c.y * 0.7 + tilt.y * 0.25,
                  }
            }
            transition={SPRING_GENTLE}
            className={`lit-liquid-surface flex h-24 w-20 flex-col justify-between rounded-2xl bg-gradient-to-br p-2.5 text-left sm:h-32 sm:w-32 sm:p-3 ${c.tone} ${
              idx === 0 || idx === 4 ? "hidden sm:flex" : "flex"
            }`}
          >
            <Cpu className="h-4 w-4 text-[#1565C0] dark:text-sky-400" />
            <p className="text-[11px] font-bold leading-tight text-[var(--lit-navy,#0B2545)] sm:text-xs">
              {c.label}
            </p>
          </motion.div>
        ))}
      </div>

      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#1565C0] dark:text-sky-400">
        Slide 3 · Specialized Reasoning
      </p>
      <h1 className="mt-2 font-poppins text-3xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)] sm:text-5xl">
        Three Models. One Seamless Arc.
      </h1>
      <div className="mt-6 grid w-full max-w-2xl grid-cols-3 gap-2.5 text-center">
        {[
          { k: "Tamil · English · Hindi", d: "Fluent native script & Tanglish clarity" },
          { k: "PDF & Exam OCR", d: "Structured table & diagram reading" },
          { k: "Real-Time Grounding", d: "Every technical claim citation-backed" },
        ].map((item) => (
          <div key={item.k} className="lit-liquid-inner rounded-2xl p-3">
            <p className="text-[11px] font-bold text-[var(--lit-navy,#0B2545)] sm:text-xs">{item.k}</p>
            <p className="mt-0.5 hidden text-[11px] text-[var(--lit-text-muted,#52677C)] sm:block">
              {item.d}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Slide 4 (IMG_7343): "Reimagining Human-AI Connection" — minimalist centered editorial copy
 * paired with soft iridescent ambient pill over the animated dot-matrix background.
 */
export function DotMatrixWaveStage() {
  return (
    <div className="relative flex w-full max-w-3xl flex-col items-center px-5 text-center">
      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#1565C0] dark:text-sky-400">
        Slide 4 · Human–AI Connection
      </p>
      <h1 className="mt-3 font-poppins text-3xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)] sm:text-5xl">
        Reimagining how you connect with intelligence.
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)]">
        Fast web, desktop, terminal, and mobile experiences united under zero-lag OAuth 2.1 security.
      </p>
      <div className="relative mt-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-2 rounded-full bg-gradient-to-r from-sky-400/40 via-purple-400/40 to-amber-400/40 blur-lg"
        />
        <span className="lit-specular-pill relative inline-flex items-center gap-2 rounded-full bg-[#121826] px-6 py-3 text-sm font-semibold text-white shadow-lg dark:bg-white dark:text-[#0B2545]">
          <Sparkles className="h-4 w-4" />
          Explore Connections
        </span>
      </div>
    </div>
  );
}

/**
 * Slide 5 (IMG_7344 & IMG_7339): "Built to Feel Effortless" — editorial copy + gently bouncing
 * pastel Liquid Glass capability pills stacked cleanly along the bottom.
 */
export function EffortlessPillsStage() {
  const reduce = useReducedMotion();
  const pills = [
    { label: "UNIVERSAL MCP", cls: "bg-lime-200/85 text-lime-950 -rotate-2" },
    { label: "LOGIC CLI", cls: "bg-orange-400/90 text-white rotate-3" },
    { label: "DEEP RESEARCH", cls: "bg-pink-200/90 text-pink-950 -rotate-1" },
    { label: "HYBRID RAG", cls: "bg-sky-200/90 text-sky-950 rotate-2" },
    { label: "TAMIL · ENGLISH", cls: "bg-emerald-300/90 text-emerald-950 -rotate-1" },
    { label: "LIQUID GLASS", cls: "bg-violet-200/90 text-violet-950 rotate-1" },
  ];

  return (
    <div className="relative flex w-full max-w-3xl flex-col items-center px-4 text-center">
      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#1565C0] dark:text-sky-400">
        Slide 5 · Crafted for Clarity
      </p>
      <h1 className="mt-3 font-lora text-3xl font-semibold tracking-tight text-[var(--lit-navy,#0B2545)] sm:text-5xl">
        Engineered to feel <span className="italic">simple</span>, even when the work isn&apos;t.
      </h1>
      <p className="mt-3 max-w-lg text-sm text-[var(--lit-text-muted,#52677C)]">
        Choose Light, Dark, or System appearance and sign in cleanly in one step.
      </p>

      <div className="mt-8 flex max-w-xl flex-wrap items-center justify-center gap-2.5">
        {pills.map((pill, i) => (
          <motion.span
            key={pill.label}
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_FLUID, delay: i * 0.05 }}
            className={`inline-flex items-center rounded-full px-4 py-2 text-xs font-bold tracking-wide shadow-sm ${pill.cls}`}
          >
            {pill.label}
          </motion.span>
        ))}
      </div>
    </div>
  );
}
