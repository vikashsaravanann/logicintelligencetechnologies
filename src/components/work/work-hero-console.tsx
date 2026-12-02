"use client";

import React, { useState, useEffect } from "react";
import { Terminal, ShieldCheck, Activity, Cpu, CheckCircle2, Layers } from "lucide-react";

interface WorkHeroConsoleProps {
  slug: string;
  title: string;
  category: string;
  tags: string[];
  metrics?: { label: string; value: string }[];
}

export default function WorkHeroConsole({
  slug,
  title,
  category,
  tags,
  metrics = [],
}: WorkHeroConsoleProps) {
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    {
      name: "Architecture Discovery",
      desc: "Mapped domain state machines & multi-role boundaries",
      status: "VERIFIED",
    },
    {
      name: "Deterministic Execution",
      desc: "Typed API contracts with zero-downtime edge routing",
      status: "ACTIVE",
    },
    {
      name: "Security & Guardrails",
      desc: "Strict RBAC isolation & encrypted webhook pipelines",
      status: "ENFORCED",
    },
    {
      name: "Production Telemetry",
      desc: "Real-time latency alerts & automated failover",
      status: "LIVE",
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % steps.length);
    }, 2600);
    return () => clearInterval(timer);
  }, [steps.length]);

  return (
    <div className="w-full rounded-2xl sm:rounded-3xl border border-[#DFE7EF] bg-white p-5 sm:p-7 shadow-[0_20px_50px_rgba(15,23,42,0.06)] ring-1 ring-slate-100 text-left mb-12">
      {/* Top Window Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#DFE7EF] mb-5">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <span className="text-[11px] font-mono text-[#52677C] ml-2 flex items-center gap-1.5 font-medium">
            <Terminal className="w-3.5 h-3.5 text-[#1565C0]" />
            lit-case-study://{slug}.spec
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>{category} · Production Blueprint</span>
        </div>
      </div>

      {/* Animated Pipeline Stepper */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {steps.map((stg, idx) => {
          const active = idx === activeStep;
          return (
            <div
              key={stg.name}
              className={`p-3.5 rounded-xl border transition-all duration-300 ${
                active
                  ? "border-[#1FA9A2] bg-[#F0FDF4] shadow-xs"
                  : "border-[#E2E8F0] bg-[#F8FAFC]"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-mono font-bold uppercase text-[#0B2545]">
                  0{idx + 1}. Stage
                </span>
                <span
                  className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                    active ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {stg.status}
                </span>
              </div>
              <p className="text-xs font-bold text-[#121826] mb-1 leading-snug">{stg.name}</p>
              <p className="text-[11px] font-mono text-[#52677C] line-clamp-2">{stg.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Dark Telemetry Console */}
      <div className="p-4 sm:p-5 rounded-xl bg-[#0B1528] text-slate-200 border border-slate-800 space-y-3 font-mono text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 border-b border-slate-800 pb-2.5">
          <span className="flex items-center gap-1.5 text-slate-200 font-semibold">
            <Cpu className="w-3.5 h-3.5 text-sky-400" />
            {title}
          </span>
          <span className="text-emerald-400 flex items-center gap-1">
            <Activity className="w-3 h-3 animate-pulse" />
            System Telemetry Healthy
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          {metrics.slice(0, 3).map((m) => (
            <div
              key={m.label}
              className="rounded-lg bg-slate-900/90 border border-slate-800 px-3 py-2.5"
            >
              <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-0.5">
                {m.label}
              </div>
              <div className="text-xs font-bold text-[#45D9D2]">{m.value}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[10px] text-slate-400">
          <span className="flex items-center gap-1.5 text-slate-300">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Stack: {tags.join(" · ")}
          </span>
          <span className="flex items-center gap-1 text-sky-400">
            <CheckCircle2 className="w-3 h-3" />
            Zero Static Placeholders
          </span>
        </div>
      </div>
    </div>
  );
}
