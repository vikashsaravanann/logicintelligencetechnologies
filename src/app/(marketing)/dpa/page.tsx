import type { Metadata } from "next";
import PageShell from "@/components/layout/page-shell";
import BackButton from "@/components/navigation/back-button";
import { COMPANY } from "@/config/company";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Data Processing Addendum (DPA) | Logic Intelligence Technologies",
  description:
    "Standard B2B Data Processing Addendum under the Digital Personal Data Protection (DPDP) Act, 2023 and GDPR Article 28.",
  alternates: { canonical: "/dpa" },
};

const SECTIONS = [
  {
    num: "01",
    title: "Roles: Data Fiduciary & Data Processor",
    body: `When ${COMPANY.legalName} ("Processor") processes personal data uploaded by or collected on behalf of an enterprise client ("Data Fiduciary" / "Controller"), Processor acts strictly on documented client instructions for website engineering, SaaS hosting, or omnichannel AI agent delivery.`,
  },
  {
    num: "02",
    title: "Zero-Training AI Isolation & Purpose Limitation",
    body: "Client prompts, documents, voice streams, and end-user chat transcripts are never used to train or fine-tune shared foundation models. Processing is isolated per tenant using PostgreSQL Row-Level Security (RLS) and volatile-RAM execution.",
  },
  {
    num: "03",
    title: "Security Safeguards & Sub-Processors",
    body: "Processor enforces TLS 1.3 encryption in transit, AES-256 encryption at rest, KMS-managed secrets, and least-privilege RBAC. Vetted infrastructure sub-processors include Vercel (edge compute) and Supabase (managed PostgreSQL).",
  },
  {
    num: "04",
    title: "72-Hour Data Breach Notification",
    body: `In the event of a confirmed personal data breach affecting client-controlled records, ${COMPANY.legalName} notifies the Data Fiduciary without undue delay and within 72 hours, providing remediation scope and forensic context to support statutory reporting.`,
  },
  {
    num: "05",
    title: "Post-Termination Deletion & Return",
    body: "Upon termination or expiration of an engagement, Processor securely purges or returns all client-owned databases, vectors, and API credentials within 30 calendar days unless retention is mandated by applicable Indian law.",
  },
];

export default function DataProcessingAddendumPage() {
  return (
    <PageShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-36 pb-20 space-y-8">
        <BackButton fallbackHref="/" label="Back to Home" inline />

        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E7F3FF] border border-[#1565C0]/20 text-[#1565C0] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            <span>DPDP Act 2023 · GDPR Art. 28</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#121826] tracking-tight">
            Data Processing Addendum (DPA)
          </h1>
          <p className="text-sm sm:text-base text-[#52677C] leading-relaxed">
            Governs personal data processing, sub-processor transparency, AI isolation, and breach notification between {COMPANY.legalName} and enterprise clients.
          </p>
        </div>

        <div className="space-y-4">
          {SECTIONS.map((s) => (
            <section
              key={s.num}
              className="rounded-2xl border border-[#DFE7EF] bg-white p-6 shadow-xs space-y-2"
            >
              <h2 className="text-base font-bold text-[#121826]">
                {s.num}. {s.title}
              </h2>
              <p className="text-sm text-[#334155] leading-relaxed">{s.body}</p>
            </section>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
