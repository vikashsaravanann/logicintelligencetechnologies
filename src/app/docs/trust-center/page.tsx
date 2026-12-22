import type { Metadata } from "next";
import Link from "next/link";
import { DocsShell } from "@/app/docs/components/DocsShell";

export const metadata: Metadata = {
  alternates: { canonical: "/docs/trust-center" },
  title: "Trust Center | Developer Docs | Logic Intelligence Technologies",
  description: "DPDP Act 2023 data handling, zero training on API payloads, salted SHA-256 keys, and fail-closed RLS posture.",
};

export default function DocsTrustCenterPage() {
  return (
    <DocsShell
      eyebrow="Security & Governance"
      title="LIT Trust Center"
      subtitle="Logic Intelligence Technologies (MSME UDYAM-TN-03-0345274) aligns API key storage, tenant isolation, and billing ledgers with India's DPDP Act 2023."
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 text-sm text-slate-700">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-[#0D1B3E]">Zero Model Training on API Payloads</h2>
            <p className="mt-1 text-xs text-slate-600">Requests sent with lsi_live_ keys or OAuth 2.1 tokens are excluded from model training and default prompt-body logging.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-[#0D1B3E]">Honest Provider &amp; Compliance Framing</h2>
            <p className="mt-1 text-xs text-slate-600">Inference runs on LIT&apos;s managed infrastructure behind our gateway; LIT does not claim third-party certifications we do not hold.</p>
          </div>
        </div>
        <Link href="/security" className="inline-block text-xs font-semibold text-[#0B94DE] hover:underline">
          Read full Security Overview →
        </Link>
      </div>
    </DocsShell>
  );
}
