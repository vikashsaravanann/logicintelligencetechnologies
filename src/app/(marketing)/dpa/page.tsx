import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { LegalPageHero } from "@/components/legal/LegalPageHero";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb } from "@/lib/seo/schema";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";
import { LegalContactCard } from "@/components/legal/LegalContactCard";

export const metadata: Metadata = {
  title: "Data Processing Addendum (DPA) | Logic Intelligence Technologies",
  description:
    "Enterprise Data Processing Addendum governing tenant isolation, zero AI training, DPDP Act 2023 processor obligations, breach notification, and sub-processors.",
  alternates: { canonical: "/dpa" },
};

export default function DataProcessingAddendumPage() {
  return (
    <PageShell>
      <JsonLd
        data={breadcrumb([
          { name: "Home", path: "/" },
          { name: "Data Processing Addendum", path: "/dpa" },
        ])}
      />
      <LegalPageHero
        eyebrow="Enterprise Data Governance"
        title="Data Processing Addendum"
        description="Contractual processor obligations under India's DPDP Act 2023 for enterprise SaaS, Healthcare, and omnichannel AI deployments."
      />

      <section className="py-14 sm:py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8 text-[#334155]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE7EF] pb-4">
            <span className="text-sm font-medium text-[#52677C]">
              Effective Date: {LEGAL_LAST_UPDATED}
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              DPDP Act 2023 Processor Standard
            </span>
          </div>

          <p className="text-base leading-relaxed">
            This Data Processing Addendum (&ldquo;DPA&rdquo;) forms part of the Master Services Agreement or executed
            Statement of Work between the Client (&ldquo;Data Fiduciary&rdquo;) and{" "}
            <strong>{COMPANY.legalName}</strong> (&ldquo;LIT&rdquo;, &ldquo;Data Processor&rdquo;). It governs the
            processing of personal, clinical, voice, and operational data across Health Care, Logic Voice, VoiceShield,
            and custom omnichannel AI agents.
          </p>

          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-4">
            <h2 className="text-lg font-bold text-[#121826]">1. Scope, Purpose &amp; Documented Instructions</h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              LIT processes Client Personal Data strictly on documented written instructions from the Client as defined
              in the executed Quotation, SOW, and Technical Specification. LIT shall never sell, rent, or repurpose
              Client Data for advertising or cross-tenant model training.
            </p>
          </div>

          <div className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#121826]">2. Technical &amp; Organizational Security Controls</h2>
            <ul className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <li className="rounded-2xl bg-white p-4 ring-1 ring-[#DFE7EF]">
                <strong className="block text-[#121826] text-sm mb-1">Database &amp; Storage Isolation</strong>
                PostgreSQL Row-Level Security (RLS), role-scoped service tokens, AES-256 encryption at rest, and TLS 1.3
                encryption in transit.
              </li>
              <li className="rounded-2xl bg-white p-4 ring-1 ring-[#DFE7EF]">
                <strong className="block text-[#121826] text-sm mb-1">RAM-Only Voice &amp; Bot Processing</strong>
                VoiceShield biometric analysis runs in volatile memory with zero raw audio disk persistence.
              </li>
              <li className="rounded-2xl bg-white p-4 ring-1 ring-[#DFE7EF]">
                <strong className="block text-[#121826] text-sm mb-1">Incident &amp; Breach Notification</strong>
                Verified security incidents affecting Client Data are notified within <strong>24 hours</strong> of
                confirmation with full root-cause remediation telemetry.
              </li>
              <li className="rounded-2xl bg-white p-4 ring-1 ring-[#DFE7EF]">
                <strong className="block text-[#121826] text-sm mb-1">Return &amp; Erasure on Exit</strong>
                Upon engagement completion or termination, Client Data is exported cleanly and cryptographically purged
                from active tenant storage within 30 days.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#52677C]">
              Inspect our{" "}
              <Link href="/security" className="text-[#1565C0] font-semibold underline">Security Architecture</Link> and{" "}
              <Link href="/privacy" className="text-[#1565C0] font-semibold underline">Privacy Policy</Link>.
            </div>
            <Link
              href="/contact"
              className="rounded-xl bg-[#121826] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E293B] transition-colors"
            >
              Request Signed DPA
            </Link>
          </div>
          <LegalContactCard />
        </div>
      </section>
    </PageShell>
  );
}
