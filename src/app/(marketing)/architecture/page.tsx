import React from "react";
import {
  Server,
  Activity,
  BrainCircuit,
  ShieldCheck,
  Lock,
  Cpu,
  Network,
  CheckCircle2,
  ArrowRight,
  Layers,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { Metadata } from "next";
import PageShell from "@/components/layout/page-shell";
import BackButton from "@/components/navigation/back-button";
import CTASection from "@/components/ui/cta-section";

export const metadata: Metadata = {
  title: "Systems Architecture | Logic Intelligence Technologies",
  description:
    "How Logic Intelligence Technologies builds its websites, apps and AI products: the parts, how a request is handled and how data is protected.",
  alternates: {
    canonical: "/architecture",
  },
  openGraph: {
    title: "Systems Architecture | Logic Intelligence Technologies",
    description:
      "The parts of our systems, how a request is handled and how data is protected.",
    images: [
      {
        url: "/assets/og-banner.jpg",
        width: 1200,
        height: 630,
        alt: "LIT Systems Architecture",
      },
    ],
  },
};

const BENCHMARKS = [
  { value: "HTTPS only", label: "Connections", note: "Unencrypted access is redirected", accent: "bg-[#E7F3FF] text-[#1565C0] border-[#BBDEFB]" },
  { value: "Row by row", label: "Data access", note: "PostgreSQL row-level security", accent: "bg-[#E0F2F1] text-[#00796B] border-[#B2DFDB]" },
  { value: "Opt-in", label: "AI training", note: "Off until you turn it on", accent: "bg-[#E8F5E9] text-[#2E7D32] border-[#C8E6C9]" },
  { value: "Signed", label: "Payments", note: "Confirmed by the payment provider", accent: "bg-[#EDE7F6] text-[#5E35B1] border-[#D1C4E9]" },
];

const PIPELINE_NODES = [
  { step: "01", title: "The request arrives", subtitle: "Website, app, API or messaging channel", icon: Server,
    desc: "Every request comes in over HTTPS. Requests are counted per visitor and per key, so that nobody can block the service for others.",
    metrics: "Rate limits", accent: "bg-[#E7F3FF] text-[#1565C0] border-[#BBDEFB]" },
  { step: "02", title: "Who is asking?", subtitle: "Sign-in and permissions", icon: ShieldCheck,
    desc: "The server checks the session or the API key and what this person may do. Input is checked against a fixed structure before anything else happens.",
    metrics: "Checked on the server", accent: "bg-[#E0F2F1] text-[#00796B] border-[#B2DFDB]" },
  { step: "03", title: "The work is done", subtitle: "Business rules and AI models", icon: BrainCircuit,
    desc: "Ordinary software handles prices, bookings and records. AI models answer questions and read documents, with the knowledge that belongs to the task.",
    metrics: "Rules for facts, AI for language", accent: "bg-[#EDE7F6] text-[#5E35B1] border-[#D1C4E9]" },
  { step: "04", title: "The result is saved and sent", subtitle: "Database, messages and records", icon: Activity,
    desc: "Data is stored in a managed PostgreSQL database. Important actions by administrators are written to an audit log. Failed emails and jobs are tried again.",
    metrics: "Recorded", accent: "bg-[#FFF8E1] text-[#B78103] border-[#FFE082]" },
];

const ARCHITECTURE_SPECIFICATIONS = [
  { category: "What we build with", icon: Cpu, accent: "bg-[#E7F3FF] text-[#1565C0] border-[#BBDEFB]", points: [
    "Next.js, React and TypeScript for websites and apps",
    "Python services for document and voice work",
    "PostgreSQL for data, Redis for limits and short-lived data",
    "Managed cloud hosting with a content delivery network",
  ] },
  { category: "How we keep it working", icon: Network, accent: "bg-[#E0F2F1] text-[#00796B] border-[#B2DFDB]", points: [
    "Automatic tests run on every change before it goes live",
    "Health checks for the website, the database and the services",
    "Jobs that fail are repeated, and repeated failures raise an alert",
    "Database changes are kept as versioned scripts",
  ] },
  { category: "How we protect data", icon: Lock, accent: "bg-[#EDE7F6] text-[#5E35B1] border-[#D1C4E9]", points: [
    "Each customer can read only their own records",
    "Keys and passwords stay on the server and are never sent to the browser",
    "Chats train our own models only with your permission, which you can withdraw",
    "Built around the Digital Personal Data Protection Act, 2023",
  ] },
];

export default function ArchitecturePage() {
  return (
    <PageShell>

      <main
        id="main-content"
        tabIndex={-1}
        className="min-h-screen bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0] pt-28 sm:pt-36 pb-20 overflow-x-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-20">
          {/* Back Navigation */}
          <div>
            <BackButton fallbackHref="/" label="Home" inline className="mb-6" />
          </div>

          {/* Hero Header (CSC Circle Centered-Dash Style) */}
          <div className="text-center max-w-3xl mx-auto flex flex-col items-center gap-4 pb-8 border-b border-[#DFE7EF]">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] uppercase text-[#1565C0]">
              <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
              How our systems work
            </span>

            <h1 className="font-poppins text-3xl sm:text-5xl font-extrabold tracking-tight text-[#121826] leading-[1.08]">
              Our architecture, in plain words
            </h1>

            <p className="text-sm sm:text-base text-[#52677C] leading-relaxed max-w-2xl mx-auto">
              These are the parts behind our website, our products and the systems we build for clients, and what happens to a request from start to finish.
            </p>
          </div>

          {/* Latency & Reliability Benchmarks Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {BENCHMARKS.map((item, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] p-5 sm:p-6 shadow-xs hover:border-[var(--lit-teal,#1FA9A2)]/50 transition-colors"
              >
                <div className="font-poppins text-2xl sm:text-3xl font-bold text-[var(--lit-navy,#0B2545)] tracking-tight">
                  {item.value}
                </div>
                <div className="text-xs font-mono uppercase tracking-wider text-[var(--lit-text-muted,#52677C)] mt-2 font-semibold">
                  {item.label}
                </div>
                <div className="text-[11px] text-[var(--lit-text-muted,#52677C)]/80 mt-1">
                  {item.note}
                </div>
              </div>
            ))}
          </div>

          {/* Section: 4-Stage Ingestion & Processing Topology */}
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-[var(--lit-teal,#1FA9A2)] mb-1">
                  Execution Flow
                </p>
                <h2 className="font-poppins text-2xl sm:text-3xl font-bold text-[var(--lit-navy,#0B2545)]">
                  What happens to a request
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[var(--lit-text-muted,#52677C)] max-w-md">
                The same four steps apply to a page, an API call and a chat message.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {PIPELINE_NODES.map((node) => {
                const Icon = node.icon;
                return (
                  <div
                    key={node.step}
                    className="bg-white rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] p-6 sm:p-8 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <div
                          className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${node.accent}`}
                        >
                          <Icon className="w-6 h-6" />
                        </div>
                        <span className="text-2xl sm:text-3xl font-mono font-bold text-[var(--lit-border-light,#DFE7EF)]">
                          {node.step}
                        </span>
                      </div>

                      <h3 className="font-poppins text-lg font-bold text-[var(--lit-navy,#0B2545)] mb-1">
                        {node.title}
                      </h3>
                      <p className="text-xs font-mono text-[var(--lit-teal,#1FA9A2)] uppercase tracking-wider mb-3">
                        {node.subtitle}
                      </p>
                      <p className="text-sm text-[var(--lit-text-muted,#52677C)] leading-relaxed mb-6">
                        {node.desc}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[var(--lit-border-light,#DFE7EF)] flex items-center justify-between text-xs font-mono text-[var(--lit-text-muted,#52677C)]">
                      <span>Key point</span>
                      <span className="font-bold text-[var(--lit-navy,#0B2545)]">
                        {node.metrics}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section: Architectural Specifications */}
          <div className="space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-[var(--lit-teal,#1FA9A2)]">
                Our standards
              </p>
              <h2 className="font-poppins text-2xl sm:text-3xl font-bold text-[var(--lit-navy,#0B2545)]">
                Tools, reliability and data protection
              </h2>
              <p className="text-sm text-[var(--lit-text-muted,#52677C)]">
                What we use and how we look after it every day.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
              {ARCHITECTURE_SPECIFICATIONS.map((spec, idx) => {
                const Icon = spec.icon;
                return (
                  <div
                    key={idx}
                    className="bg-white rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] p-8 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div
                        className={`w-12 h-12 rounded-2xl border flex items-center justify-center mb-6 ${spec.accent}`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <h3 className="font-poppins text-lg font-bold text-[var(--lit-navy,#0B2545)] mb-6">
                        {spec.category}
                      </h3>
                      <ul className="space-y-4">
                        {spec.points.map((pt, pidx) => (
                          <li
                            key={pidx}
                            className="flex items-start gap-3 text-sm text-[var(--lit-text-muted,#52677C)]"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[var(--lit-teal,#1FA9A2)] shrink-0 mt-0.5" />
                            <span className="leading-relaxed">{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Security & Zero-Persistence Guarantee Banner */}
          <div className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] text-[#121826] p-8 sm:p-12 shadow-xs relative overflow-hidden">
            <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div className="space-y-4 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#DFE7EF] bg-white text-[#1565C0] text-xs font-mono font-semibold uppercase">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Your data</span>
                </div>
                <h2 className="font-poppins text-2xl sm:text-3xl font-bold text-[#121826] tracking-tight">
                  You decide what stays
                </h2>
                <p className="text-sm sm:text-base text-[#52677C] leading-relaxed">
                  You can export your Logic Super Intelligence data, turn off the chat history and delete your chats in the settings. The privacy policy lists what we store, why and for how long.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 shrink-0 w-full lg:w-auto">
                <Link
                  href="/docs/api"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#121826] hover:bg-[#1E293B] text-white font-mono font-bold text-xs uppercase tracking-wider shadow-sm transition-all"
                >
                  <Terminal className="w-4 h-4" />
                  API Docs
                </Link>
                <Link
                  href="/security"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#121826] font-mono font-bold text-xs uppercase tracking-wider transition-all"
                >
                  <span>Security</span>
                  <ArrowRight className="w-4 h-4 text-[#1565C0]" />
                </Link>
              </div>
            </div>
          </div>

          {/* Canonical CTA */}
          <CTASection
            title="Do you want to know more about your own project?"
            subtitle="Book a consultation. We look at your requirements and explain which setup fits."
            primaryCta={{
              label: "Book Consultation — ₹49",
              href: "/book-consultation",
            }}
            secondaryCta={{
              label: "API Docs",
              href: "/docs/api",
            }}
          />
        </div>
      </main>
    </PageShell>
  );
}
