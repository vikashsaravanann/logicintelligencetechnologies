'use client';

import { CheckCircle2, Loader2, LogIn, LogOut, ShieldCheck } from "lucide-react";
import { adminButton } from "@/components/portal/ui";
import React, { useState } from 'react';
import type { AgreementClauseSection } from '@/lib/agreements/agreement-catalog';
import { computeAgreementSha256Hex } from '@/lib/agreements/tamper-hash';
import './agreement-print.css';
import { clauseKey, signerGate } from '@/lib/agreements/signing-gate';
import { getClientSupabase } from '@/lib/supabase/client';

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
  onExecuteAgreement?: (cert: DigitalAgreementAuditCertificate, acceptedClauseIds: string[]) => Promise<void> | void;
  className?: string;
  /** When set, only a user signed in with recipientEmail can accept clauses and sign. */
  loginHref?: string;
  currentUserEmail?: string | null;
}

/** Bold the sub-clause label ("4.1 Payment terms.") and defined terms ("Agreement"). */
function emphasize(text: string): React.ReactNode {
  const head = /^(\d+(?:\.\d+)+)\s+(?:([A-Z][^.:]{1,70}[.:])\s+)?/.exec(text);
  const lead = head ? head[0] : '';
  const rest = text.slice(lead.length);
  const parts = rest.split(/(\("[^"]{2,60}"\)|\(the "[^"]{2,60}"\))/g);
  return (
    <>
      {head && (
        <strong className="font-bold text-[#0B2545]">
          {head[1]}
          {head[2] ? ` ${head[2]}` : ''}{' '}
        </strong>
      )}
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-semibold text-[#0B2545]">{part}</strong>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </>
  );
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
  loginHref,
  currentUserEmail = null,
}: DigitalAgreementWorkspaceProps) {
  const gate = loginHref ? signerGate(currentUserEmail, recipientEmail) : 'ok';
  const clauseIds = clauses.map((c, idx) => clauseKey(c, idx));
  const [accepted, setAccepted] = useState<Set<string>>(() => new Set());
  const allAccepted = clauseIds.length > 0 && clauseIds.every((id) => accepted.has(id));
  const toggleClause = (id: string, on: boolean) =>
    setAccepted((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const [signingOut, setSigningOut] = useState(false);
  const signOut = async () => {
    setSigningOut(true);
    try {
      await getClientSupabase().auth.signOut();
    } finally {
      window.location.href = loginHref ?? '/login';
    }
  };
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
    if (!consentChecked || !signedName.trim() || !allAccepted || gate !== 'ok') return;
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
        await Promise.resolve(onExecuteAgreement(cert, clauseIds.filter((id) => accepted.has(id))));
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
        {clauses.map((clause, idx) => {
          const id = clauseIds[idx];
          const isOn = accepted.has(id);
          const canAccept = requiresSignature && !certificate;
          return (
          <section
            key={clause.id || id}
            className={`agreement-clause-card rounded-3xl border bg-white p-6 shadow-xs space-y-3 transition-colors ${
              canAccept && isOn ? 'border-emerald-300' : 'border-[#DFE7EF]'
            }`}
          >
            <h3 className="agreement-clause-title text-base font-bold text-[#121826]">
              {clause.number}. {clause.title}
            </h3>
            <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">{emphasize(clause.body)}</p>

            {clause.bullets && clause.bullets.length > 0 && (
              <ul className="space-y-1.5 pl-4 text-xs sm:text-sm text-[#334155] list-disc">
                {clause.bullets.map((item, bIdx) => (
                  <li key={bIdx} className="agreement-subclause leading-relaxed">
                    {emphasize(item)}
                  </li>
                ))}
              </ul>
            )}

            {clause.table && (
              <div className="agreement-table overflow-x-auto rounded-2xl border border-[#DFE7EF]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[#121826] font-bold border-b border-[#DFE7EF]">
                    <tr>
                      {clause.table.headers.map((header, hIdx) => (
                        <th key={hIdx} className="px-3.5 py-2.5">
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

            {canAccept && (
              <label
                className={`no-print mt-1 flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold transition-colors ${
                  gate !== 'ok'
                    ? 'cursor-not-allowed border-[#DFE7EF] bg-slate-50 text-[#94A3B8]'
                    : isOn
                      ? 'cursor-pointer border-emerald-300 bg-emerald-50 text-emerald-900'
                      : 'cursor-pointer border-[#DFE7EF] bg-white text-[#121826] hover:border-[#1565C0]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isOn}
                  disabled={gate !== 'ok'}
                  onChange={(e) => toggleClause(id, e.target.checked)}
                  className="h-4 w-4 shrink-0 accent-emerald-600"
                />
                <span>
                  I have read and accept clause {clause.number}: {clause.title}
                </span>
                {isOn && <CheckCircle2 aria-hidden className="ml-auto h-4 w-4 shrink-0 text-emerald-600" />}
              </label>
            )}
          </section>
          );
        })}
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#121826]">Execute Digital Agreement</h3>
              <span
                className={`rounded-full border px-3 py-1 text-[11px] font-bold ${
                  allAccepted ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-[#DFE7EF] bg-slate-50 text-[#475569]'
                }`}
              >
                {accepted.size} of {clauseIds.length} clauses accepted
              </span>
            </div>

            {gate !== 'ok' && (
              <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <p className="leading-relaxed">
                    {gate === 'wrong_account' ? (
                      <>
                        You are signed in as <strong>{currentUserEmail}</strong>. This agreement was sent to{' '}
                        <strong>{recipientEmail}</strong>. Sign out and sign in with that email to accept and sign it.
                      </>
                    ) : (
                      <>
                        To accept the clauses and sign, please sign in with <strong>{recipientEmail}</strong>, the email this
                        agreement was sent to.
                      </>
                    )}
                  </p>
                </div>
                {gate === 'wrong_account' ? (
                  <button type="button" onClick={() => void signOut()} disabled={signingOut} className={adminButton('secondary', 'md')}>
                    {signingOut ? <Loader2 aria-hidden className="mr-1.5 inline-block h-4 w-4 animate-spin" /> : <LogOut aria-hidden className="mr-1.5 inline-block h-4 w-4" />}
                    Sign out
                  </button>
                ) : (
                  <a href={loginHref} className={adminButton('primary', 'md')}>
                    <LogIn aria-hidden className="mr-1.5 inline-block h-4 w-4" />
                    Sign in to sign
                  </a>
                )}
              </div>
            )}

            {gate === 'ok' && loginHref && (
              <p className="flex items-center gap-2 text-xs text-emerald-800">
                <ShieldCheck aria-hidden className="h-4 w-4 shrink-0" />
                Signed in as <strong>{currentUserEmail}</strong>
                <button type="button" onClick={() => void signOut()} className="ml-1 font-semibold text-[#1565C0] underline-offset-2 hover:underline">
                  Not you? Sign out
                </button>
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                disabled={gate !== 'ok'}
                value={signedName}
                onChange={(e) => setSignedName(e.target.value)}
                placeholder="Full Legal Name"
                className="rounded-2xl bg-white border border-[#DFE7EF] px-4 py-2.5 text-xs font-medium outline-none focus:border-[#1565C0]"
              />
              <input
                type="text"
                required
                disabled={gate !== 'ok'}
                value={signedRole}
                onChange={(e) => setSignedRole(e.target.value)}
                placeholder="Title / Role"
                className="rounded-2xl bg-white border border-[#DFE7EF] px-4 py-2.5 text-xs font-medium outline-none focus:border-[#1565C0]"
              />
              <input
                type="text"
                required
                disabled={gate !== 'ok'}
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
                disabled={gate !== 'ok'}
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
                disabled={!consentChecked || submitting || !allAccepted || gate !== 'ok'}
                className={adminButton("primary", "md")} aria-busy={submitting}>{submitting ? <Loader2 aria-hidden className="inline-block h-4 w-4 shrink-0 animate-spin align-[-2px] mr-1.5" /> : null}
                {submitting ? 'Generating Cryptographic Seal...' : gate !== 'ok' ? 'Sign in to sign' : allAccepted ? 'Sign Digital Agreement' : `Accept all ${clauseIds.length} clauses to sign`}
              </button>
            </div>
          </form>
        ))}
    </div>
  );
}
