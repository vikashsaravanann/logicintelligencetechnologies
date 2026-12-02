import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { LegalPageHero } from "@/components/legal/LegalPageHero";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb } from "@/lib/seo/schema";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy | Logic Intelligence Technologies",
  description:
    "Transparent milestone refund, pre-delivery cancellation, maintenance plan cancellation, and UPI/bank settlement terms at Logic Intelligence Technologies.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  return (
    <PageShell>
      <JsonLd
        data={breadcrumb([
          { name: "Home", path: "/" },
          { name: "Refund & Cancellation Policy", path: "/refund-policy" },
        ])}
      />
      <LegalPageHero
        eyebrow="Commercial & Billing Governance"
        title="Refund & Cancellation Policy"
        description="Clear, milestone-based refund eligibility, pre-work cancellation rules, and automated GST credit note settlement."
      />

      <section className="py-14 sm:py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8 text-[#334155]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE7EF] pb-4">
            <span className="text-sm font-medium text-[#52677C]">
              Effective Date: {LEGAL_LAST_UPDATED}
            </span>
            <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1565C0] ring-1 ring-[#BFDBFE]">
              5–7 Business Day Settlement
            </span>
          </div>

          <p className="text-base leading-relaxed">
            At <strong>{COMPANY.legalName}</strong> (&ldquo;LIT&rdquo;), every custom software engagement, AI SaaS
            deployment, and maintenance subscription operates on explicit written deliverables and milestone sign-offs.
            This policy governs cancellations, refunds, and credit notes across all commercial services.
          </p>

          <div className="grid gap-4 sm:grid-cols-2 text-xs leading-relaxed">
            <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5">
              <strong className="block text-[#121826] text-sm mb-1.5">1. Pre-Execution Milestone Cancellation</strong>
              If an engagement is cancelled in writing prior to discovery kickoff or engineering resource allocation,
              100% of any advance milestone deposit is refunded (less verified payment-gateway or statutory charges, if
              applicable).
            </div>
            <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5">
              <strong className="block text-[#121826] text-sm mb-1.5">2. In-Progress Custom Engineering</strong>
              Once discovery, UI architecture, or code sprints have commenced, refunds apply strictly to unstarted
              future milestones. Completed deliverables and verified engineering hours remain billable per the executed
              Statement of Work.
            </div>
          </div>

          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-3">
            <h2 className="text-lg font-bold text-[#121826]">
              3. Delivery Quality Guarantee &amp; Maintenance Plans
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-xs sm:text-sm leading-relaxed">
              <li>
                <strong>QA Criterion Guarantee:</strong> If a contracted milestone fails to meet the documented Technical
                Specification acceptance criteria after our remediation window, Clients are eligible for a proportional
                milestone refund or credit note.
              </li>
              <li>
                <strong>Maintenance Subscriptions:</strong> Monthly or annual maintenance retainers may be cancelled at
                any time prior to the next billing cycle; current-cycle coverage continues uninterrupted until period end.
              </li>
              <li>
                <strong>Duplicate UPI / Overpayment Transfers:</strong> Any verified duplicate UPI UTR or excess
                settlement reconciled through our Axis Bank engine is refunded in full within 5–7 business days.
              </li>
            </ul>
          </div>

          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-2">
            <h2 className="text-lg font-bold text-[#121826]">4. How to Request a Refund or Credit Note</h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              Email{" "}
              <a href={`mailto:${COMPANY.supportEmail}`} className="text-[#1565C0] font-semibold underline">
                {COMPANY.supportEmail}
              </a>{" "}
              with your Engagement Reference or Invoice Number and UTR reference. Approved refunds are processed back to
              the originating bank/UPI account within <strong>5–7 business days</strong> accompanied by an official GST
              Credit Note PDF.
            </p>
          </div>

          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#52677C]">
              Review our{" "}
              <Link href="/terms" className="text-[#1565C0] font-semibold underline">Terms of Service</Link> and{" "}
              <Link href="/maintenance/plans" className="text-[#1565C0] font-semibold underline">Maintenance Plans</Link>.
            </div>
            <Link
              href="/support"
              className="rounded-xl bg-[#121826] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E293B] transition-colors"
            >
              Open Billing Support
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
