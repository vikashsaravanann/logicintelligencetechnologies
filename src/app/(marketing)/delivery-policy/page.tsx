import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { LegalPageHero } from "@/components/legal/LegalPageHero";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";
import { formatPaise } from "@/config/catalog";
import { REPAIR_PATH, REPAIR_PAY_AFTER_BELOW_PAISE } from "@/config/website-repair";
import { LegalContactCard } from "@/components/legal/LegalContactCard";
import { oneLineText } from "@/lib/brand-name";

export const metadata: Metadata = {
  title: "Service Delivery Policy | Logic Intelligence Technologies",
  description:
    "How LIT delivers projects: nine steps from requirements to handover, response times, revisions, acceptance, warranty and code ownership.",
  alternates: { canonical: "/delivery-policy" },
};

const STEPS: { title: string; body: string }[] = [
  { title: "Requirements", body: "You share what you need through the project checklist or a ₹49 consultation." },
  { title: "Quotation", body: "You receive an itemised quotation with a fixed price and timeline, and accept it online." },
  { title: "Agreement", body: "You sign the agreement electronically. It gets a SHA-256 fingerprint you can check on our Verify page." },
  { title: "Advance payment", body: "You pay the advance online through Logic Intelligence Technologies. The invoice and receipt are emailed automatically." },
  { title: "Onboarding", body: "You share access, brand assets and content in one secure form; we confirm the technical plan." },
  { title: "Development", body: "We build in milestones and show progress in your client portal." },
  { title: "Delivery & acceptance", body: "You test the work against the agreed acceptance criteria and approve it or list fixes." },
  { title: "Final payment & handover", body: "After the final payment we hand over code, credentials and documents." },
  { title: "Support", body: "The bug-fix warranty starts; you can add a Maintenance & Care plan." },
];

export default function DeliveryPolicyPage() {
  return (
    <PageShell>
      <LegalPageHero
        eyebrow="How we deliver"
        title="Service Delivery Policy"
        description="What happens after you pay, how fast we respond, how revisions and acceptance work, and when the work becomes yours."
      />

      <section className="py-14 sm:py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8 text-[#334155]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE7EF] pb-4">
            <span className="text-sm font-medium text-[#52677C]">Effective Date: {LEGAL_LAST_UPDATED}</span>
            <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1565C0] ring-1 ring-[#BFDBFE]">
              MSME Udyam {COMPANY.registration.msmeUdyamNumber}
            </span>
          </div>

          <p className="text-base leading-relaxed">
            This policy explains how <strong>{COMPANY.nameOnOneLine}</strong> (&ldquo;LIT&rdquo;) delivers paid work. Your
            signed agreement always takes priority; this page covers anything the agreement does not say.
          </p>

          <div className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#121826] mb-4">1. The nine steps of every project</h2>
            <ol className="grid gap-3 lg:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-2xl border border-[#DFE7EF] bg-white p-4 text-xs leading-relaxed">
                  <span className="flex items-center gap-2 text-sm font-bold text-[#121826] mb-1">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1565C0] text-[11px] text-white">
                      {i + 1}
                    </span>
                    {oneLineText(s.title)}
                  </span>
                  {oneLineText(s.body)}
                </li>
              ))}
            </ol>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 text-xs sm:text-sm leading-relaxed">
            <div className="rounded-2xl border border-[#DFE7EF] bg-white p-5">
              <h2 className="text-sm font-bold text-[#121826] mb-1.5">2. Starting work</h2>
              Starting plans paid online begin with a kickoff call within 2 business days of payment. Quoted projects
              start on the date in your agreement, after the advance payment is confirmed.
            </div>
            <div className="rounded-2xl border border-[#DFE7EF] bg-white p-5">
              <h2 className="text-sm font-bold text-[#121826] mb-1.5">3. Response times</h2>
              We reply to project messages within 1 business day (Monday to Saturday, 10:00–19:00 IST). Maintenance plans
              set their own response times: Essential 2 business days, Growth 1 business day, Priority 4 business hours.
            </div>
            <div className="rounded-2xl border border-[#DFE7EF] bg-white p-5">
              <h2 className="text-sm font-bold text-[#121826] mb-1.5">4. Revisions and changes</h2>
              Each milestone includes the revision rounds written in your quotation. New features or changes to agreed
              scope are quoted separately as a change request before any work on them starts.
            </div>
            <div className="rounded-2xl border border-[#DFE7EF] bg-white p-5">
              <h2 className="text-sm font-bold text-[#121826] mb-1.5">5. Acceptance</h2>
              You have 7 days to test each delivery against the acceptance criteria. Fixes for anything that misses the
              criteria are free. If we hear nothing within 7 days, the delivery counts as accepted.
            </div>
            <div className="rounded-2xl border border-[#DFE7EF] bg-white p-5">
              <h2 className="text-sm font-bold text-[#121826] mb-1.5">6. Warranty</h2>
              Bugs in code we wrote are fixed free for 30 days after handover (longer if your agreement says so). The
              warranty does not cover changes made by others, third-party outages or new features.
            </div>
            <div className="rounded-2xl border border-[#DFE7EF] bg-white p-5">
              <h2 className="text-sm font-bold text-[#121826] mb-1.5">7. Ownership</h2>
              Copyright in the custom work passes to you at final handover, once the final invoice is paid. LIT keeps its
              own reusable tools and products (Health Care, Logic Voice, Groundline, Campus Drivers).
            </div>
          </div>

          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-2">
            <h2 className="text-lg font-bold text-[#121826]">8. Delays</h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              If we expect to miss a milestone date we tell you in writing before the date, with the reason and a new
              date. Waiting for content, access or approval from your side pauses the timeline by the same number of days.
            </p>
          </div>

          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-2">
            <h2 className="text-lg font-bold text-[#121826]">9. Website repairs</h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              Single repairs from our{" "}
              <Link href={REPAIR_PATH} className="text-[#1565C0] font-semibold underline">repair price list</Link> do not go
              through the nine steps. We name the fault and the price in writing, you agree, and we repair it. Below{" "}
              {formatPaise(REPAIR_PAY_AFTER_BELOW_PAISE)} you pay when the repair works. Larger repairs are paid half before the
              start and half when they work. This applies to repairs ordered from 27 December 2026.
            </p>
          </div>

          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#52677C]">
              Questions? Email{" "}
              <a href={`mailto:${COMPANY.email}`} className="text-[#1565C0] font-semibold underline">{COMPANY.email}</a> or
              call / WhatsApp +91 75500 67712. See also our{" "}
              <Link href="/refund-policy" className="text-[#1565C0] font-semibold underline">Refund Policy</Link> and{" "}
              <Link href="/terms" className="text-[#1565C0] font-semibold underline">Terms</Link>.
            </p>
            <Link
              href="/book-consultation"
              className="rounded-xl bg-[#121826] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E293B] transition-colors"
            >
              Book Consultation — ₹49
            </Link>
          </div>
          <LegalContactCard />
        </div>
      </section>
    </PageShell>
  );
}
