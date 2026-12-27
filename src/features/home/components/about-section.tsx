"use client";

import { motion } from "framer-motion";
import { CheckCircle2, ArrowRight, MapPin, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { COMPANY } from "@/config/company";

export default function AboutSection() {
  const capabilities = [
    "Enterprise-Grade Next.js Platforms",
    "Applied AI Systems & Voice Intelligence",
    "Omnichannel WhatsApp, IG, Discord & Telegram Bots",
    "High-Performance Cloud Infrastructure",
    "Healthcare & Smart Hospital Platforms",
    "Zero-Trust Security & Schema Validation",
  ];

  return (
    <section
      id="about"
      className="py-20 md:py-28 bg-white border-b border-[#DFE7EF] relative overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Text Content */}
          <motion.div
            initial={{ opacity: 1, x: 0 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="space-y-3">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
                <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
                Company Identity &amp; Leadership
              </span>

              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-[#121826] leading-[1.08] tracking-tight">
                Where Rigorous Logic Meets Applied AI Engineering.
              </h2>
            </div>

            <p className="text-[#475569] text-base sm:text-lg leading-relaxed">
              Logic&nbsp;Intelligence&nbsp;Technologies is an AI technology company headquartered in Coimbatore, Tamil Nadu. We deliver genuine systems engineering — eliminating opaque pricing, fragile templates, and superficial sales pitches.
            </p>
            <p className="text-[#475569] text-sm sm:text-base leading-relaxed">
              Our engineering process is direct: transparent starting prices, deterministic code, and milestone-based delivery with automatic invoices. From AI voice assistants to hospital clinical platforms, every system is crafted in-house.
            </p>

            <div className="pt-4 border-t border-[#DFE7EF]">
              <h3 className="text-[#121826] font-display font-bold text-xs uppercase tracking-wider mb-4">
                Core Architectural Competencies
              </h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {capabilities.map((item, i) => (
                  <div key={i} className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#1565C0] shrink-0" aria-hidden="true" />
                    <span className="text-xs sm:text-sm font-medium text-[#121826]">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 flex flex-wrap gap-3 items-center">
              <Link
                href="/contact"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#121826] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white shadow-xs transition-all hover:bg-[#1E293B]"
              >
                <span>Contact Us</span>
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
              <Link
                href="/about"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#121826] transition-all hover:bg-[#F8FAFC]"
              >
                <span>About Company</span>
              </Link>
            </div>
          </motion.div>

          {/* Visual Architecture Card */}
          <motion.div
            initial={{ opacity: 1, y: 0 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            className="lg:col-span-5 relative rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 lg:p-8 flex flex-col justify-between shadow-xs"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#DFE7EF]">
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#1565C0] font-bold flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> COIMBATORE · TAMIL NADU
              </span>
              <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold">
                HQ Operations
              </span>
            </div>

            <div className="py-5 space-y-3.5">
              <div className="p-4 rounded-2xl bg-white border border-[#DFE7EF] space-y-1">
                <p className="text-[10px] font-mono text-[#52677C] uppercase tracking-wider font-semibold">
                  Legal Corporate Entity
                </p>
                <p className="text-sm font-bold text-[#121826]">
                  {COMPANY.nameOnOneLine}
                </p>
                <p className="text-xs text-[#52677C] font-mono">
                  MSME: {COMPANY.registration.msmeUdyamNumber}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-[#DFE7EF] space-y-1">
                <p className="text-[10px] font-mono text-[#52677C] uppercase tracking-wider font-semibold">
                  Founder &amp; Engineering Desk
                </p>
                <p className="text-sm font-bold text-[#121826]">
                  {COMPANY.founder.name}
                </p>
                <p className="text-xs text-[#52677C]">
                  {COMPANY.founder.title} · Systems Architect
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-[#DFE7EF] space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-[#121826] font-semibold">
                  <span>Code Ownership &amp; IP</span>
                  <span className="text-emerald-700">100% Client Vesting</span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono text-[#121826] font-semibold">
                  <span>Subcontracting Policy</span>
                  <span className="text-[#1565C0]">Zero Third-Party</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#DFE7EF] flex items-center justify-between text-xs font-mono text-[#52677C]">
              <span className="flex items-center gap-1.5 font-medium">
                <ShieldCheck className="w-4 h-4 text-[#1565C0]" /> Direct Founder Oversight
              </span>
              <span className="text-emerald-700 font-bold">Verified</span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
