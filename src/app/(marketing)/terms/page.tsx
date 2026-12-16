import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { LegalPageHero } from "@/components/legal/LegalPageHero";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";
import { LegalContactCard } from "@/components/legal/LegalContactCard";
import { ProductLegalSection } from "@/components/legal/ProductLegalSection";

export const metadata: Metadata = {
  title: "Terms of Service | Logic Intelligence Technologies",
  description:
    "Terms for LIT projects: starting prices, ₹49 consultations, online payments with Logic Intelligence Technologies, e-contracts under the IT Act 2000, and IP that passes to you at handover.",
  alternates: { canonical: "/terms" },
};

export default function TermsOfServicePage() {
  return (
    <PageShell>
      <LegalPageHero
        eyebrow="Legal & Commercial Governance"
        title="Terms of Service"
        description="Contractual terms, Section 10A electronic contract execution, intellectual property ownership, and service-level governance."
      />

      <section className="py-14 sm:py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8 text-[#334155]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE7EF] pb-4">
            <span className="text-sm font-medium text-[#52677C]">
              Effective Date: {LEGAL_LAST_UPDATED}
            </span>
            <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1565C0] ring-1 ring-[#BFDBFE]">
              Binding Electronic Agreement · Indian Contract Act 1872
            </span>
          </div>

          <p className="text-base leading-relaxed">
            These Terms of Service (&ldquo;Terms&rdquo;) constitute a legally binding agreement between you
            (&ldquo;Client&rdquo;, &ldquo;User&rdquo;, or &ldquo;Organization&rdquo;) and{" "}
            <strong>{COMPANY.legalName}</strong> (&ldquo;LIT&rdquo;, {COMPANY.address}), governing your access to{" "}
            <span className="font-mono text-xs text-[#121826]">{COMPANY.websiteUrl}</span>, our client/staff portals,
            custom engineering engagements, AI SaaS products (Health Care, Logic Voice, Groundline), and omnichannel
            messaging agents.
          </p>

          {/* Section 1 */}
          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-2">
            <h2 className="text-lg font-bold text-[#121826]">
              1. Electronic Contract Execution (Section 10A, IT Act 2000)
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              Pursuant to Section 10A of the Information Technology Act, 2000 and the Indian Contract Act, 1872,
              electronic proposals, commercial quotations, Statements of Work (SOW), Technical Specifications, Change
              Requests, and Delivery Acceptances executed through our authenticated portal are legally valid and
              enforceable. Each executed agreement records the signatory&apos;s verified identity, UTC timestamp, IP
              metadata, and canonical <strong>SHA-256 tamper digest</strong> verifiable at{" "}
              <Link href="/verify" className="text-[#1565C0] font-semibold underline">/verify</Link>.
            </p>
          </div>

          {/* Section 2 */}
          <div className="space-y-2">
            <h2 className="text-xl font-bold tracking-tight text-[#121826]">
              2. Scope of Engineering, SaaS &amp; Omnichannel AI Services
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-xs sm:text-sm leading-relaxed">
              <li>
                <strong>Custom Software &amp; Web Platforms:</strong> Full-stack Next.js, React, PostgreSQL, and cloud
                deployments scoped by milestone within the client engagement portal.
              </li>
              <li>
                <strong>Omnichannel AI Agents:</strong> Automated AI customer operations, lead qualification, and
                workflow bots across WhatsApp, Instagram, Facebook Messenger, Discord, and Telegram.
              </li>
              <li>
                <strong>Flagship Platforms:</strong> Health Care hospital management OS, Logic Voice voice-first
                assistant, and Groundline vision-to-action assistance.
              </li>
            </ul>
          </div>

          {/* Section 3 */}
          <div className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 sm:p-8 space-y-4">
            <h2 className="text-lg font-bold text-[#121826]">3. Dual-Track Intellectual Property Ownership</h2>
            <div className="grid gap-4 sm:grid-cols-2 text-xs leading-relaxed">
              <div className="rounded-2xl border border-[#DFE7EF] bg-white p-4">
                <strong className="block text-[#121826] text-sm mb-1">Client Custom Deliverables</strong>
                Copyright and deployment rights in the custom work you commission pass to you at final handover,
                once the final invoice is paid in full. Until then LIT grants you a licence to use delivered work for
                review and testing. You always keep full ownership of your business data, knowledge bases and prompts.
              </div>
              <div className="rounded-2xl border border-[#DFE7EF] bg-white p-4">
                <strong className="block text-[#121826] text-sm mb-1">LIT Pre-Existing Frameworks</strong>
                LIT retains exclusive intellectual property in its reusable engineering accelerators, proprietary SaaS
                engines (Health Care, Logic Voice, Groundline), internal deployment tooling, and visual marks.
              </div>
            </div>
          </div>

          {/* Section 4 */}
          <div className="space-y-2">
            <h2 className="text-xl font-bold tracking-tight text-[#121826]">
              4. Prices, Payments, Invoicing &amp; Maintenance Plans
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              LIT does not offer free trials, free demos or free prototypes. Published prices are <strong>starting
              prices</strong>; the final price for custom work depends on your requirements and is fixed in your written
              quotation and agreement. A consultation costs <strong>₹49</strong>, paid when you book. All payments are made
              online through <strong>Logic Intelligence Technologies</strong>; LIT never asks for card or UPI PINs and does not store
              card details. An invoice and payment receipt are emailed automatically once payment is confirmed.
              Ongoing maintenance, response times and small improvements are governed by the active{" "}
              <Link href="/maintenance/plans" className="text-[#1565C0] font-semibold underline">Maintenance Plan</Link>{" "}
              and{" "}
              <Link href="/refund-policy" className="text-[#1565C0] font-semibold underline">Refund Policy</Link>.
            </p>
          </div>

          {/* Section 5 */}
          <div className="space-y-2">
            <h2 className="text-xl font-bold tracking-tight text-[#121826]">
              5. AI Output Boundaries &amp; Client Verification Duty
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              Generative AI assistants, voice bots, and RAG pipelines are engineered with deterministic safety gates
              and grounding controls. However, probabilistic AI outputs are assistive tools; Clients remain solely
              responsible for final clinical, legal, financial, or regulatory review prior to acting on automated
              recommendations.
            </p>
          </div>

          {/* Section 6: Anti-Scraping */}
          <div className="rounded-3xl border border-rose-200 bg-rose-50/50 p-6 sm:p-8 space-y-2">
            <h2 className="text-lg font-bold text-rose-950">
              6. Strict Anti-Scraping, Reverse Engineering &amp; Abuse Prohibition
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-rose-900">
              Automated scraping, credential stuffing, unauthorized API stress testing, reverse engineering of proprietary
              LIT models or products, or bypassing rate limits on any LIT portal is strictly prohibited under
              Sections 43 and 66 of the Information Technology Act, 2000 and our{" "}
              <Link href="/acceptable-use" className="underline font-semibold">Acceptable Use Policy</Link>.
            </p>
          </div>

          {/* Section 7 */}
          <div className="space-y-2">
            <h2 className="text-xl font-bold tracking-tight text-[#121826]">
              7. Limitation of Liability &amp; Governing Jurisdiction
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              To the maximum extent permitted by law, LIT&apos;s aggregate cumulative liability under any engagement is
              capped at the total fees actually paid by the Client to LIT during the preceding 6 months for the relevant
              deliverable. These Terms are governed by the laws of the Republic of India, with exclusive jurisdiction
              vested in the courts of <strong>Coimbatore, Tamil Nadu</strong>.
            </p>
          </div>

          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#52677C]">
              Verify executed agreements anytime via our{" "}
              <Link href="/verify" className="text-[#1565C0] font-semibold underline">
                Digital Agreement Verification Portal
              </Link>.
            </div>
            <Link
              href="/contact"
              className="rounded-xl bg-[#121826] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E293B] transition-colors"
            >
              Contact Legal &amp; Compliance
            </Link>
          </div>
          <ProductLegalSection
            title="Product terms: Groundline, Logic Voice and Logic Super Intelligence"
            items={[
              { product: "Groundline", href: "/groundline", text: <>Groundline Studio is provided as a demonstration of human-guided visual AI. Results can be wrong or incomplete; check every field against the image before you rely on it. Groundline does not make purchases, submit forms or take actions on other websites. Use only images you have the right to share.</> },
              { product: "Logic Voice", href: "/logicvoice", text: <>Logic Voice is delivered as a configured product for your organisation under a separate project agreement. Actions that change data require your approval; you are responsible for the actions you approve.</> },
              { product: "Logic Super Intelligence", href: "/logic/new", text: <>Logic Super Intelligence is included with your LIT account up to a daily message limit, which we may change. AI output may be inaccurate and is not professional, legal, medical or financial advice. If you use your own provider API key, you remain responsible for that provider&apos;s terms and charges. We may suspend access for misuse under our <Link href="/acceptable-use" className="font-semibold text-[#1565C0] hover:underline">Acceptable Use Policy</Link>.</> },
            ]}
          />
          <LegalContactCard />
        </div>
      </section>
    </PageShell>
  );
}
