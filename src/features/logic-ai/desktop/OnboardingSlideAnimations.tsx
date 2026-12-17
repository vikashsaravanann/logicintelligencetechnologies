"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Code2, Cpu, FileText, Globe, Laptop, PlugZap, Sparkles, Terminal } from "lucide-react";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";

/**
 * Slide 1 Top Stage: Luminous Logic Orb surrounded by floating model cards
 * (Logic Opus 0.1, Logic Cadence 0.1, Logic Symphony 0.1) — GPU-only transforms.
 */
export function ModelsOrbitStage() {
  const reduce = useReducedMotion();

  const models = [
    { name: "Logic Opus 0.1", role: "Instant clarity & speed", pos: "left-4 top-6 sm:left-10 sm:top-7", delay: 0 },
    { name: "Logic Cadence 0.1", role: "Structured reasoning & Tamil/Tanglish", pos: "right-4 top-8 sm:right-10 sm:top-8", delay: 0.45 },
    { name: "Logic Symphony 0.1", role: "Deep architecture & coding", pos: "bottom-5 left-1/2 -translate-x-1/2", delay: 0.9 },
  ];

  return (
    <div className="relative flex h-[250px] w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#EFF6FF] via-[#F8FAFC] to-[#E0F2FE] sm:h-[290px] dark:from-[#0F172A] dark:via-[#111827] dark:to-[#0B1324]">
      {/* Soft radial oval glow reminiscent of Campus Drivers' hero stage */}
      <div className="pointer-events-none absolute h-56 w-80 rounded-full bg-sky-400/20 blur-3xl sm:h-64 sm:w-[420px]" />

      {/* Concentric gentle rings */}
      <motion.div
        animate={reduce ? undefined : { scale: [1, 1.07, 1], opacity: [0.45, 0.7, 0.45] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute h-44 w-44 rounded-full border border-sky-400/35 sm:h-52 sm:w-52"
      />
      <motion.div
        animate={reduce ? undefined : { scale: [1.04, 0.97, 1.04], opacity: [0.25, 0.5, 0.25] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute h-64 w-64 rounded-full border border-indigo-400/25 sm:h-72 sm:w-72"
      />

      {/* Center Logic Orb */}
      <motion.div
        animate={reduce ? undefined : { y: [-3, 3, -3] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
        className="relative z-10 flex items-center justify-center rounded-full p-2"
      >
        <LogicOrbLogo size={84} />
      </motion.div>

      {/* Orbiting Model Pills */}
      {models.map((m) => (
        <motion.div
          key={m.name}
          animate={reduce ? undefined : { y: [-4, 4, -4] }}
          transition={{ duration: 3.2, delay: m.delay, repeat: Infinity, ease: "easeInOut" }}
          className={`lit-desktop-glass-tile absolute z-20 flex items-center gap-2 rounded-2xl px-3.5 py-2 shadow-md ${m.pos}`}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1565C0]/12 text-[#1565C0] dark:text-sky-400">
            <Cpu className="h-4 w-4" />
          </span>
          <div className="text-left">
            <p className="text-[11.5px] font-bold text-[var(--lit-navy,#0B2545)]">{m.name}</p>
            <p className="hidden text-[10px] text-[var(--lit-text-muted,#52677C)] sm:block">{m.role}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/**
 * Slide 2 Top Stage: Floating Liquid Glass panels showing live cited search,
 * PDF document extraction, and assembling production TypeScript/Python blocks.
 */
export function ResearchCodeStage() {
  const reduce = useReducedMotion();

  return (
    <div className="relative flex h-[250px] w-full items-center justify-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-br from-[#FFFBEB] via-[#FFFFFF] to-[#EFF6FF] px-5 sm:h-[290px] sm:px-8 dark:from-[#16130F] dark:via-[#11131C] dark:to-[#0C1424]">
      <div className="pointer-events-none absolute h-56 w-96 rounded-full bg-amber-300/20 blur-3xl" />

      {/* Left card: Grounded Docs & Live Search */}
      <motion.div
        animate={reduce ? undefined : { y: [-5, 4, -5] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
        className="lit-desktop-glass-tile relative z-10 w-full max-w-[260px] rounded-2xl p-4 text-left shadow-lg"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-800 dark:text-amber-300">
            <Globe className="h-3 w-3" /> Verified Research
          </span>
          <span className="font-mono text-[10px] text-[var(--lit-text-muted,#52677C)]">3 sources</span>
        </div>
        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-2 rounded-xl bg-black/[0.03] px-2.5 py-2 dark:bg-white/[0.05]">
            <FileText className="h-4 w-4 shrink-0 text-[#1565C0] dark:text-sky-400" />
            <div className="min-w-0 flex-1">
              <div className="h-2 w-28 rounded-full bg-[#0B2545]/75 dark:bg-white/75" />
              <div className="mt-1.5 h-1.5 w-20 rounded-full bg-slate-400/55" />
            </div>
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
          </div>
          <div className="flex gap-1.5 pt-0.5">
            {["Citation [1]", "OCR Table", "PDF Export"].map((tag) => (
              <span key={tag} className="rounded-lg border border-[var(--lit-lg-ring)] bg-white/80 px-2 py-0.5 text-[9.5px] font-semibold text-[var(--lit-navy,#0B2545)] dark:bg-white/10">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Right card: Production Code Canvas */}
      <motion.div
        animate={reduce ? undefined : { y: [5, -5, 5] }}
        transition={{ duration: 4.0, repeat: Infinity, ease: "easeInOut" }}
        className="relative z-10 hidden w-full max-w-[270px] rounded-2xl border border-slate-800/40 bg-[#0F172A] p-4 text-left text-white shadow-xl sm:block"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-sky-300">
            <Code2 className="h-3.5 w-3.5" /> route.ts
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
            <Sparkles className="h-3 w-3" /> Verified
          </span>
        </div>
        <div className="mt-3 space-y-1.5 font-mono text-[10.5px] leading-relaxed text-slate-300">
          <p><span className="text-sky-400">export async function</span> POST() &#123;</p>
          <p className="pl-3"><span className="text-violet-300">const</span> stream = logic.opus();</p>
          <p className="pl-3"><span className="text-emerald-300">return</span> NextResponse.json(stream);</p>
          <p>&#125;</p>
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Slide 3 Top Stage: Animated constellation linking Logic SI Desktop cleanly to
 * Universal MCP (/api/mcp), Logic CLI, and native OS hotkeys & alerts.
 */
export function EcosystemHubStage() {
  const reduce = useReducedMotion();

  const nodes = [
    { icon: PlugZap, label: "Universal MCP", sub: "/api/mcp · OAuth 2.1", x: "left-4 top-6 sm:left-10", delay: 0 },
    { icon: Terminal, label: "Logic CLI", sub: "logic mcp serve", x: "right-4 top-6 sm:right-10", delay: 0.35 },
    { icon: Laptop, label: "Desktop Shell", sub: "Cmd/Ctrl + Shift + L", x: "bottom-5 left-1/2 -translate-x-1/2", delay: 0.7 },
  ];

  return (
    <div className="relative flex h-[250px] w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#F5F3FF] via-[#FFFFFF] to-[#ECFDF5] sm:h-[290px] dark:from-[#161224] dark:via-[#111520] dark:to-[#0D1E1B]">
      <div className="pointer-events-none absolute h-56 w-80 rounded-full bg-indigo-400/20 blur-3xl sm:w-[420px]" />

      {/* Center pulsing hub emblem */}
      <motion.div
        animate={reduce ? undefined : { scale: [1, 1.06, 1] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        className="lit-desktop-glass-tile relative z-10 flex h-20 w-20 items-center justify-center rounded-2xl shadow-lg"
      >
        <LogicOrbLogo size={54} />
      </motion.div>

      {/* Connected Ecosystem Nodes */}
      {nodes.map((node) => {
        const Icon = node.icon;
        return (
          <motion.div
            key={node.label}
            animate={reduce ? undefined : { y: [-3, 4, -3] }}
            transition={{ duration: 3.1, delay: node.delay, repeat: Infinity, ease: "easeInOut" }}
            className={`lit-desktop-glass-tile absolute z-20 flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 shadow-md ${node.x}`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
              <Icon className="h-4 w-4" />
            </span>
            <div className="text-left">
              <p className="text-[11.5px] font-bold text-[var(--lit-navy,#0B2545)]">{node.label}</p>
              <p className="font-mono text-[9.5px] text-[var(--lit-text-muted,#52677C)]">{node.sub}</p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
