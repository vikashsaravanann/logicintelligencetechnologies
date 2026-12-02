import type { Metadata } from "next";
import PageShell from "@/components/layout/page-shell";
import BackButton from "@/components/navigation/back-button";
import { ShieldCheck, FileCheck2, Lock } from "lucide-react";
import AgreementHashVerifier from "./verify-client";

export const metadata: Metadata = {
  title: "Digital Agreement Verification | Logic Intelligence Technologies",
  description:
    "Verify the canonical SHA-256 cryptographic digest of any digitally executed Logic Intelligence Technologies agreement under Section 10A IT Act 2000.",
  alternates: { canonical: "/verify" },
};

export default function VerifyAgreementPage() {
  return (
    <PageShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-36 pb-20 space-y-8">
        <BackButton fallbackHref="/" label="Back to Home" inline />

        <div className="max-w-3xl mx-auto text-center flex flex-col items-center gap-4 pb-6 border-b border-[#DFE7EF]">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            Cryptographic Contract Integrity
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#121826] tracking-tight leading-[1.08]">
            Digital Agreement Verification Portal
          </h1>
          <p className="text-sm sm:text-base text-[#52677C] leading-relaxed max-w-2xl">
            Every Statement of Work (LIT/01), Commercial Proposal (LIT/02), Onboarding Charter (LIT/03), Technical Specification (LIT/04), Delivery Acceptance (LIT/05), Change Request (LIT/06), and Maintenance SLA (LIT/07) executed digitally on Logic Intelligence Technologies produces an immutable 256-bit canonical SHA-256 audit seal.
          </p>
        </div>

        <AgreementHashVerifier />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#121826]">
              <FileCheck2 className="w-4 h-4 text-[#1565C0]" />
              <span>1. Canonical Payload</span>
            </div>
            <p className="text-xs text-[#52677C] leading-relaxed">
              Reference code, agreement type, effective date, recipient email, and all clauses are serialized deterministically before hashing.
            </p>
          </div>
          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#121826]">
              <Lock className="w-4 h-4 text-[#1565C0]" />
              <span>2. Tamper Evidence</span>
            </div>
            <p className="text-xs text-[#52677C] leading-relaxed">
              Changing even one character in any clause or schedule immediately invalidates the 64-character SHA-256 digest.
            </p>
          </div>
          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#121826]">
              <ShieldCheck className="w-4 h-4 text-[#1565C0]" />
              <span>3. Legal Validity</span>
            </div>
            <p className="text-xs text-[#52677C] leading-relaxed">
              Executed certificates capture signatory name, role, organization, verified email, and UTC timestamp under Section 10A IT Act 2000, ESIGN, and eIDAS.
            </p>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
