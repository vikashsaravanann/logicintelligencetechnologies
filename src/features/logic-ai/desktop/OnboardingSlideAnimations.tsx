"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  Code2,
  Cpu,
  FileText,
  Globe,
  Layers,
  MessageSquare,
  Mic,
  PlugZap,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";
import { SPRING_FLUID, SPRING_GENTLE } from "@/lib/sensory/motionTokens";

/**
 * Slide 1 (Redesigned): Dedicated non-overlapping top orbital canvas (Campus Drivers rhythm)
 * positioned cleanly above the centered editorial headline + 3 clarity cards.
 * Zero hidden badges behind columns across Mobile, Laptop, Desktop, and TV.
 */
export function ChaosArcsStage() {
  const reduce = useReducedMotion();
  const nodes = [
    { icon: Code2, label: "Editor" },
    { icon: Terminal, label: "CLI" },
    { icon: MessageSquare, label: "Chat" },
    { icon: Globe, label: "Research" },
    { icon: FileText, label: "PDFs" },
    { icon: BookOpen, label: "API" },
  ];

  return (
    <div className="relative flex w-full max-w-4xl flex-col items-center justify-center px-4 py-4 text-center">
      {/* Dedicated Top Orbital Stage — Strictly Separated Above Copy */}
      <div className="relative mb-6 flex w-full max-w-2xl flex-col items-center">
        <div className="relative grid w-full grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-3">
          {nodes.map((n, idx) => {
            const Icon = n.icon;
            return (
              <motion.div
                key={n.label}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={
                  reduce
                    ? { opacity: 1, y: 0 }
                    : { opacity: 1, y: idx % 2 === 0 ? [-3, 3, -3] : [3, -3, 3] }
                }
                transition={{ duration: 3.2 + idx * 0.25, repeat: Infinity, ease: "easeInOut" }}
                className="lit-liquid-surface flex flex-col items-center justify-center rounded-2xl px-2.5 py-3 shadow-xs ring-1 ring-[#7DD3FC]/25"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--lit-fade-sky,rgba(125,211,252,0.22))] text-[#0A0A0C] dark:text-white">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="mt-1.5 text-[11px] font-semibold text-[#0A0A0C] dark:text-white">
                  {n.label}
                </span>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Centered Editorial Copy (Claude / ChatGPT / Gemini Benchmark) */}
      <h1 className="font-poppins text-3xl font-bold tracking-tight text-[#0A0A0C] dark:text-white sm:text-5xl">
        One workspace for every kind of thinking.
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)] sm:text-base">
        Move seamlessly from quick answers to deep document analysis and production code — with your context intact across every screen.
      </p>

      <div className="mt-7 grid w-full max-w-3xl grid-cols-1 gap-3.5 text-left sm:grid-cols-3">
        {[
          { k: "Continuous context", d: "Keep files, project memory, and follow-up threads coherent from mobile to desktop." },
          { k: "Source-grounded clarity", d: "Verified citations across live web research, PDFs, spreadsheets, and technical specs." },
          { k: "Instant sync everywhere", d: "Pick up any conversation seamlessly across iOS, Android, macOS, Windows, and CLI." },
        ].map((col) => (
          <div key={col.k} className="lit-liquid-inner rounded-2xl p-4 ring-1 ring-[#7DD3FC]/20">
            <p className="text-xs font-bold text-[#0A0A0C] dark:text-white">{col.k}</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">{col.d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Slide 2 (Preserved & Enriched): "Your Tools. One Intelligence." — 5 frosted Liquid Glass tool nodes
 * pouring luminous gradient streams into LogicOrbLogo over animated background.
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
              className="lit-liquid-surface flex flex-col items-center rounded-2xl px-2 py-3 ring-1 ring-[#7DD3FC]/25 sm:py-4"
            >
              <Icon className="h-5 w-5 text-[#0A0A0C] dark:text-sky-300" />
              <span className="mt-1.5 text-[11px] font-semibold text-[#0A0A0C] dark:text-white">
                {n.label}
              </span>
            </motion.div>
          );
        })}
      </div>

      <svg aria-hidden="true" viewBox="0 0 600 120" className="my-1 h-16 w-full max-w-xl sm:h-24">
        <defs>
          <linearGradient id="litBeamGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0A0A0C" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#F472B6" stopOpacity="0.9" />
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

      <h1 className="mt-2 font-poppins text-3xl font-bold tracking-tight text-[#0A0A0C] dark:text-white sm:text-5xl">
        Your Tools. One Intelligence.
      </h1>
      <p className="mt-2.5 max-w-xl text-sm text-[var(--lit-text-muted,#52677C)] sm:text-base">
        Logic Super Intelligence unites Voice, CLI, MCP, and APIs cleanly inside your own workflow.
      </p>

      <motion.div
        animate={reduce ? undefined : { scale: [1, 1.06, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="lit-liquid-surface mt-5 flex items-center justify-center rounded-3xl p-3.5 shadow-[0_14px_40px_rgba(125,211,252,0.28)]"
      >
        <LogicOrbLogo size={54} />
      </motion.div>
    </div>
  );
}

/**
 * Slide 3 (Complete Scratch Redesign): Liquid Glass 3-Model Showcase spotlighting
 * Logic Opus 0.1, Logic Cadence 0.1, and Logic Symphony 0.1.
 */
export function ModelFanArcStage() {
  const reduce = useReducedMotion();
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const models = [
    {
      name: "Logic Opus 0.1",
      role: "Instant Speed & Clarity",
      desc: "Rapid everyday answers, crisp summaries, and snappy real-time conversation.",
      icon: Zap,
      featured: false,
    },
    {
      name: "Logic Cadence 0.1",
      role: "Structured Reasoning & Analysis",
      desc: "Balanced precision for planning, documents, research synthesis, and clean writing.",
      icon: Layers,
      featured: true,
    },
    {
      name: "Logic Symphony 0.1",
      role: "Flagship Deep Intelligence",
      desc: "Complex software architecture, multi-step logic, and exhaustive deep research.",
      icon: Cpu,
      featured: false,
    },
  ];

  return (
    <div
      onMouseMove={(e) => {
        if (reduce) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setTilt({
          x: ((e.clientX - rect.left) / rect.width - 0.5) * 10,
          y: ((e.clientY - rect.top) / rect.height - 0.5) * 8,
        });
      }}
      className="relative flex w-full max-w-4xl flex-col items-center px-4 text-center"
    >
      {/* Kinetic Arched Model Stage */}
      <div className="mb-7 grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {models.map((m, idx) => {
          const Icon = m.icon;
          return (
            <motion.div
              key={m.name}
              initial={reduce ? false : { opacity: 0, y: 18 }}
              animate={
                reduce
                  ? { opacity: 1, y: 0 }
                  : {
                      opacity: 1,
                      y: m.featured ? -6 + tilt.y * 0.25 : 4 + tilt.y * 0.15,
                      rotateY: tilt.x * (idx - 1) * 0.15,
                    }
              }
              transition={{ ...SPRING_GENTLE, delay: idx * 0.06 }}
              className={`lit-liquid-surface flex flex-col justify-between rounded-3xl p-5 text-left transition-shadow ${
                m.featured
                  ? "ring-2 ring-[#0A0A0C]/80 dark:ring-[#7DD3FC]/70 shadow-[0_20px_48px_-16px_rgba(125,211,252,0.45)]"
                  : "ring-1 ring-[#7DD3FC]/25"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-2xl bg-[#0A0A0C] text-white dark:bg-white dark:text-[#0A0A0C]">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="rounded-full bg-[var(--lit-fade-sky,rgba(125,211,252,0.22))] px-2.5 py-0.5 text-[10px] font-semibold text-[#0A0A0C] dark:text-sky-200">
                  {m.featured ? "Most balanced" : idx === 0 ? "Fastest" : "Flagship"}
                </span>
              </div>
              <div className="mt-4">
                <p className="text-sm font-bold text-[#0A0A0C] dark:text-white">{m.name}</p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#0284C7] dark:text-sky-300">
                  {m.role}
                </p>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">
                  {m.desc}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>

      <h1 className="font-poppins text-3xl font-bold tracking-tight text-[#0A0A0C] dark:text-white sm:text-5xl">
        Right intelligence for every task.
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)] sm:text-base">
        Switch effortlessly between instant replies, balanced analysis, and full deep architecture — without leaving your thread.
      </p>
    </div>
  );
}

/**
 * Slide 4 (Preserved Acclaimed Dot-Matrix Background): "Reimagining how you connect."
 */
export function DotMatrixWaveStage() {
  return (
    <div className="relative flex w-full max-w-3xl flex-col items-center px-5 text-center">
      <h1 className="font-poppins text-3xl font-bold tracking-tight text-[#0A0A0C] dark:text-white sm:text-5xl">
        Reimagining how you connect with intelligence.
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)] sm:text-base">
        Connect Universal MCP editors, Logic CLI terminals, and native mobile/desktop workspaces under OAuth 2.1 security.
      </p>
      <div className="relative mt-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-2.5 rounded-full bg-gradient-to-r from-[#7DD3FC]/45 via-[#BAE6FD]/35 to-[#F9A8D4]/30 blur-lg"
        />
        <span className="lit-specular-pill relative inline-flex items-center gap-2 rounded-full bg-[#0A0A0C] px-6 py-3 text-sm font-semibold text-white shadow-lg dark:bg-white dark:text-[#0A0A0C]">
          <Sparkles className="h-4 w-4" />
          Explore Connections
        </span>
      </div>
    </div>
  );
}

/**
 * Slide 5 (Complete Scratch Redesign): Executive Ready Core Emblem with expanding
 * soft Light-Blue & subtle Light-Pink Pond Ripple rings over clean typography.
 */
export function EffortlessPillsStage() {
  const reduce = useReducedMotion();

  return (
    <div className="relative flex w-full max-w-3xl flex-col items-center px-4 text-center">
      <div className="relative mb-7 flex h-36 w-36 items-center justify-center sm:h-40 sm:w-40">
        {!reduce &&
          [0, 1, 2].map((ring) => (
            <motion.span
              key={ring}
              aria-hidden="true"
              initial={{ scale: 0.72, opacity: 0.65 }}
              animate={{ scale: [0.75, 1.55], opacity: [0.55, 0] }}
              transition={{
                duration: 2.8,
                delay: ring * 0.85,
                repeat: Infinity,
                ease: "easeOut",
              }}
              className="pointer-events-none absolute inset-4 rounded-full border border-[#7DD3FC]/60 dark:border-sky-300/40"
            />
          ))}

        <motion.div
          animate={reduce ? undefined : { scale: [0.96, 1.04, 0.96] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
          className="lit-liquid-surface relative grid h-24 w-24 place-items-center rounded-full shadow-[0_18px_46px_rgba(125,211,252,0.36)] ring-1 ring-[#0A0A0C]/10 dark:ring-white/20"
        >
          <LogicOrbLogo size={64} />
        </motion.div>
      </div>

      <h1 className="font-lora text-3xl font-semibold tracking-tight text-[#0A0A0C] dark:text-white sm:text-5xl">
        Ready when <span className="italic">you</span> are.
      </h1>
      <p className="mt-3 max-w-lg text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)] sm:text-base">
        Private by default, tuned to your pace, and synchronized across every device you own.
      </p>
    </div>
  );
}
