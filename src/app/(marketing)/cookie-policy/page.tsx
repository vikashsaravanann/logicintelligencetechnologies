import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { LegalPageHero } from "@/components/legal/LegalPageHero";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";
import { LegalContactCard } from "@/components/legal/LegalContactCard";
import { ProductLegalSection } from "@/components/legal/ProductLegalSection";

export const metadata: Metadata = {
  title: "Cookie Policy | Logic Intelligence Technologies",
  description:
    "How Logic Intelligence Technologies uses strictly necessary session cookies and rate-limit security tokens with zero third-party ad tracking.",
  alternates: { canonical: "/cookie-policy" },
};

const COOKIE_INVENTORY = [
  {
    name: "sb-*-auth-token",
    category: "Strictly Necessary",
    purpose: "Maintains encrypted authenticated sessions for Client, Staff, and Admin portals via Supabase SSR cookies.",
    duration: "Session / Refresh Window",
  },
  {
    name: "lit-consent-state",
    category: "Preference",
    purpose: "Stores your cookie notice acknowledgement so banners do not reappear on subsequent visits.",
    duration: "12 Months",
  },
  {
    name: "Edge Security / CSRF",
    category: "Security",
    purpose: "Protects API POST endpoints, digital contract signing, and checkout flows against CSRF and abuse.",
    duration: "Session",
  },
];

export default function CookiePolicyPage() {
  return (
    <PageShell>
      <LegalPageHero
        eyebrow="Legal & Telemetry Governance"
        title="Cookie Policy"
        description="Minimal, security-first cookie usage with zero third-party ad-network retargeting or cross-site behavioral profiling."
      />

      <section className="py-14 sm:py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8 text-[#334155]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE7EF] pb-4">
            <span className="text-sm font-medium text-[#52677C]">
              Effective Date: {LEGAL_LAST_UPDATED}
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              Zero Ad-Tech Pixels
            </span>
          </div>

          <p className="text-base leading-relaxed">
            <strong>{COMPANY.nameOnOneLine}</strong> (&ldquo;LIT&rdquo;) uses only essential authentication, security, and
            preference cookies required to operate our website, client/staff portals, and digital agreement workspaces.
            We do not deploy third-party advertising trackers, cross-site fingerprinting scripts, or data-broker pixels.
          </p>

          <div className="flex flex-col gap-3">
            <h2 className="text-xl font-bold tracking-tight text-[#121826]">
              1. Cookie &amp; Storage Inventory
            </h2>
            <div className="overflow-x-auto rounded-3xl border border-[#DFE7EF] bg-white shadow-xs">
              <table className="stack-table w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] font-semibold text-[#121826] border-b border-[#DFE7EF]">
                  <tr>
                    <th className="p-4">Cookie / Token</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Purpose</th>
                    <th className="p-4">Retention</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFE7EF]">
                  {COOKIE_INVENTORY.map((c) => (
                    <tr key={c.name}>
                      <td data-label="Cookie / Token" className="p-4 font-mono font-bold text-[#121826]">{c.name}</td>
                      <td data-label="Category" className="p-4">{c.category}</td>
                      <td data-label="Purpose" className="p-4">{c.purpose}</td>
                      <td data-label="Retention" className="p-4 font-mono text-[11px] text-[#52677C]">{c.duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-3">
            <h2 className="text-lg font-bold text-[#121826]">2. Managing Browser Cookies</h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              You may configure your browser to block or clear cookies at any time. Please note that disabling strictly
              necessary authentication cookies will prevent sign-in access to the Client, Staff, Admin and Engagement
              portals, whereas public marketing pages remain fully accessible.
            </p>
          </div>

          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#52677C]">
              Read our full{" "}
              <Link href="/privacy" className="text-[#1565C0] font-semibold underline">Privacy Policy</Link> or{" "}
              <Link href="/dpa" className="text-[#1565C0] font-semibold underline">Data Processing Addendum</Link>.
            </div>
            <Link
              href="/contact"
              className="rounded-xl bg-[#121826] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E293B] transition-colors"
            >
              Contact Privacy Desk
            </Link>
          </div>
          <ProductLegalSection
            title="Storage used by our products"
            intro="These items are stored in your browser only to make the products work. They are not used for advertising."
            items={[
              { product: "Groundline", href: "/groundline", text: <>No cookies. The selected image and results are kept in the page&apos;s memory and are cleared when you leave or reload the page.</> },
              { product: "Logic Voice", href: "/logicvoice", text: <>No product cookies on these information pages beyond the site-wide items listed above.</> },
              { product: "Logic Super Intelligence", href: "/logic/new", text: <>Your sign-in session cookie (from Supabase Auth) and local storage for an unsent message draft and the sidebar open or closed state. Your settings are saved in your account, not in cookies.</> },
            ]}
          />
          <LegalContactCard />
        </div>
      </section>
    </PageShell>
  );
}
