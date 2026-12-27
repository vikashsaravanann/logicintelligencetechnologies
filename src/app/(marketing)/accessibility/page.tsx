import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { LegalPageHero } from "@/components/legal/LegalPageHero";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";
import { LegalContactCard } from "@/components/legal/LegalContactCard";
import { ProductLegalSection } from "@/components/legal/ProductLegalSection";

export const metadata: Metadata = {
  title: "Accessibility Statement | Logic Intelligence Technologies",
  description:
    "Our WCAG 2.1 Level AA commitment across public web platforms, portals, digital agreement workspaces, and healthcare interfaces.",
  alternates: { canonical: "/accessibility" },
};

export default function AccessibilityPage() {
  return (
    <PageShell>
      <LegalPageHero
        eyebrow="Inclusive Engineering Standards"
        title="Accessibility Statement"
        description="Committed to WCAG 2.1 Level AA usability, keyboard navigation, and high-contrast clarity across every LIT portal."
      />

      <section className="py-14 sm:py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8 text-[#334155]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE7EF] pb-4">
            <span className="text-sm font-medium text-[#52677C]">
              Last Reviewed: {LEGAL_LAST_UPDATED}
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              WCAG 2.1 AA Target
            </span>
          </div>

          <p className="text-base leading-relaxed">
            <strong>{COMPANY.nameOnOneLine}</strong> designs and builds software so every visitor, clinician, enterprise
            stakeholder, and administrator — including individuals using screen readers, keyboard-only navigation, or
            assistive technologies — can access our platforms reliably.
          </p>

          <div className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#121826]">1. Technical Accessibility Measures</h2>
            <ul className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <li className="rounded-2xl bg-white p-4 ring-1 ring-[#DFE7EF]">
                <strong className="block text-[#121826] text-sm mb-1">High-Contrast Typography</strong>
                Pure `#FFFFFF` and `#F8FAFC` surfaces paired with `#121826` and `#334155` text meeting WCAG AA contrast
                ratios across buttons, tables, and forms.
              </li>
              <li className="rounded-2xl bg-white p-4 ring-1 ring-[#DFE7EF]">
                <strong className="block text-[#121826] text-sm mb-1">Keyboard &amp; Focus Management</strong>
                Logical tab order, visible focus outlines, accessible modal focus traps (including our PDF Preview and
                Digital Agreement workspaces), and Escape-key dismissal.
              </li>
              <li className="rounded-2xl bg-white p-4 ring-1 ring-[#DFE7EF]">
                <strong className="block text-[#121826] text-sm mb-1">Semantic Landmarks &amp; ARIA</strong>
                Proper heading hierarchy (`h1`–`h3`), descriptive link labels, explicit form field label bindings, and
                screen-reader status announcements.
              </li>
              <li className="rounded-2xl bg-white p-4 ring-1 ring-[#DFE7EF]">
                <strong className="block text-[#121826] text-sm mb-1">Reduced Motion Respect</strong>
                Animations honor `prefers-reduced-motion` browser settings to prevent vestibular discomfort.
              </li>
            </ul>
          </div>

          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-2">
            <h2 className="text-lg font-bold text-[#121826]">2. Feedback &amp; Assistive Support</h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              If you encounter any accessibility barrier or need a contract, invoice, or specification in an alternative
              accessible format, please contact{" "}
              <a href={`mailto:${COMPANY.supportEmail}`} className="text-[#1565C0] font-semibold underline">
                {COMPANY.supportEmail}
              </a>{" "}
              or call <strong>{COMPANY.phone}</strong>. We remediate confirmed accessibility issues on a priority SLA.
            </p>
          </div>

          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#52677C]">
              See also:{" "}
              <Link href="/privacy" className="text-[#1565C0] font-semibold underline">Privacy Policy</Link> ·{" "}
              <Link href="/terms" className="text-[#1565C0] font-semibold underline">Terms of Service</Link>
            </div>
            <Link
              href="/support"
              className="rounded-xl bg-[#121826] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E293B] transition-colors"
            >
              Report Accessibility Issue
            </Link>
          </div>
          <ProductLegalSection
            title="Accessibility in our products"
            items={[
              { product: "Groundline", href: "/groundline", text: <>Image upload is available as an alternative to the camera. Results are shown as labelled text fields that work with screen readers.</> },
              { product: "Logic Voice", href: "/logicvoice", text: <>Every voice action has a keyboard equivalent, and a text input is always available for people who prefer not to speak.</> },
              { product: "Logic Super Intelligence", href: "/logic/new", text: <>Fully keyboard operable (Enter to send, Shift+Enter for a new line), replies are announced to screen readers as they finish, and Settings › Appearance lets you set text size, density and reduced motion.</> },
            ]}
          />
          <LegalContactCard />
        </div>
      </section>
    </PageShell>
  );
}
