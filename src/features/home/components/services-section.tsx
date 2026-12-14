"use client";

import { motion } from "framer-motion";
import {
  ExternalLink,
  ShieldCheck,
  Mic,
  ArrowRight,
  Activity,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";

const PRODUCTS = [
  {
    id: "healthcare",
    name: "Health Care",
    badge: "Hospital Operating System",
    href: "/healthcare",
    liveHref: "/book-consultation?topic=Health%20Care",
    isExternal: false,
    cta: "Architecture Specs",
    liveCta: "Book Consultation — ₹49",
    icon: Activity,
    tagline: "Clinical Operations & Multi-Facility Workflow Infrastructure",
    description:
      "Enterprise hospital management platform engineered to unify clinical workflows, in-patient triage, facility management, and diagnostic records into a secure, deterministic operating system.",
    capabilities: [
      "Multi-organization and multi-facility hospital hierarchy",
      "Role-partitioned doctor, nurse, and admin workspaces",
      "Integrated patient EHR with automated clinical telemetry",
      "Zero-data-leakage architecture aligned with healthcare standards",
    ],
    technicalHighlights: "Next.js 16 · PostgreSQL RLS · Role-based access · Audit logs",
  },
  {
    id: "logic-voice",
    name: "Logic Voice",
    badge: "Voice Intelligence Engine",
    href: "/products/logic-voice",
    liveHref: "/book-consultation?topic=Logic%20Voice",
    isExternal: false,
    cta: "Voice Engine Specs",
    liveCta: "Book Consultation — ₹49",
    icon: Mic,
    tagline: "Natural Speech Reasoning & Sub-90ms Autonomous Execution",
    description:
      "Voice-first personal and enterprise AI assistant engineered for high-concurrency natural speech understanding, contextual reasoning, and gated tool execution with strict authorization.",
    capabilities: [
      "WebRTC 48kHz audio streaming with sub-90ms round-trip latency",
      "Deterministic tool routing (calendars, CRM sync, enterprise databases)",
      "Strict authorization checkpoints on all sensitive execution workflows",
      "Speech-to-intent pipeline eliminating LLM hallucination risk",
    ],
    technicalHighlights: "WebRTC Audio · Streaming STT/TTS · Omnichannel AI Agents",
  },
  {
    id: "voice-shield",
    name: "VoiceShield",
    badge: "AI Deepfake Defense",
    href: "/products/logic-voice#voice-shield",
    liveHref: "/book-consultation?topic=VoiceShield",
    isExternal: false,
    cta: "Architecture Specs",
    liveCta: "Book Consultation — ₹49",
    icon: ShieldCheck,
    tagline: "Real-Time Voice Deepfake Defence for Calls",
    description:
      "Enterprise audio security firewall engineered to protect contact centers, SIP trunking, and executive communications from real-time synthetic voice clones, AI impersonation, and deepfake wire fraud.",
    capabilities: [
      "Fast acoustic and spectral checks designed to run in real time, before any AI model is called",
      "Real-time synthetic voice cloning & deepfake anomaly detection",
      "Dynamic acoustic challenge-response liveness validation",
      "Raw audio is processed in memory and not stored, designed for DPDP Act 2023 requirements",
    ],
    technicalHighlights: "Real-time design target · Deepfake & clone detection · Raw audio not stored",
  },
] as const;

export default function ServicesSection() {
  return (
    <section
      id="products"
      className="relative py-20 md:py-28 overflow-hidden bg-white border-b border-[#DFE7EF]"
      aria-labelledby="home-products-heading"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 relative z-10 space-y-14">
        {/* CSC Circle + LIT Editorial Prototype Banner */}
        <div className="grid overflow-hidden rounded-3xl border border-[#CBD5E1] bg-[#F8FAFC] shadow-xs md:grid-cols-[1.15fr_.85fr]">
          <div className="flex flex-col justify-center border-b border-[#CBD5E1] bg-white p-7 sm:p-10 md:border-b-0 md:border-r md:p-12">
            <span className="mb-4 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
              <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
              Built to Be Experienced
            </span>
            <h2
              id="home-products-heading"
              className="max-w-[600px] font-display text-2xl sm:text-4xl lg:text-[2.65rem] font-bold leading-[1.08] tracking-tight text-[#121826]"
            >
              Published starting prices. Clear milestones. You own the result.
            </h2>
          </div>

          <div className="flex flex-col justify-center p-7 sm:p-10 md:p-12 bg-[#F8FAFC]">
            <p className="max-w-md text-sm sm:text-base leading-relaxed text-[#475569]">
              Scope your website, AI SaaS product, or omnichannel WhatsApp, Instagram, Messenger, Discord, and Telegram agent with an engineer first.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/book-consultation"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#121826] px-5 py-3 text-xs font-semibold tracking-wide text-white transition hover:bg-[#1E293B]"
              >
                <span>Book Consultation — ₹49</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/checklist"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 py-3 text-xs font-semibold tracking-wide text-[#121826] transition hover:bg-[#F1F5F9]"
              >
                <span>Project Checklist</span>
                <ArrowRight className="h-4 w-4 text-[#1565C0]" />
              </Link>
            </div>
          </div>
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {PRODUCTS.map((p, i) => {
            const Icon = p.icon;
            return (
              <motion.article
                key={p.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-7 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#1565C0]/40 hover:shadow-md"
              >
                <div className="flex-grow">
                  <div className="flex items-center justify-between gap-3 mb-6">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] text-[#1565C0]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] font-mono text-[#1565C0]">
                      {p.badge}
                    </span>
                  </div>

                  <h3 className="font-display text-2xl font-bold text-[#121826] mb-2 tracking-tight group-hover:text-[#1565C0] transition-colors">
                    {p.name}
                  </h3>
                  <p className="text-xs font-mono font-semibold mb-4 leading-snug text-[#1565C0]">
                    {p.tagline}
                  </p>

                  <p className="text-sm leading-relaxed mb-6 text-[#475569]">
                    {p.description}
                  </p>

                  <div className="mb-6 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-mono text-[#121826]">
                    <span className="text-[#1565C0] font-bold uppercase block text-[9px] tracking-wider mb-1">
                      Architecture Stack
                    </span>
                    {p.technicalHighlights}
                  </div>

                  <h4 className="text-[11px] font-semibold uppercase tracking-[0.14em] mb-3 text-[#121826]">
                    Core Capabilities
                  </h4>
                  <ul className="space-y-2.5 mb-6">
                    {p.capabilities.map((c) => (
                      <li key={c} className="flex gap-2.5 items-start">
                        <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#1565C0]" aria-hidden="true" />
                        <span className="text-xs sm:text-[13px] text-[#475569] leading-snug">{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-5 border-t border-[#E2E8F0] space-y-2.5">
                  {p.isExternal ? (
                    <a
                      href={p.liveHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#121826] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white shadow-xs transition-all hover:bg-[#1E293B]"
                    >
                      <span>{p.liveCta}</span>
                      <ExternalLink className="w-3.5 h-3.5 ml-2" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      href={p.liveHref}
                      className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#121826] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white shadow-xs transition-all hover:bg-[#1E293B]"
                    >
                      <span>{p.liveCta}</span>
                      <ArrowRight className="w-3.5 h-3.5 ml-2" aria-hidden="true" />
                    </Link>
                  )}

                  <Link
                    href={p.href}
                    className="flex min-h-[38px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white text-xs font-semibold tracking-wider uppercase text-[#121826] hover:bg-[#F8FAFC] transition-colors"
                  >
                    <span>{p.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1.5 text-[#1565C0]" />
                  </Link>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
