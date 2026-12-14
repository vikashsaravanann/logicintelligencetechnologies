'use client';

import { Loader2 } from "lucide-react";
import { adminButton } from "@/components/portal/ui";
import React, { useState } from 'react';
import type { AgreementClauseSection } from '@/lib/agreements/agreement-catalog';
import { computeAgreementSha256Hex } from '@/lib/agreements/tamper-hash';
import './agreement-print.css';

export interface DigitalAgreementAuditCertificate {
  signedName: string;
  signedRole: string;
  signedOrg: string;
  verifiedEmail: string;
  signedAtUtc: string;
  documentHashSha256: string;
  consentCaptured: boolean;
}

export interface DigitalAgreementWorkspaceProps {
  referenceCode: string;
  agreementType: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  effectiveDate: string;
  issuerName: string;
  recipientName: string;
  recipientEmail: string;
  recipientOrg: string;
  recipientRole?: string;
  clauses: AgreementClauseSection[];
  existingCertificate?: DigitalAgreementAuditCertificate | null;
  requiresSignature?: boolean;
  onExecuteAgreement?: (cert: DigitalAgreementAuditCertificate) => Promise<void> | void;
  className?: string;
}

/**
 * 100% Interactive Digital Web Agreement Workspace
 * - Zero static agreement PDFs: full terms, tables, and checklists live cleanly on the web.
 * - Cryptographic SHA-256 canonical digest + Section 10A IT Act / ESIGN electronic signature.
 * - Native browser Save-as-PDF (@media print) with clean white editorial layout.
 */
export function DigitalAgreementWorkspace({
  referenceCode,
  agreementType,
  eyebrow,
  title,
  subtitle,
  effectiveDate,
  issuerName,
  recipientName,
  recipientEmail,
  recipientOrg,
  recipientRole = 'Authorized Signatory',
  clauses,
  existingCertificate = null,
  requiresSignature = true,
  onExecuteAgreement,
  className = '',
}: DigitalAgreementWorkspaceProps) {
  const [signedName, setSignedName] = useState(recipientName);
  const [signedRole, setSignedRole] = useState(recipientRole);
  const [signedOrg, setSignedOrg] = useState(recipientOrg);
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [certificate, setCertificate] = useState<DigitalAgreementAuditCertificate | null>(
    existingCertificate
  );

  const handleSign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentChecked || !signedName.trim()) return;
    setSubmitting(true);
    try {
      const digest = await computeAgreementSha256Hex({
        referenceCode,
        agreementType,
        effectiveDate,
        recipientEmail,
        clauses,
      });
      const cert: DigitalAgreementAuditCertificate = {
        signedName: signedName.trim(),
        signedRole: signedRole.trim(),
        signedOrg: signedOrg.trim(),
        verifiedEmail: recipientEmail,
        signedAtUtc: new Date().toISOString(),
        documentHashSha256: digest,
        consentCaptured: true,
      };
      if (onExecuteAgreement) {
        await Promise.resolve(onExecuteAgreement(cert));
      }
      setCertificate(cert);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`digital-agreement-sheet max-w-4xl mx-auto space-y-6 ${className}`}>
      <header className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
              <span aria-hidden className="h-px w-5 bg-[#1565C0]/40" />
              {eyebrow}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#121826]">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{subtitle}</p>
            )}
          </div>

          <div className="no-print flex flex-col items-end gap-2">
            {requiresSignature && (
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  certificate
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-slate-50 text-[#121826] border-[#DFE7EF]'
                }`}
              >
                {certificate ? 'Digitally Executed' : 'Awaiting Digital Signature'}
              </span>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-1.5 rounded-full bg-white hover:bg-slate-50 border border-[#DFE7EF] text-xs font-bold text-[#121826] cursor-pointer transition-colors"
            >
              Print / Save as PDF
            </button>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-[#DFE7EF] grid gap-3 sm:grid-cols-3 text-xs">
          <div>
            <span className="text-[#64748B] block">Reference</span>
            <strong className="font-mono text-[#121826]">{referenceCode}</strong>
          </div>
          <div>
            <span className="text-[#64748B] block">Effective Date</span>
            <strong className="text-[#121826]">{effectiveDate}</strong>
          </div>
          <div>
            <span className="text-[#64748B] block">Issuing Entity</span>
            <strong className="text-[#121826]">{issuerName}</strong>
          </div>
        </div>
      </header>

      <div className="space-y-4">
        {clauses.map((clause) => (
          <section
            key={clause.id}
            className="agreement-clause-card rounded-3xl border border-[#DFE7EF] bg-white p-6 shadow-xs space-y-3"
          >
            <h3 className="text-base font-bold text-[#121826]">
              {clause.number}. {clause.title}
            </h3>
            <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">{clause.body}</p>

            {clause.bullets && clause.bullets.length > 0 && (
              <ul className="space-y-1.5 pl-4 text-xs sm:text-sm text-[#334155] list-disc">
                {clause.bullets.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            )}

            {clause.table && (
              <div className="overflow-x-auto rounded-2xl border border-[#DFE7EF]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[#121826] font-bold border-b border-[#DFE7EF]">
                    <tr>
                      {clause.table.headers.map((header, idx) => (
                        <th key={idx} className="px-3.5 py-2.5">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DFE7EF] text-[#334155]">
                    {clause.table.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="bg-white">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-3.5 py-2.5 align-top">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ))}
      </div>

      {requiresSignature &&
        (certificate ? (
          <section className="agreement-audit-certificate rounded-3xl border-2 border-emerald-200 bg-emerald-50/40 p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold text-emerald-950">
                Cryptographic Certificate of Electronic Execution
              </h3>
              <span className="font-mono text-[11px] font-bold px-3 py-1 rounded-full bg-white text-emerald-800 border border-emerald-200">
                Sec 10A IT Act · ESIGN · eIDAS Ready
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-xs text-emerald-950">
              <div className="rounded-2xl bg-white p-4 border border-emerald-200/80 space-y-1">
                <div className="text-[10px] uppercase font-mono text-emerald-700">
                  Executed Signatory
                </div>
                <div className="font-bold text-sm">{certificate.signedName}</div>
                <div>
                  {certificate.signedRole} · {certificate.signedOrg}
                </div>
                <div className="font-mono text-[11px]">{certificate.verifiedEmail}</div>
              </div>
              <div className="rounded-2xl bg-white p-4 border border-emerald-200/80 space-y-1">
                <div className="text-[10px] uppercase font-mono text-emerald-700">
                  Tamper-Evident Audit Digest (SHA-256)
                </div>
                <div className="font-mono text-[11px] break-all">
                  {certificate.documentHashSha256}
                </div>
                <div className="text-[11px]">UTC Timestamp: {certificate.signedAtUtc}</div>
              </div>
            </div>
          </section>
        ) : (
          <form
            onSubmit={handleSign}
            className="no-print rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 space-y-4 shadow-xs"
          >
            <h3 className="text-base font-bold text-[#121826]">Execute Digital Agreement</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={signedName}
                onChange={(e) => setSignedName(e.target.value)}
                placeholder="Full Legal Name"
                className="rounded-2xl bg-white border border-[#DFE7EF] px-4 py-2.5 text-xs font-medium outline-none focus:border-[#1565C0]"
              />
              <input
                type="text"
                required
                value={signedRole}
                onChange={(e) => setSignedRole(e.target.value)}
                placeholder="Title / Role"
                className="rounded-2xl bg-white border border-[#DFE7EF] px-4 py-2.5 text-xs font-medium outline-none focus:border-[#1565C0]"
              />
              <input
                type="text"
                required
                value={signedOrg}
                onChange={(e) => setSignedOrg(e.target.value)}
                placeholder="Organization"
                className="rounded-2xl bg-white border border-[#DFE7EF] px-4 py-2.5 text-xs font-medium outline-none focus:border-[#1565C0]"
              />
            </div>

            <label className="flex items-start gap-3 cursor-pointer text-xs text-[#334155] leading-relaxed">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 rounded border-[#DFE7EF] accent-[#1565C0]"
              />
              <span>
                I agree to conduct this transaction electronically under Section 10A of the IT Act,
                2000, ESIGN Act, and applicable law, and confirm my verified electronic signature
                binds this canonical agreement version.
              </span>
            </label>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!consentChecked || submitting}
                className={adminButton("primary", "md")} aria-busy={submitting}>{submitting ? <Loader2 aria-hidden className="inline-block h-4 w-4 shrink-0 animate-spin align-[-2px] mr-1.5" /> : null}
                {submitting ? 'Generating Cryptographic Seal...' : 'Sign Digital Agreement'}
              </button>
            </div>
          </form>
        ))}
    </div>
  );
}
