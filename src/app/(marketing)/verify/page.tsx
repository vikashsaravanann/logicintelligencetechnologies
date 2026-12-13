import type { Metadata } from "next";
import PageShell from "@/components/layout/page-shell";
import BackButton from "@/components/navigation/back-button";
import { ShieldCheck, FileCheck2, Lock } from "lucide-react";
import AgreementHashVerifier from "./verify-client";

export const metadata: Metadata = {
  title: "Digital Agreement Verification | Logic Intelligence Technologies",
  description:
    "Check that an agreement, quotation, invoice or receipt was genuinely issued by Logic Intelligence Technologies.",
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
            Document Verification
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#121826] tracking-tight leading-[1.08]">
            Verify a LIT Document
          </h1>
          <p className="text-sm sm:text-base text-[#52677C] leading-relaxed max-w-2xl">
            Every agreement, quotation, invoice and receipt we issue carries a unique 64-character SHA-256 code. Paste it below to confirm the document is genuine and unchanged.
          </p>
        </div>

        <AgreementHashVerifier />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#121826]">
              <FileCheck2 className="w-4 h-4 text-[#1565C0]" />
              <span>1. A unique code</span>
            </div>
            <p className="text-xs text-[#52677C] leading-relaxed">
              When a document is signed or issued, its full contents are turned into one 64-character code.
            </p>
          </div>
          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#121826]">
              <Lock className="w-4 h-4 text-[#1565C0]" />
              <span>2. Changes show up</span>
            </div>
            <p className="text-xs text-[#52677C] leading-relaxed">
              Editing even one character of the document gives a completely different code.
            </p>
          </div>
          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#121826]">
              <ShieldCheck className="w-4 h-4 text-[#1565C0]" />
              <span>3. Checked against our records</span>
            </div>
            <p className="text-xs text-[#52677C] leading-relaxed">
              Only codes we actually issued verify. Signed agreements record the signatory, organisation and UTC time of signing.
            </p>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
