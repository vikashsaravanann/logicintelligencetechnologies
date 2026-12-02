"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

const FLAGSHIP_HIGHLIGHTS = [
  {
    category: "Healthcare OS",
    title: "Health Care Smart Hospital & Clinical Platform",
    summary:
      "Unified OPD/IPD scheduling, patient records, billing reconciliation, and role-isolated clinical operations built for multi-branch care teams.",
    href: "/healthcare",
    logo: "/images/logos/circular/lit-healthcare-256.png",
    metric: "Zero-Trust RLS · Real-Time Queue",
  },
  {
    category: "Voice Intelligence",
    title: "Logic Voice — Autonomous Call Workflows",
    summary:
      "Low-latency conversational voice agents that qualify leads, book consultations, and update CRM pipelines around the clock.",
    href: "/products/logic-voice",
    logo: "/images/logos/circular/lit-logic-voice-256.png",
    metric: "Sub-Second Turnaround · Multilingual",
  },
  {
    category: "AI Security",
    title: "Voice Shield — Deepfake & Fraud Guard",
    summary:
      "Real-time synthetic voice detection and verification guardrails protecting support desks, financial approvals, and executive lines.",
    href: "/products/logic-voice#voice-shield",
    logo: "/images/logos/circular/lit-voice-shield-256.png",
    metric: "Live Audio Telemetry · Audit Trail",
  },
];

export default function InstagramFeedSection() {
  return (
    <section className="py-16 sm:py-24 bg-[#F8FAFC] border-b border-[#DFE7EF]">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
              <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
              From Our Engineering Lab
            </span>
            <h2 className="text-2xl sm:text-4xl font-display font-bold tracking-tight text-[#121826]">
              Production Systems &amp; Flagship Platforms
            </h2>
          </div>
          <Link
            href="/work"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#121826] hover:bg-[#F1F5F9] transition-colors"
          >
            <span>Explore Client Work</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#1565C0]" />
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FLAGSHIP_HIGHLIGHTS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group min-w-0 overflow-hidden rounded-3xl border border-[#DFE7EF] bg-white transition-all duration-200 hover:border-[#1565C0]/40 hover:shadow-md flex flex-col justify-between"
            >
              <div className="relative aspect-[5/3] bg-[#F8FAFC] border-b border-[#DFE7EF] flex flex-col items-center justify-center p-6">
                <div className="w-16 h-16 rounded-full bg-white border border-[#DFE7EF] shadow-xs flex items-center justify-center overflow-hidden mb-3 group-hover:scale-105 transition-transform">
                  <Image
                    src={item.logo}
                    alt={item.title}
                    width={52}
                    height={52}
                    className="rounded-full object-cover"
                  />
                </div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#52677C] px-3 py-1 rounded-full bg-white border border-[#DFE7EF]">
                  {item.metric}
                </span>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#1565C0]">{item.category}</p>
                  <h3 className="mt-1.5 text-base font-bold text-[#121826] group-hover:text-[#1565C0] transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#475569]">
                    {item.summary}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
