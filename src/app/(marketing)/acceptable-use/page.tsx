import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { LegalPageHero } from "@/components/legal/LegalPageHero";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";
import { LegalContactCard } from "@/components/legal/LegalContactCard";
import { ProductLegalSection } from "@/components/legal/ProductLegalSection";

export const metadata: Metadata = {
  title: "Acceptable Use Policy | Logic Intelligence Technologies",
  description:
    "Permitted and prohibited uses of Logic Intelligence Technologies SaaS products, omnichannel messaging bots, Logic Super Intelligence, and APIs.",
  alternates: { canonical: "/acceptable-use" },
};

export default function AcceptableUsePolicyPage() {
  return (
    <PageShell>
      <LegalPageHero
        eyebrow="Platform Safety & Compliance"
        title="Acceptable Use Policy"
        description="Zero-tolerance boundaries against spam, synthetic voice impersonation, unauthorized scraping, and API abuse."
      />

      <section className="py-14 sm:py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8 text-[#334155]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE7EF] pb-4">
            <span className="text-sm font-medium text-[#52677C]">
              Effective Date: {LEGAL_LAST_UPDATED}
            </span>
            <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800 ring-1 ring-rose-200">
              Mandatory Platform Conduct
            </span>
          </div>

          <p className="text-base leading-relaxed">
            This Acceptable Use Policy (&ldquo;AUP&rdquo;) applies to every user, client, developer, and organization
            accessing <strong>{COMPANY.nameOnOneLine}</strong> (&ldquo;LIT&rdquo;) portals, APIs, Health Care workspaces,
            Logic Voice telephony, Groundline, Logic Super Intelligence, and omnichannel messaging integrations.
          </p>

          <div className="rounded-3xl border border-rose-200 bg-rose-50/40 p-6 sm:p-8 space-y-3">
            <h2 className="text-lg font-bold text-rose-950">1. Strictly Prohibited Activities</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-xs sm:text-sm leading-relaxed text-rose-900">
              <li>
                <strong>Unsolicited Messaging &amp; Spam:</strong> Operating WhatsApp, Instagram, Messenger, Discord, or
                Telegram agents for unsolicited bulk spam, phishing, or deceptive marketing in violation of platform
                policies and TRAI/DPDP rules.
              </li>
              <li>
                <strong>Voice Cloning &amp; Fraud:</strong> Using Logic Voice or any LIT endpoint to impersonate
                individuals, or forge someone's voice.
              </li>
              <li>
                <strong>Unauthorized Scraping &amp; Rate-Limit Bypass:</strong> Automated scraping, credential stuffing,
                vulnerability probing without written authorization, or circumventing API rate limits.
              </li>
              <li>
                <strong>Unlawful or Harmful Workloads:</strong> Processing illegal content, malware distribution, or
                unlicensed clinical prescribing without qualified human oversight.
              </li>
            </ul>
          </div>

          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-2">
            <h2 className="text-lg font-bold text-[#121826]">2. Enforcement &amp; Incident Reporting</h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              LIT reserves the right to immediately rate-limit, suspend, or terminate API keys and workspaces found in
              violation of this AUP, and to report statutory violations under the Information Technology Act, 2000. To
              report suspected abuse, email{" "}
              <a href={`mailto:${COMPANY.supportEmail}`} className="text-[#1565C0] font-semibold underline">
                {COMPANY.supportEmail}
              </a>.
            </p>
          </div>

          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#52677C]">
              Governed alongside our{" "}
              <Link href="/terms" className="text-[#1565C0] font-semibold underline">Terms of Service</Link> and{" "}
              <Link href="/security" className="text-[#1565C0] font-semibold underline">Security Policy</Link>.
            </div>
            <Link
              href="/contact"
              className="rounded-xl bg-[#121826] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E293B] transition-colors"
            >
              Report Abuse / Contact Desk
            </Link>
          </div>
          <ProductLegalSection
            title="Acceptable use of our AI products"
            items={[
              { product: "Groundline", href: "/groundline", text: <>Do not upload images of other people without their consent, identity documents, payment cards or medical records. Groundline refuses medical and electrical-repair requests by design; do not try to work around this.</> },
              { product: "Logic Voice", href: "/logicvoice", text: <>Do not record people without their knowledge, and do not use approval shortcuts to run actions you have not read.</> },
              { product: "Logic Super Intelligence", href: "/logic/new", text: <>Do not use Logic Super Intelligence to create malware, spam, harassment, impersonation or content that breaks Indian law; do not try to extract system prompts or bypass limits; do not share another person&apos;s personal data without a lawful reason; and do not resell access. Automated or scripted use needs our written permission.</> },
            ]}
          />
          <LegalContactCard />
        </div>
      </section>
    </PageShell>
  );
}
