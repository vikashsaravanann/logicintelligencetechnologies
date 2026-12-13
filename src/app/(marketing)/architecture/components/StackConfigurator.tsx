"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Cpu, Database, Lock, Server } from "lucide-react";

const CLOUDS = [
  { id: "vercel", label: "Vercel Edge + Next.js", latency: "< 25ms global SSR" },
  { id: "aws", label: "AWS ECS / EKS (ap-south-1)", latency: "< 35ms VPC isolated" },
  { id: "gcp", label: "Google Cloud Run", latency: "< 30ms serverless scale" },
];

const DATABASES = [
  { id: "supabase-rls", label: "Supabase PostgreSQL + RLS", note: "Row-Level Security per tenant" },
  { id: "rds-pg", label: "Managed PostgreSQL + KMS", note: "Dedicated VPC & automated snapshots" },
];

const AI_LAYERS = [
  { id: "voice", label: "Logic Voice + VoiceShield", note: "Sub-280ms speech-to-speech + deepfake guard" },
  { id: "rag", label: "Enterprise RAG / Knowledge Agent", note: "Zero-training isolation + citation grounding" },
  { id: "fullstack", label: "Core Full-Stack Platform (No AI)", note: "Deterministic workflows & high-throughput APIs" },
];

export default function StackConfigurator() {
  const [cloud, setCloud] = useState(CLOUDS[0].id);
  const [db, setDb] = useState(DATABASES[0].id);
  const [ai, setAi] = useState(AI_LAYERS[0].id);

  const selectedCloud = CLOUDS.find((c) => c.id === cloud)!;
  const selectedDb = DATABASES.find((d) => d.id === db)!;
  const selectedAi = AI_LAYERS.find((a) => a.id === ai)!;

  const estimatedWeeks = ai === "fullstack" ? "4–6 Weeks" : "6–10 Weeks";

  return (
    <section className="my-16 rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-10 shadow-xs">
      <div className="max-w-2xl mb-8">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1565C0]">
          Interactive Blueprint
        </span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B2545]">
          Configure Your Target Architecture
        </h2>
        <p className="mt-2 text-sm text-[#52677C]">
          Select your preferred cloud runtime, database isolation model, and AI capability to preview the production stack blueprint.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#121826]">
            <Server className="w-4 h-4 text-[#1565C0]" />
            <span>1. Runtime &amp; Edge</span>
          </div>
          {CLOUDS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCloud(item.id)}
              className={`w-full text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                cloud === item.id
                  ? "border-[#1565C0] bg-[#E7F3FF]/50 shadow-2xs"
                  : "border-[#DFE7EF] bg-white hover:bg-slate-50"
              }`}
            >
              <div className="text-sm font-bold text-[#121826]">{item.label}</div>
              <div className="text-xs text-[#52677C] mt-0.5">{item.latency}</div>
            </button>
          ))}
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#121826]">
            <Database className="w-4 h-4 text-[#1565C0]" />
            <span>2. Persistence &amp; Isolation</span>
          </div>
          {DATABASES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setDb(item.id)}
              className={`w-full text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                db === item.id
                  ? "border-[#1565C0] bg-[#E7F3FF]/50 shadow-2xs"
                  : "border-[#DFE7EF] bg-white hover:bg-slate-50"
              }`}
            >
              <div className="text-sm font-bold text-[#121826]">{item.label}</div>
              <div className="text-xs text-[#52677C] mt-0.5">{item.note}</div>
            </button>
          ))}
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#121826]">
            <Cpu className="w-4 h-4 text-[#1565C0]" />
            <span>3. Intelligence Layer</span>
          </div>
          {AI_LAYERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setAi(item.id)}
              className={`w-full text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                ai === item.id
                  ? "border-[#1565C0] bg-[#E7F3FF]/50 shadow-2xs"
                  : "border-[#DFE7EF] bg-white hover:bg-slate-50"
              }`}
            >
              <div className="text-sm font-bold text-[#121826]">{item.label}</div>
              <div className="text-xs text-[#52677C] mt-0.5">{item.note}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#047857]">
            <CheckCircle2 className="w-4 h-4" />
            <span>PRODUCTION BLUEPRINT READY · EST. DELIVERY: {estimatedWeeks}</span>
          </div>
          <p className="text-sm font-bold text-[#121826]">
            {selectedCloud.label} + {selectedDb.label} + {selectedAi.label}
          </p>
          <p className="text-xs text-[#52677C] flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#1565C0]" />
            <span>Includes TLS 1.3, RLS tenant isolation, rate-limited APIs, and DPDP Act 2023 compliance.</span>
          </p>
        </div>
        <Link
          href={`/book-consultation?stack=${encodeURIComponent(`${selectedCloud.id}+${selectedDb.id}+${selectedAi.id}`)}`}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#121826] hover:bg-slate-800 px-5 py-3 text-xs font-bold text-white shrink-0 transition-colors"
        >
          <span>Book Consultation — ₹49</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  );
}
