import React from "react";
import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { BackButton } from "@/components/navigation/back-button";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb } from "@/lib/seo/schema";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";
import { RefreshCcw } from "lucide-react";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy | Logic Intelligence Technologies",
  description:
    "Milestone-gated refund, cancellation, and defect warranty terms for custom engineering and maintenance retainers.",
  alternates: { canonical: "/refund-policy" },
};

const CLAUSES = [
  {
    num: "01",
    title: "Milestone-Gated Engineering Billing",
    body: "Custom software, website, and omnichannel AI chatbot engagements are billed across verified milestones. Unstarted future milestones may be cancelled prior to kickoff without penalty.",
  },
  {
    num: "02",
    title: "30-Day Post-Handover Defect Warranty",
    body: "All reproducible bugs within the originally scoped Statement of Work are remediated at zero additional fee during the 30-day warranty window following final handover.",
  },
  {
    num: "03",
    title: "Maintenance Retainers & Subscriptions",
    body: "Ongoing maintenance retainers may be cancelled with 30 days written notice prior to the next billing cycle. Verified duplicate or erroneous UPI/bank settlements are refunded to the source account within 5–7 business days.",
  },
];

export default function RefundPolicyPage() {
  return (
    <PageShell>
      <JsonLd
        data={breadcrumb([
          { name: "Home", path: "/" },
          { name: "Refund Policy", path: "/refund-policy" },
        ])}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-36 pb-20 space-y-8">
        <BackButton fallbackHref="/" label="Back to Home" inline />
        <header className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E7F3FF] border border-[#1565C0]/20 text-[#1565C0] text-xs font-bold uppercase tracking-wider">
            <RefreshCcw className="w-4 h-4" />
            <span>Milestone Protection · Updated {LEGAL_LAST_UPDATED}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#121826] tracking-tight">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="text-sm sm:text-base text-[#52677C] leading-relaxed">
            Clear commercial protections for project milestones, retainers, and duplicate payment settlements at {COMPANY.legalName}.
          </p>
        </header>

        <div className="space-y-4">
          {CLAUSES.map((c) => (
            <section key={c.num} className="rounded-2xl border border-[#DFE7EF] bg-white p-6 shadow-xs space-y-2">
              <h2 className="text-base font-bold text-[#121826]">{c.num}. {c.title}</h2>
              <p className="text-sm text-[#334155] leading-relaxed">{c.body}</p>
            </section>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
