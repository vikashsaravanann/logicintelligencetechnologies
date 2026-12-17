"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, FileText, Globe, Mic, ShieldCheck, Sparkles } from "lucide-react";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";
import { NotificationEnableButton } from "./NotificationEnableButton";
import { SPRING_FLUID } from "@/lib/sensory/motionTokens";
import type { LogicModelId } from "@/config/logic-models";

type ModelInfo = { id: LogicModelId; label: string; description: string; minPlan: string };
type PlanInfo = { id: string; name: string; priceLabel: string; period: string; usageLine: string; features: string[]; highlight?: boolean | string };

/**
 * Super-animated /logic Hero, 3-Model Orbital Showcase & Capabilities Grid.
 * Features rotating LogicOrbLogo emblems, equal-height Liquid Glass CTAs
 * (Launch Workspace, Explore Plans & Token Limits -> /logic/plans, Enable Notifications),
 * and refined "Built for Real-World Study, Research & Engineering" cards.
 */
export function LogicPublicMotion({
  models,
  plans,
}: {
  models: ReadonlyArray<ModelInfo>;
  plans: ReadonlyArray<PlanInfo>;
}) {
  const reduce = useReducedMotion();

  return (
    <>
      {/* Animated Flagship Hero */}
      <section className="relative overflow-hidden border-b border-[#DFE7EF] bg-gradient-to-b from-[#F4F9FF] via-white to-white px-5 pb-16 pt-14 sm:px-8 sm:pt-20">
        {/* Soft Kinetic Sky & Blush Halos */}
        <motion.div
          aria-hidden
          animate={reduce ? undefined : { scale: [1, 1.08, 1], opacity: [0.45, 0.72, 0.45] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute left-1/2 top-0 -z-0 h-[360px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(125,211,252,0.34),rgba(244,114,182,0.10),transparent_70%)] blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          {/* Spinning Orbital Logo Core */}
          <div className="mx-auto mb-6 flex w-fit items-center justify-center">
            <div className="relative grid h-20 w-20 place-items-center">
              <motion.div
                aria-hidden
                animate={reduce ? undefined : { rotate: 360 }}
                transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 rounded-full border border-dashed border-[#0EA5E9]/45"
              />
              <motion.div
                aria-hidden
                animate={reduce ? undefined : { rotate: -360 }}
                transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
                className="absolute -inset-2.5 rounded-full border border-[#0A0A0C]/10"
              />
              <motion.div
                animate={reduce ? undefined : { scale: [0.96, 1.05, 0.96] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                className="grid h-16 w-16 place-items-center rounded-full bg-white shadow-[0_14px_34px_-12px_rgba(14,165,233,0.45)] ring-1 ring-black/5"
              >
                <LogicOrbLogo size={48} />
              </motion.div>
            </div>
          </div>

          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#BFDBFE] bg-[#E7F3FF]/90 px-4 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
            <Sparkles className="h-3.5 w-3.5" />
            Logic Intelligence Technologies · Multimodal Super Intelligence
          </div>

          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_FLUID}
            className="text-3xl font-extrabold tracking-tight text-[#0A0A0C] sm:text-5xl sm:leading-[1.08]"
          >
            Logic Super Intelligence
          </motion.h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#475569] sm:text-base">
            One unified AI workspace uniting{" "}
            <strong className="font-semibold text-[#0A0A0C]">Logic Opus 0.1</strong>,{" "}
            <strong className="font-semibold text-[#0A0A0C]">Logic Cadence 0.1</strong>, and{" "}
            <strong className="font-semibold text-[#0A0A0C]">Logic Symphony 0.1</strong> — featuring scanned exam &amp; document OCR, natural Tamil, Tanglish &amp; English voice interaction, verified live web synthesis, and production software engineering.
          </p>

          {/* Primary Action Bar — Identical Scale, Center-Aligned Liquid Glass Pills */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <motion.div
              whileHover={reduce ? undefined : { y: -1.5, scale: 1.01 }}
              whileTap={reduce ? undefined : { scale: 0.97 }}
              transition={SPRING_FLUID}
            >
              <Link
                href="/logic/new"
                className="group relative inline-flex min-h-[48px] items-center justify-center gap-2.5 overflow-hidden rounded-full bg-[#0A0A0C] px-7 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(10,10,12,0.45)] transition hover:bg-[#1E293B]"
              >
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-sky-400/20 via-transparent to-pink-400/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <span className="relative z-10">Launch Workspace</span>
                <ArrowRight className="relative z-10 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </motion.div>

            <motion.div
              whileHover={reduce ? undefined : { y: -1.5, scale: 1.01 }}
              whileTap={reduce ? undefined : { scale: 0.97 }}
              transition={SPRING_FLUID}
            >
              <Link
                href="/logic/plans"
                className="lit-liquid-surface inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-7 py-3 text-sm font-semibold text-[#0B2545] transition hover:border-[#0EA5E9]/50"
              >
                <span>Explore Plans &amp; Token Limits</span>
              </Link>
            </motion.div>

            <NotificationEnableButton size="hero" />
          </div>
        </div>
      </section>

      {/* Animated 3-Model Family */}
      <section className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0284C7]">Three-Tier Intelligence</p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-[#0A0A0C] sm:text-2xl">
              Specialized Models Routed Automatically
            </h2>
          </div>
          <Link href="/logic/plans" className="text-xs font-semibold text-[#1565C0] hover:underline">
            Compare model entitlements →
          </Link>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          {models.map((m, idx) => (
            <motion.div
              key={m.id}
              initial={reduce ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ ...SPRING_FLUID, delay: idx * 0.06 }}
              whileHover={reduce ? undefined : { y: -3 }}
              className="lit-liquid-surface group rounded-3xl border border-[#DFE7EF] bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-base font-bold text-[#0A0A0C]">{m.label}</span>
                <motion.div
                  animate={reduce ? undefined : { rotate: 360 }}
                  transition={{ duration: 14 + idx * 4, repeat: Infinity, ease: "linear" }}
                  className="shrink-0"
                >
                  <LogicOrbLogo size={26} />
                </motion.div>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">{m.description}</p>
              <p className="mt-4 inline-flex items-center rounded-full bg-[var(--lit-fade-sky,rgba(125,211,252,0.22))] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#0369A1]">
                {m.minPlan === "included" ? "Included Free Tier" : m.minPlan === "plus" ? "Plus & Above" : "Pro & Max Flagship"}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Capabilities Built for Real-World Study, Research & Engineering */}
      <section className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0284C7]">Architecture &amp; Multimodal Depth</p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-[#0A0A0C] sm:text-2xl">
            Built for Real-World Study, Research &amp; Engineering
          </h2>
          <p className="mt-1.5 text-sm text-[#475569]">
            Designed from Coimbatore for students solving multi-page question papers, analysts synthesizing live market intelligence, and engineers shipping full-stack software.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: FileText,
              title: "Exam, PDF & Scanned OCR",
              body: "Parses dense structured tables from PDFs and reads scanned mathematics, diagrams, and handwritten question papers cleanly.",
            },
            {
              icon: Mic,
              title: "Multilingual Neural Voice",
              body: "Natural spoken input across English, Tamil, and Tanglish paired with expressive low-latency read-aloud synthesis.",
            },
            {
              icon: Globe,
              title: "Verified Live Web Synthesis",
              body: "Cross-references your attached files with live news, technical documentation, benchmarks, and verifiable citations.",
            },
            {
              icon: ShieldCheck,
              title: "Grounded & DPDP Compliant",
              body: "Explicit approval checkpoints, encrypted credential vaults, and strict personal data controls tailored for enterprise trust.",
            },
          ].map((item, idx) => (
            <motion.div
              key={item.title}
              initial={reduce ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ ...SPRING_FLUID, delay: idx * 0.05 }}
              whileHover={reduce ? undefined : { y: -2 }}
              className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-5 transition hover:border-[#7DD3FC]"
            >
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-white shadow-2xs ring-1 ring-black/5">
                <item.icon className="h-5 w-5 text-[#0284C7]" />
              </div>
              <h3 className="mt-3.5 text-sm font-bold text-[#0A0A0C]">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">{item.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Token-Based Plans (Direct to /logic/plans) */}
      <section className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0284C7]">Transparent Quotas</p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-[#0A0A0C] sm:text-2xl">
              Plans &amp; Token Allowances (INR)
            </h2>
          </div>
          <Link
            href="/logic/plans"
            className="inline-flex items-center gap-1 rounded-full bg-[#0A0A0C] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
          >
            <span>Open Full Plans &amp; Upgrade</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`flex flex-col justify-between rounded-3xl border p-5 transition hover:-translate-y-0.5 ${
                plan.highlight
                  ? "border-[#0A0A0C] bg-[#F8FBFF] shadow-md"
                  : "border-[#DFE7EF] bg-white shadow-2xs"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#0A0A0C]">{plan.name}</p>
                  {plan.highlight ? (
                    <span className="rounded-full bg-[#0A0A0C] px-2 py-0.5 text-[10px] font-bold text-white">
                      {typeof plan.highlight === "string" ? plan.highlight : "Popular"}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1.5 text-2xl font-extrabold text-[#0A0A0C]">{plan.priceLabel}</p>
                <p className="text-xs text-[#64748B]">{plan.period}</p>
                <p className="mt-2 text-[11.5px] font-semibold text-[#0284C7]">{plan.usageLine}</p>
                <ul className="mt-3 space-y-1.5 text-xs text-[#475569]">
                  {plan.features.slice(0, 3).map((f) => (
                    <li key={f} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0EA5E9]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/logic/plans"
                className="mt-5 inline-flex min-h-[40px] w-full items-center justify-center rounded-full border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0A0A0C] transition hover:bg-[#0A0A0C] hover:text-white"
              >
                {plan.id === "included" ? "Start Free" : `Choose ${plan.name}`}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
