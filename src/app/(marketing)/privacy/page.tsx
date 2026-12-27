import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { LegalPageHero } from "@/components/legal/LegalPageHero";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";
import { LegalContactCard } from "@/components/legal/LegalContactCard";
import { ProductLegalSection } from "@/components/legal/ProductLegalSection";
import { oneLineText } from "@/lib/brand-name";

export const metadata: Metadata = {
  title: "Privacy Policy — DPDP Act 2023 Compliance | LIT",
  description:
    "How Logic Intelligence Technologies collects, isolates, and protects personal and enterprise data under India's DPDP Act, 2023.",
  alternates: { canonical: "/privacy" },
};

const DATA_INVENTORY = [
  {
    category: "Consultation & Contact Briefs",
    elements: "Full name, work email, phone/WhatsApp number, organization name, project scope, and budget/timeline preferences.",
    purpose: "Responding to engineering inquiries, scheduling architecture consultations, and preparing scoped commercial proposals.",
    retention: "24 months from last active communication or until erasure request.",
  },
  {
    category: "Website Repair",
    elements: "Website address, description of the fault, pictures and short recordings that you send, name of the hosting company, the person who looks after the website, your permission with date and time. We never ask for passwords.",
    purpose: "Finding and repairing the reported fault, naming the price, and nothing else. We enter your website only after your permission and with an invitation that you can take back.",
    retention: "Pictures and recordings 90 days, everything else 24 months from last contact or until erasure request.",
  },
  {
    category: "Authenticated Portal Accounts",
    elements: "Verified email address, role assignment (Client / Staff / Admin), session identifiers, MFA metadata, and login audit timestamps.",
    purpose: "Zero-trust authentication, PostgreSQL Row-Level Security (RLS) tenant isolation, and unauthorized access prevention.",
    retention: "Active engagement duration plus 3 years of security audit logs.",
  },
  {
    category: "Digital Agreements & Checklists",
    elements: "40-point discovery responses, technical specification sign-offs, authorized signatory name, designation, timestamp, IP address, and SHA-256 tamper digests.",
    purpose: "Legally binding electronic execution under Section 10A of the Information Technology Act, 2000 and milestone verification.",
    retention: "7 years statutory commercial & contract archival.",
  },
  {
    category: "Omnichannel AI & Voice Workloads",
    elements: "WhatsApp, Instagram, Messenger, Discord, Telegram, and WebRTC/SIP voice payloads processed for contracted bots and voice agents.",
    purpose: "Real-time intent routing, spam and abuse protection, and automated support execution. Never used to train shared external models.",
    retention: "RAM-only volatile processing for audio streams; tenant-isolated retention per client SLA.",
  },
  {
    category: "Logic Super Intelligence Conversations & Settings",
    elements: "Your chat messages and replies, conversation titles, Logic Super Intelligence preferences (language, custom instructions, capabilities), daily message counts, and, if you add one, your own AI provider key stored encrypted (AES-256-GCM).",
    purpose: "Providing Logic Super Intelligence, showing your chat history, applying your preferences and daily limits. Used to train LIT's own Logic models only if you turn on \"Use my chats to improve Logic Super Intelligence\" (off by default), and only chats sent after you turn it on, with emails, phone numbers, ID numbers and keys removed first. Never shared with or used to train third-party AI models.",
    retention: "Until you delete them in Settings or close your account; erased within 30 days of a deletion request. Usage counts: 13 months.",
  },
  {
    category: "Billing, Invoices & Online Payments",
    elements: "Order references, invoice numbers, GST breakdowns, online payment order and transaction IDs, payment method type, payer name and payment timestamps. Card numbers, UPI PINs and bank credentials are entered strictly over encrypted checkout sessions and never reach or stay on LIT systems.",
    purpose: "Confirming online payments for Logic Intelligence Technologies, issuing invoices and receipts, refunds, and Indian statutory tax accounting.",
    retention: "8 years under Indian GST and Income Tax record-keeping rules.",
  },
  {
    category: "Security & Rate-Limit Telemetry",
    elements: "Anonymized/hashed client IP addresses, request rate counters, browser user-agent, and error diagnostics.",
    purpose: "DDoS mitigation, brute-force protection, API rate limiting, and platform reliability.",
    retention: "Rolling 30–90 day security window.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <PageShell>
      <LegalPageHero
        eyebrow="Legal & Privacy Governance"
        title="Privacy Policy"
        description="Transparent, lawful, opt-in-only training data stewardship under the Digital Personal Data Protection Act, 2023 (DPDP Act) and the Information Technology Act, 2000."
      />

      <section className="py-14 sm:py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8 text-[#334155]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE7EF] pb-4">
            <span className="text-sm font-medium text-[#52677C]">
              Effective Date: {LEGAL_LAST_UPDATED}
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              DPDP Act 2023 Compliant · Opt-in Training Only
            </span>
          </div>

          <p className="text-base leading-relaxed">
            <strong>{COMPANY.nameOnOneLine}</strong> (&ldquo;LIT&rdquo;, headquartered at {COMPANY.address}) operates{" "}
            <span className="font-mono text-xs text-[#121826]">{COMPANY.websiteUrl}</span>, our client/staff/admin
            delivery portals, Health Care clinical software, Logic Voice conversational telephony, Groundline visual
            biometrics, and omnichannel AI agents. We process personal and enterprise data strictly in compliance with
            the <strong>Digital Personal Data Protection Act, 2023 (&ldquo;DPDP Act&rdquo;)</strong>, the{" "}
            <strong>Information Technology Act, 2000</strong>, and applicable Indian data security rules.
          </p>

          {/* Institutional Roles */}
          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="text-lg font-bold text-[#121826]">
              1. Institutional Roles Under the DPDP Act, 2023
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs leading-relaxed">
              <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
                <span className="font-bold text-[#121826] block text-sm">Data Fiduciary (Direct Operations)</span>
                <p className="mt-1 font-semibold text-[#1565C0]">{COMPANY.nameOnOneLine}</p>
                <p className="mt-1 text-[#475569]">
                  Determines the lawful purposes and means of processing for website inquiries, consultation bookings,
                  commercial quotations, invoicing, and authenticated portal administration.
                </p>
              </div>
              <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
                <span className="font-bold text-[#121826] block text-sm">Data Processor (Client Deployments)</span>
                <p className="mt-1 font-semibold text-[#1565C0]">Enterprise &amp; SaaS Workspaces</p>
                <p className="mt-1 text-[#475569]">
                  When deploying Health Care, Logic Voice, Groundline, or custom omnichannel AI agents for a Client,
                  the Client remains the Data Fiduciary and LIT processes payload data strictly under the{" "}
                  <Link href="/dpa" className="text-[#1565C0] underline font-medium">Data Processing Addendum (DPA)</Link>.
                </p>
              </div>
            </div>
          </div>

          {/* Core Data Principles */}
          <div className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#121826]">2. Our Core Data Protection Principles</h2>
            <ul className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
              <li className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-[#DFE7EF]">
                <strong className="block text-[#121826] text-sm mb-1">Purpose Limitation</strong>
                Personal data is collected solely for explicit engineering delivery, contract execution, support, and
                statutory compliance — never sold or brokered to third-party advertisers.
              </li>
              <li className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-[#DFE7EF]">
                <strong className="block text-[#121826] text-sm mb-1">Opt-in AI Training Only</strong>
                Client prompts, uploaded technical documents, voice streams, and messaging agent payloads are never
                used to train shared third-party foundation models. Logic Super Intelligence chats help train LIT's own Logic models only when you opt in, and you can opt out at any time in Settings.
              </li>
              <li className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-[#DFE7EF]">
                <strong className="block text-[#121826] text-sm mb-1">Tenant RLS Isolation</strong>
                Every database record is protected by TLS 1.3 in transit, AES-256 at rest, and PostgreSQL Row-Level
                Security (RLS) enforcing strict per-client boundaries.
              </li>
            </ul>
          </div>

          {/* Data Inventory Table */}
          <div className="flex flex-col gap-3">
            <h2 className="text-xl font-bold tracking-tight text-[#121826]">
              3. Itemized Data Inventory &amp; Retention Schedule (DPDP Section 5)
            </h2>
            <div className="overflow-x-auto rounded-3xl border border-[#DFE7EF] bg-white shadow-xs">
              <table className="stack-table w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] font-semibold text-[#121826] border-b border-[#DFE7EF]">
                  <tr>
                    <th className="p-4">Category</th>
                    <th className="p-4">Data Elements Processed</th>
                    <th className="p-4">Lawful Purpose &amp; Scope</th>
                    <th className="p-4">Retention</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFE7EF]">
                  {DATA_INVENTORY.map((row) => (
                    <tr key={row.category}>
                      <td data-label="Category" className="p-4 font-bold text-[#121826] align-top">{row.category}</td>
                      <td data-label="Data processed" className="p-4 align-top">{row.elements}</td>
                      <td data-label="Lawful purpose" className="p-4 align-top">{oneLineText(row.purpose)}</td>
                      <td data-label="Retention" className="p-4 align-top font-mono text-[11px] text-[#52677C]">{row.retention}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sub-processors & International Transfers */}
          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-3">
            <h2 className="text-lg font-bold text-[#121826]">
              4. Infrastructure Sub-Processors &amp; Cross-Border Safeguards
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              LIT hosts application workloads on <strong>Vercel</strong> (global edge compute) and persists relational
              data on <strong>Supabase</strong> (managed PostgreSQL with RLS and encrypted object storage). Online payments
              are processed through <strong>RBI-authorised payment gateway infrastructure</strong> integrated by Logic&nbsp;Intelligence&nbsp;Technologies; it receives
              your name, email, phone and the order amount to complete the payment. Emails are sent through{" "}
              <strong>Zoho Mail</strong> over authenticated SMTP with DKIM. Any cross-border processing adheres to DPDP Act 2023 statutory restrictions and contractual
              confidentiality bindings.
            </p>
          </div>

          {/* Data Principal Rights & Grievance Officer */}
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[#121826]">Children and people under 18</h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              Our accounts are for people aged 18 or older. A person under 18 may use them only when a parent or guardian agrees.
              We do not track children, watch their behaviour or show them targeted advertising. If you believe that a child gave us
              personal data without this agreement, write to {COMPANY.supportEmail} and we will delete it.
            </p>
          </div>

          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-4">
            <h2 className="text-lg font-bold text-[#121826]">
              5. Your Statutory Rights &amp; Grievance Redressal Officer
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed">
              Under Sections 11–14 of the DPDP Act, 2023, you hold the right to: (a) obtain a summary of personal data
              processed, (b) request correction, completion, or updating of inaccurate data, (c) withdraw consent or
              request permanent erasure where statutory retention does not apply, and (d) nominate a representative in
              the event of incapacity.
            </p>
            <div className="grid gap-4 sm:grid-cols-2 text-xs bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0] p-4">
              <div>
                <span className="font-bold text-[#121826] block">Grievance &amp; Privacy Desk</span>
                <p className="mt-1 text-[#475569]">
                  Email:{" "}
                  <a href={`mailto:${COMPANY.supportEmail}`} className="text-[#1565C0] font-semibold underline">
                    {COMPANY.supportEmail}
                  </a>{" "}
                  or{" "}
                  <a href={`mailto:${COMPANY.email}`} className="text-[#1565C0] font-semibold underline">
                    {COMPANY.email}
                  </a>
                  {" "}· Phone / WhatsApp: <a href="tel:+917550067712" className="text-[#1565C0] font-semibold underline">+91 75500 67712</a>
                </p>
                <p className="mt-1 text-[#475569]">Phone / WhatsApp: {COMPANY.phone}</p>
              </div>
              <div>
                <span className="font-bold text-[#121826] block">Response SLA</span>
                <p className="mt-1 text-[#475569]">
                  Verified privacy and erasure requests are acknowledged within <strong>24 business hours</strong> and
                  resolved within <strong>7–15 business days</strong> in accordance with DPDP timelines.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#52677C]">
              Related governance:{" "}
              <Link href="/dpa" className="text-[#1565C0] font-semibold underline">Data Processing Addendum</Link> ·{" "}
              <Link href="/cookie-policy" className="text-[#1565C0] font-semibold underline">Cookie Policy</Link> ·{" "}
              <Link href="/security" className="text-[#1565C0] font-semibold underline">Security Architecture</Link>
            </div>
            <Link
              href="/contact"
              className="rounded-xl bg-[#121826] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E293B] transition-colors"
            >
              Contact Privacy Desk
            </Link>
          </div>
          <ProductLegalSection
            title="Our products: Groundline, Logic Voice and Logic Super Intelligence"
            intro="These products are part of this website and are covered by this policy. The points below explain the extra data each one handles."
            items={[
              { product: "Groundline", href: "/groundline", text: <>The camera starts only when you press Start camera. An image you capture or upload is sent to our server only when you press Analyze, is passed to a vision AI model to answer your typed objective, and is not stored by Groundline after the response is returned. Do not include faces, documents or other personal information you do not want analysed.</> },
              { product: "Logic Voice", href: "/logicvoice", text: <>Speech is transcribed and the audio is not kept as a recording. Transcripts, approvals and action logs are stored in your own account, separated from every other account, and you can export or delete them. Credentials for connected tools are encrypted with AES-256-GCM.</> },
              { product: "Logic Super Intelligence", href: "/logic/new", text: <>When you are signed in, your conversations, your Logic Super Intelligence settings and a daily message count are stored in your account. You can turn off chat history, export your data or delete all chats in Settings › Privacy. If you add your own AI provider key, it is stored encrypted and is used only to send your own messages to that provider. We use your chats to train LIT's own Logic models only if you turn on “Use my chats to improve Logic Super Intelligence” in Settings (off by default); personal details are removed first, and turning it off removes your chats from future training data. We never share them to train third-party AI models. See <Link href="/ai-transparency" className="font-semibold text-[#1565C0] hover:underline">AI Transparency</Link> and <Link href="/data-retention" className="font-semibold text-[#1565C0] hover:underline">Data Retention</Link>.</> },
            ]}
          />
          <LegalContactCard />
        </div>
      </section>
    </PageShell>
  );
}
