"use client";

import { motion } from "framer-motion";
import {
  CheckCircle2,
  ShieldCheck,
  Zap,
  Terminal,
  Code2,
} from "lucide-react";

export default function WhyUsSection() {
  const points = [
    {
      title: "Direct Engineering Access",
      desc: "Direct communication with AI & systems engineers who write production code, bypassing non-technical sales intermediaries.",
      icon: Code2,
    },
    {
      title: "Deterministic AI Pipelines",
      desc: "Constrained retrieval architectures, strict schema validation, and gated model execution that eliminate hallucinations.",
      icon: CheckCircle2,
    },
    {
      title: "Sub-Second Response Latency",
      desc: "Micro-bundle optimization, edge caching, and streaming WebRTC channels delivering instantaneous user interactions.",
      icon: Zap,
    },
    {
      title: "Zero-Trust Data Protection",
      desc: "Row-level database security, end-to-end secret sanitization, and DPDP-compliant data handling on every commit.",
      icon: ShieldCheck,
    },
  ];

  return (
    <section className="py-20 md:py-28 bg-[#F8FAFC] relative overflow-hidden border-b border-[#DFE7EF]">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Text & Value Props */}
          <motion.div
            initial={{ opacity: 1, x: 0 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="space-y-3">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
                <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
                Engineering Differentiation
              </span>

              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-[#121826] leading-[1.08] tracking-tight">
                Why Technology Leaders Build With LIT.
              </h2>

              <p className="text-[#475569] text-base sm:text-lg leading-relaxed max-w-2xl">
                We eliminate opaque agency markups, outsourced subcontractors, and fragile prompt scripts. Every system begins with workflow analysis, followed by rigorous architecture that ships on schedule and remains maintainable for years.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              {points.map((point, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3.5 p-5 rounded-2xl bg-white border border-[#DFE7EF] hover:border-[#CBD5E1] transition-all duration-300 shadow-2xs"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center shrink-0 text-[#1565C0]">
                    <point.icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-[#121826] font-display font-bold text-sm mb-1">{point.title}</h3>
                    <p className="text-[#475569] text-xs leading-relaxed">{point.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right Live Telemetry Screen */}
          <motion.div
            initial={{ opacity: 1, y: 0 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            className="lg:col-span-5 relative rounded-3xl border border-[#DFE7EF] bg-white p-6 lg:p-7 shadow-sm"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#DFE7EF] mb-6">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
                <span className="text-xs font-mono text-[#52677C] ml-2 flex items-center gap-1.5 font-medium">
                  <Terminal className="w-3.5 h-3.5 text-[#1565C0]" /> lit-core:infrastructure
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" /> Verified Active
              </span>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[10px] font-mono text-[#52677C] uppercase tracking-wider font-semibold">Edge TTFB</p>
                  <p className="text-xl font-display font-bold text-[#121826] mt-1">38ms</p>
                  <p className="text-[10px] font-mono text-emerald-700 font-semibold mt-0.5">Global Anycast</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[10px] font-mono text-[#52677C] uppercase tracking-wider font-semibold">Database RLS</p>
                  <p className="text-xl font-display font-bold text-[#1565C0] mt-1">100%</p>
                  <p className="text-[10px] font-mono text-[#52677C] mt-0.5">Zero Unauthenticated</p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[#52677C] font-mono">Build Verification</span>
                  <span className="font-mono text-emerald-700 font-bold">194/194 Routes Verified</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div className="bg-[#1565C0] h-full w-full" />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#121826] border border-slate-800 font-mono text-[11px] text-slate-300 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-white pb-1.5 border-b border-slate-800">
                  <span className="text-[#60A5FA]">{`> SYSTEM PROTOCOLS`}</span>
                  <span className="text-slate-400">production</span>
                </div>
                <p className="text-emerald-400">{`[OK] Strict TypeScript: 0 Errors`}</p>
                <p className="text-emerald-400">{`[OK] Unit, Integration & Security Suites Passing`}</p>
                <p className="text-emerald-400">{`[OK] DPDP Act 2023 & RLS Isolation Active`}</p>
                <p className="text-[#60A5FA]">{`[OK] Signed Agreement + Advance Paid: READY`}</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
