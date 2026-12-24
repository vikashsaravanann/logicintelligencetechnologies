"use client";

import React, { useState } from "react";
import { DigitalAgreementWorkspace, DigitalAgreementAuditCertificate } from "@/components/agreements/DigitalAgreementWorkspace";
import type { AgreementClauseSection } from "@/lib/agreements/agreement-catalog";
import { COMPANY } from "@/config/company";

interface ClientAgreementSignViewProps {
  token: string;
  referenceCode: string;
  agreementType: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  effectiveDate: string;
  recipientName: string;
  recipientEmail: string;
  recipientOrg: string;
  recipientRole: string;
  clauses: AgreementClauseSection[];
  existingCertificate: DigitalAgreementAuditCertificate | null;
  currentUserEmail: string | null;
  loginHref: string;
}

export default function ClientAgreementSignView(props: ClientAgreementSignViewProps) {
  const [cert, setCert] = useState<DigitalAgreementAuditCertificate | null>(props.existingCertificate);
  const [error, setError] = useState<string | null>(null);

  async function handleExecute(submittedCert: DigitalAgreementAuditCertificate, acceptedClauseIds: string[]) {
    setError(null);
    const res = await fetch(`/api/agreements/${props.token}/sign`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        signedName: submittedCert.signedName,
        signedRole: submittedCert.signedRole,
        signedOrg: submittedCert.signedOrg,
        consentCaptured: true,
        acceptedClauseIds,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      setError(data.error || "Unable to record digital signature. Please try again.");
      return;
    }
    setCert({
      ...submittedCert,
      signedAtUtc: data.agreement?.signed_at_utc || submittedCert.signedAtUtc,
      documentHashSha256: data.agreement?.sha256_hash || submittedCert.documentHashSha256,
    });
  }

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#121826] py-10 px-4 sm:px-6 overflow-x-clip print:min-h-0 print:bg-white print:p-0">
      <div className="max-w-4xl mx-auto">
        {/* Centered Circular Logo + Official Page Header (Zero V1.0 / Zero Download PDF clutter) */}
        <header className="text-center flex flex-col items-center gap-3 pb-8 mb-8 border-b border-[#DFE7EF] print:pb-4 print:mb-4">
          <img
            src="/images/logos/circular/lit-company-uploaded.png"
            alt={COMPANY.legalName}
            width={56}
            height={56}
            className="w-14 h-14 rounded-full object-cover border border-[#DFE7EF] bg-white shadow-xs"
          />
          <span className="text-xs font-bold tracking-[0.14em] uppercase text-[#0B2545]">
            {COMPANY.legalName}
          </span>
          <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.18em] uppercase text-[#1565C0]">
            <span aria-hidden="true" className="h-px w-6 bg-[#1565C0]/60" />
            <span>Official Page · Digital Agreement</span>
            <span aria-hidden="true" className="h-px w-6 bg-[#1565C0]/60" />
          </span>
        </header>

        {error && (
          <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <DigitalAgreementWorkspace
          referenceCode={props.referenceCode}
          agreementType={props.agreementType}
          eyebrow={props.eyebrow}
          title={props.title}
          subtitle={props.subtitle}
          effectiveDate={props.effectiveDate}
          issuerName={COMPANY.legalName}
          recipientName={props.recipientName}
          recipientEmail={props.recipientEmail}
          recipientOrg={props.recipientOrg}
          recipientRole={props.recipientRole}
          clauses={props.clauses}
          existingCertificate={cert}
          requiresSignature={true}
          onExecuteAgreement={handleExecute}
          currentUserEmail={props.currentUserEmail}
          loginHref={props.loginHref}
          pdfHref={`/api/agreements/${props.token}/pdf`}
        />
      </div>
    </main>
  );
}
