import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { LegalPageHero } from "@/components/legal/LegalPageHero";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";
import { formatPaise } from "@/config/catalog";
import { SUPPORT_DAYS } from "@/config/website-intake";
import { REPAIR_PATH, REPAIR_PAY_AFTER_BELOW_PAISE } from "@/config/website-repair";
import { LegalContactCard } from "@/components/legal/LegalContactCard";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy | Logic Intelligence Technologies",
  description:
    "Refund and cancellation terms for the ₹49 consultation, starting plans, milestone payments and maintenance plans paid online with Logic Intelligence Technologies.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  return (
    <PageShell>
      <LegalPageHero
        eyebrow="Commercial & Billing Governance"
        title="Refund & Cancellation Policy"
        description="When you can cancel, what is refunded, and how refunds reach you. All payments are made online through Logic Intelligence Technologies."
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
            This policy explains refunds and cancellations for everything you buy from <strong>{COMPANY.nameOnOneLine}</strong>{" "}
            (&ldquo;LIT&rdquo;, MSME Udyam {COMPANY.registration.msmeUdyamNumber}). We do not offer free trials, free demos
            or free prototypes; every service is a paid engagement. All payments are collected online through{" "}
            <strong>Logic&nbsp;Intelligence&nbsp;Technologies</strong>, and refunds go back to the same card, UPI or bank account you paid from.
          </p>

          <div className="grid gap-4 sm:grid-cols-2 text-xs sm:text-sm leading-relaxed">
            <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5">
              <strong className="block text-[#121826] text-sm mb-1.5">1. ₹49 consultation</strong>
              Reschedule free of charge up to 12 hours before your slot. If you cancel at least 12 hours before, the ₹49 is
              refunded in full. If LIT cancels or cannot hold the call, you get a full refund or a new slot, your choice.
              A consultation that has taken place is not refundable.
            </div>
            <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5">
              <strong className="block text-[#121826] text-sm mb-1.5">2. Starting plans paid online</strong>
              If you cancel in writing before the kickoff call and before any work starts, we refund the full amount. After
              kickoff, refunds cover only work that has not started; completed work stays billable as set out in your plan.
            </div>
            <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5">
              <strong className="block text-[#121826] text-sm mb-1.5">3. Quoted projects and milestones</strong>
              Advance and milestone payments follow your signed agreement. Cancel before work on a milestone starts and that
              milestone is refunded; milestones already delivered and accepted are not refundable.
            </div>
            <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5">
              <strong className="block text-[#121826] text-sm mb-1.5">4. Maintenance &amp; Care plans</strong>
              Cancel any time before the next billing date; cover continues until the end of the period you paid for. The
              current period is not refunded. Annual plans cancelled within 7 days of payment, with no work logged, are
              refunded in full.
            </div>
          </div>

          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-3">
            <h2 className="text-lg font-bold text-[#121826]">5. Quality and payment errors</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-xs sm:text-sm leading-relaxed">
              <li>
                <strong>Website repairs:</strong> single repairs below {formatPaise(REPAIR_PAY_AFTER_BELOW_PAISE)} from our{" "}
                <Link href={REPAIR_PATH} className="text-[#1565C0] font-semibold underline">repair price list</Link> are
                paid when they work, so nothing is paid in advance. For larger repairs one half is paid before the start. If we
                cannot repair the fault, you pay nothing for it, and the first half comes back to you in full. If the same
                fault comes back within {SUPPORT_DAYS} days, we repair it again without a new invoice.
              </li>
              <li>
                <strong>Work that misses the agreed acceptance criteria:</strong> we fix it first. If a milestone still does
                not meet the criteria written in your agreement after the fix window, you can choose a proportional refund
                or a credit note for that milestone.
              </li>
              <li>
                <strong>Duplicate or excess payments:</strong> if Logic&nbsp;Intelligence&nbsp;Technologies confirms you were charged twice or more than the
                order amount, the extra amount is refunded in full without you needing to ask.
              </li>
              <li>
                <strong>Failed payments:</strong> money debited for a payment that fails verification is returned by
                your bank or payment partner automatically, usually within 5–7 business days.
              </li>
            </ul>
          </div>

          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-2">
            <h2 className="text-lg font-bold text-[#121826]">6. How to ask for a refund</h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              Email{" "}
              <a href={`mailto:${COMPANY.email}`} className="text-[#1565C0] font-semibold underline">
                {COMPANY.email}
              </a>{" "}
              or call / WhatsApp <strong>+91 75500 67712</strong> with your order reference (it starts with{" "}
              <code>LIT-ORD-</code>) or invoice number. We reply within 2 business days. Approved refunds are processed by
              Logic&nbsp;Intelligence&nbsp;Technologies within <strong>5–7 business days</strong> of approval, with a credit note emailed to you. How fast the
              money shows in your account then depends on your bank.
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
          <LegalContactCard />
        </div>
      </section>
    </PageShell>
  );
}
