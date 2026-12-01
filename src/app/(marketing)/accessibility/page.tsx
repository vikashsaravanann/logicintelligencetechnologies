import React from "react";
import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { BackButton } from "@/components/navigation/back-button";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb } from "@/lib/seo/schema";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";
import { Eye } from "lucide-react";

export const metadata: Metadata = {
  title: "Accessibility Statement | Logic Intelligence Technologies",
  description:
    "WCAG 2.2 Level AA commitment, keyboard navigation, and inclusive design standards at Logic Intelligence Technologies.",
  alternates: { canonical: "/accessibility" },
};

const ITEMS = [
  {
    num: "01",
    title: "WCAG 2.2 Level AA Conformance Goal",
    body: "All public pages, client portals, digital agreements, and monochrome financial PDFs are engineered for high color contrast, semantic HTML landmarks, and screen-reader compatibility.",
  },
  {
    num: "02",
    title: "Keyboard & Focus Accessibility",
    body: "Interactive menus, forms, dialogs, and navigation controls support full keyboard operation with visible focus indicators and minimum 44px touch targets on mobile.",
  },
  {
    num: "03",
    title: "Accessibility Feedback",
    body: `If you encounter any accessibility barrier, contact ${COMPANY.supportEmail} or ${COMPANY.phone} and our engineering team will prioritize remediation.`,
  },
];

export default function AccessibilityPage() {
  return (
    <PageShell>
      <JsonLd
        data={breadcrumb([
          { name: "Home", path: "/" },
          { name: "Accessibility", path: "/accessibility" },
        ])}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-36 pb-20 space-y-8">
        <BackButton fallbackHref="/" label="Back to Home" inline />
        <header className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E7F3FF] border border-[#1565C0]/20 text-[#1565C0] text-xs font-bold uppercase tracking-wider">
            <Eye className="w-4 h-4" />
            <span>WCAG 2.2 AA · Updated {LEGAL_LAST_UPDATED}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#121826] tracking-tight">
            Accessibility Statement
          </h1>
          <p className="text-sm sm:text-base text-[#52677C] leading-relaxed">
            Our commitment to inclusive, high-contrast, keyboard-accessible engineering across {COMPANY.legalName}.
          </p>
        </header>

        <div className="space-y-4">
          {ITEMS.map((c) => (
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
