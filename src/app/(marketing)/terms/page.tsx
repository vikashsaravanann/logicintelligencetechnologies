import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { BackButton } from "@/components/navigation/back-button";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb } from "@/lib/seo/schema";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";
import { Scale } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service | Logic Intelligence Technologies",
  description:
    "Terms governing custom software engineering, SaaS products, omnichannel AI chatbots, IP ownership, and milestone delivery at Logic Intelligence Technologies.",
  alternates: { canonical: "/terms" },
};

const SECTIONS = [
  {
    num: "01",
    title: "Scope of Engineering & SaaS Services",
    body: `${COMPANY.legalName} provides custom website engineering, AI SaaS products (LIT Healthcare, Logic Voice, Voice Shield), CRM/SEO automation, and omnichannel messaging bots (WhatsApp, Instagram, Messenger, Discord, Telegram) governed by project-specific digital Statements of Work.`,
  },
  {
    num: "02",
    title: "Electronic Execution & Binding Contracts",
    body: "Digital proposals, Statements of Work, Technical Specifications, Change Requests, and Delivery Acceptances executed through our authenticated portal carry canonical SHA-256 tamper digests valid under Section 10A of the Information Technology Act, 2000.",
  },
  {
    num: "03",
    title: "Intellectual Property & Output Ownership",
    body: "Upon full settlement of applicable milestone invoices, custom client-commissioned deliverables transfer cleanly to the Client. Clients retain ownership of their business inputs and prompts; LIT retains ownership of pre-existing reusable frameworks and proprietary platform engines.",
  },
  {
    num: "04",
    title: "AI Output Disclaimers & Human Review",
    body: "Generative AI workflows, voice assistants, and automated chatbots are configured with strict guardrails and RAG grounding, but clients remain responsible for final business, medical, or financial verification before acting on AI-assisted outputs.",
  },
  {
    num: "05",
    title: "Limitation of Liability & Governing Law",
    body: "Aggregate liability under any engagement is capped at fees actually paid by the Client for the applicable scope. These Terms are governed by the laws of India with jurisdiction in Coimbatore, Tamil Nadu.",
  },
];

export default function TermsOfServicePage() {
  return (
    <PageShell>
      <JsonLd
        data={breadcrumb([
          { name: "Home", path: "/" },
          { name: "Terms of Service", path: "/terms" },
        ])}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-36 pb-20 space-y-8">
        <BackButton fallbackHref="/" label="Back to Home" inline />

        <header className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E7F3FF] border border-[#1565C0]/20 text-[#1565C0] text-xs font-bold uppercase tracking-wider">
            <Scale className="w-4 h-4" />
            <span>Binding Governance · Updated {LEGAL_LAST_UPDATED}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#121826] tracking-tight">
            Terms of Service
          </h1>
          <p className="text-sm sm:text-base text-[#52677C] leading-relaxed">
            Contractual terms, electronic execution rules, intellectual property, and service governance for {COMPANY.legalName}.
          </p>
        </header>

        <div className="space-y-4">
          {SECTIONS.map((s) => (
            <section key={s.num} className="rounded-2xl border border-[#DFE7EF] bg-white p-6 shadow-xs space-y-2">
              <h2 className="text-base font-bold text-[#121826]">
                {s.num}. {s.title}
              </h2>
              <p className="text-sm text-[#334155] leading-relaxed">{s.body}</p>
            </section>
          ))}
        </div>

        <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-[#52677C]">
            Verify executed contracts anytime via our <Link href="/verify" className="text-[#1565C0] font-semibold underline">Digital Agreement Verification Portal</Link>.
          </div>
          <Link href="/contact" className="rounded-xl bg-[#121826] px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800">
            Contact Legal &amp; Compliance
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
