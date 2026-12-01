import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { BackButton } from "@/components/navigation/back-button";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb } from "@/lib/seo/schema";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | Logic Intelligence Technologies",
  description:
    "DPDP Act 2023 compliant privacy notice detailing how Logic Intelligence Technologies collects, isolates, and protects personal and enterprise data.",
  alternates: { canonical: "/privacy" },
};

const PILLARS = [
  { label: "Data Commercialization", value: "Zero Data Brokering" },
  { label: "AI Training Policy", value: "Zero Shared Model Training" },
  { label: "Storage Isolation", value: "PostgreSQL RLS + AES-256" },
  { label: "Transport Security", value: "TLS 1.3 Enforced" },
];

const SECTIONS = [
  {
    num: "01",
    title: "DPDP Act 2023 Section 5 Itemized Notice & Scope",
    body: `${COMPANY.legalName} ("LIT", ${COMPANY.address}) acts as a Data Fiduciary for direct website visitors and prospective clients, and as a Data Processor for enterprise client data handled within contracted software, Healthcare OS, or omnichannel AI agent deployments.`,
  },
  {
    num: "02",
    title: "Categories of Information Collected",
    body: "We collect only information you voluntarily submit through consultation bookings, contact briefs, interactive digital checklists, support tickets, or authenticated portal sessions (name, work email, organization, phone/WhatsApp number, and project specifications).",
  },
  {
    num: "03",
    title: "AI Processing & Zero-Training Commitment",
    body: "Client prompts, uploaded documents, voice streams, and WhatsApp/Instagram/Messenger/Discord/Telegram agent payloads are processed strictly in volatile memory or isolated tenant storage. We never use client business data to train shared third-party foundation models.",
  },
  {
    num: "04",
    title: "Sub-Processors & Infrastructure Isolation",
    body: "Core platform infrastructure runs on Vercel (edge compute) and Supabase (managed PostgreSQL with Row-Level Security). Every client engagement and workspace enforces tenant-level access boundaries.",
  },
  {
    num: "05",
    title: "Data Principal Rights & Grievance Redressal",
    body: `Under the Digital Personal Data Protection Act, 2023, you may request access, correction, erasure, or withdrawal of consent at any time by emailing ${COMPANY.supportEmail} or ${COMPANY.email}.`,
  },
];

export default function PrivacyPolicyPage() {
  return (
    <PageShell>
      <JsonLd
        data={breadcrumb([
          { name: "Home", path: "/" },
          { name: "Privacy Policy", path: "/privacy" },
        ])}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-36 pb-20 space-y-8">
        <BackButton fallbackHref="/" label="Back to Home" inline />

        <header className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E7F3FF] border border-[#1565C0]/20 text-[#1565C0] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            <span>DPDP Act 2023 · Updated {LEGAL_LAST_UPDATED}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#121826] tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-sm sm:text-base text-[#52677C] leading-relaxed">
            How {COMPANY.legalName} collects, processes, isolates, and safeguards personal and enterprise information.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p) => (
            <div key={p.label} className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#52677C]">{p.label}</div>
              <div className="mt-1 text-sm font-bold text-[#121826]">{p.value}</div>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          {SECTIONS.map((s) => (
            <section key={s.num} className="rounded-2xl border border-[#DFE7EF] bg-white p-6 shadow-xs space-y-2">
              <h2 className="text-base font-bold text-[#121826]">
                {s.num}. {s.title}
              </h2>
              <p className="text-sm text-[#334155] leading-relaxed">{s.body}</p>
            </section>
          ))}
        </div>

        <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-[#52677C]">
            Enterprise agreements also incorporate our <Link href="/dpa" className="text-[#1565C0] font-semibold underline">Data Processing Addendum (DPA)</Link> and <Link href="/acceptable-use" className="text-[#1565C0] font-semibold underline">Acceptable Use Policy</Link>.
          </div>
          <Link href="/contact" className="rounded-xl bg-[#121826] px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800">
            Contact Privacy Desk
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
