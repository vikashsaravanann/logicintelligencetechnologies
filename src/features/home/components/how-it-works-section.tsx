"use client";

import { motion } from "framer-motion";
import { Search, PenTool, Code, Rocket, CheckCircle2 } from "lucide-react";
import { oneLineText } from "@/lib/brand-name";

export default function HowItWorksSection() {
  const steps = [
    {
      id: "01",
      title: "Discovery & Blueprint",
      badge: "Days 1–2",
      desc: "We analyze your exact workflows, system architecture, and user journeys to establish a deterministic implementation plan.",
      deliverable: "Architecture Blueprint & Schema Map",
      icon: Search,
    },
    {
      id: "02",
      title: "Agreement & Advance Payment",
      badge: "Days 3–5",
      desc: "You sign the SHA-256 verified agreement and pay the advance online through Logic Intelligence Technologies. Your invoice and receipt arrive by email instantly.",
      deliverable: "Signed Agreement & Invoice",
      icon: PenTool,
    },
    {
      id: "03",
      title: "Full-Stack Engineering",
      badge: "Sprint Milestone",
      desc: "Engineered with Next.js App Router, TypeScript, and hardened AI APIs, enforcing strict schema validation and test coverage.",
      deliverable: "Production Codebase & Test Suites",
      icon: Code,
    },
    {
      id: "04",
      title: "Deployment & Handover",
      badge: "Final Delivery",
      desc: "Comprehensive automated test suites, link verification, and performance profiling before continuous delivery on enterprise cloud infrastructure.",
      deliverable: "Full IP Vesting & Cloud Deployment",
      icon: Rocket,
    },
  ];

  return (
    <section className="py-20 md:py-28 bg-white border-b border-[#DFE7EF] relative overflow-hidden">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            Deterministic Execution Pipeline
          </span>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-[#121826] tracking-tight leading-[1.08]">
            From Blueprint to Production.
          </h2>

          <p className="text-[#475569] text-sm sm:text-base leading-relaxed">
            A milestone-governed delivery process with complete transparency, daily progress visibility, and zero financial surprises.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-6 relative">
          {steps.map((step, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 1, y: 0 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: i * 0.08 }}
              className="group relative rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 sm:p-7 shadow-2xs transition-all duration-300 hover:bg-white hover:shadow-md hover:border-[#1565C0]/40 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#DFE7EF] flex items-center justify-center text-[#1565C0] transition-transform group-hover:scale-105">
                    <step.icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-[10px] font-mono font-bold text-[#1565C0] bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-1 rounded-full">
                    PHASE {step.id}
                  </span>
                </div>

                <h3 className="text-lg font-display font-bold text-[#121826] mb-1.5 group-hover:text-[#1565C0] transition-colors">
                  {oneLineText(step.title)}
                </h3>
                <span className="text-[11px] font-mono text-[#52677C] block mb-3 font-medium">
                  {step.badge}
                </span>

                <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed mb-6">
                  {oneLineText(step.desc)}
                </p>
              </div>

              <div className="pt-4 border-t border-[#DFE7EF]">
                <span className="text-[10px] font-mono text-[#1565C0] uppercase tracking-wider block mb-1 font-semibold">
                  Deliverable
                </span>
                <span className="text-xs font-semibold text-[#121826] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  {step.deliverable}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
