'use client';

import { adminButton } from "@/components/portal/ui";
import React, { useState } from 'react';
import { DigitalAgreementWorkspace } from '@/components/agreements/DigitalAgreementWorkspace';
import {
  DIGITAL_AGREEMENT_CATALOG,
  type AgreementCategoryKey,
} from '@/lib/agreements/agreement-catalog';
import { COMPANY } from '@/config/company';

interface StageDocumentCardProps {
  title: string;
  filename?: string;
  documentRef?: string;
  versionLabel?: string;
  version?: string;
  fileUrl?: string;
  documentMasterPath?: string;
  description?: string;
  sha256?: string;
  fileSizeBytes?: number;
  requiresSignature?: boolean;
  status?: string;
  agreementCategory?: AgreementCategoryKey;
  recipientName?: string;
  recipientEmail?: string;
  recipientOrg?: string;
}

function resolveAgreementCategory(
  explicit?: AgreementCategoryKey,
  hint?: string
): AgreementCategoryKey {
  if (explicit && DIGITAL_AGREEMENT_CATALOG[explicit]) return explicit;
  const text = (hint || '').toLowerCase();
  if (text.includes('sow') || text.includes('statement of work') || text.includes('lit-01')) {
    return 'sow';
  }
  if (text.includes('proposal') || text.includes('quotation') || text.includes('lit-02')) {
    return 'commercial_proposal';
  }
  if (text.includes('onboarding') || text.includes('lit-03')) {
    return 'client_onboarding_guide';
  }
  if (text.includes('technical') || text.includes('tech-spec') || text.includes('lit-04')) {
    return 'technical_specification';
  }
  if (text.includes('delivery') || text.includes('acceptance') || text.includes('lit-05')) {
    return 'delivery_acceptance_report';
  }
  if (text.includes('change') || text.includes('cr-') || text.includes('lit-06')) {
    return 'change_request';
  }
  if (text.includes('maintenance') || text.includes('support') || text.includes('sla') || text.includes('lit-07')) {
    return 'maintenance_sla';
  }
  return 'service_agreement';
}

export default function StageDocumentCard({
  title,
  filename,
  documentRef,
  versionLabel = 'Official Page',
  version,
  fileUrl,
  documentMasterPath,
  description,
  sha256,
  requiresSignature = false,
  status,
  agreementCategory,
  recipientName = 'Authorized Client Representative',
  recipientEmail = '',
  recipientOrg = 'Client Organization',
}: StageDocumentCardProps) {
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(false);
  const signingHref = fileUrl && fileUrl.startsWith('/agreement/') ? fileUrl : null;

  const hintText = `${title} ${filename || ''} ${documentRef || ''} ${fileUrl || ''} ${documentMasterPath || ''}`;
  const isFinancialInvoice =
    hintText.toLowerCase().includes('invoice') || hintText.toLowerCase().includes('receipt');

  const category = resolveAgreementCategory(agreementCategory, hintText);
  const template = DIGITAL_AGREEMENT_CATALOG[category];
  const rawRef = documentRef || `${template.referencePrefix}-${version || versionLabel}`;
  const resolvedRef = rawRef.replace(/\.pdf$/i, '');

  return (
    <div className="bg-white rounded-3xl border border-[#DFE7EF] p-5 sm:p-6 shadow-2xs ring-1 ring-[#DFE7EF] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-[#F8FAFC] border border-[#DFE7EF] text-[#1565C0] flex items-center justify-center shrink-0">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-[#121826]">{title}</h3>
              <span className="bg-slate-100 text-[#121826] border border-[#DFE7EF] text-[10px] px-2 py-0.5 rounded font-semibold uppercase">
                100% Digital Agreement
              </span>
              {(requiresSignature || template.requiresElectronicSignature) && (
                <span className="bg-amber-50 text-amber-800 border border-amber-200 text-[10px] px-2 py-0.5 rounded font-semibold">
                  Electronic Signature
                </span>
              )}
              {status && (
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] px-2 py-0.5 rounded font-semibold uppercase">
                  {status}
                </span>
              )}
            </div>
            {description && (
              <p className="text-xs text-slate-600 mt-1 max-w-xl">{description}</p>
            )}
            <p className="text-xs font-mono text-slate-500 mt-1">
              {resolvedRef} · {template.code}
            </p>
            {sha256 && (
              <div className="text-[11px] text-slate-400 mt-1 font-mono break-all" title={sha256}>
                SHA-256: {sha256}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isFinancialInvoice && fileUrl && fileUrl.startsWith('/api/') ? (
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={adminButton("primary", "md", "w-full sm:w-auto")}
            >
              <span>Open Invoice</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setIsWorkspaceOpen((prev) => !prev)}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#0B2545] hover:bg-[#1565C0] text-xs font-semibold text-white shadow-2xs transition-colors cursor-pointer min-h-[44px] w-full sm:w-auto"
            >
              <span>{isWorkspaceOpen ? 'Hide Digital Agreement' : 'Open Digital Agreement'}</span>
            </button>
          )}
        </div>
      </div>

      {isWorkspaceOpen && (
        <div className="pt-4 border-t border-[#DFE7EF]">
          <DigitalAgreementWorkspace
            referenceCode={resolvedRef}
            agreementType={template.key}
            eyebrow={template.eyebrow}
            title={template.title}
            subtitle={template.subtitle}
            effectiveDate={new Date().toISOString().slice(0, 10)}
            issuerName={COMPANY.legalName}
            recipientName={recipientName}
            recipientEmail={recipientEmail}
            recipientOrg={recipientOrg}
            clauses={template.defaultClauses}
            // Preview only: binding signatures are made on the emailed signing link.
            requiresSignature={false}
          />
          {(requiresSignature || template.requiresElectronicSignature) && (
            <div className="mt-4 rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-4 text-sm text-slate-700">
              {signingHref ? (
                <a href={signingHref} className={adminButton("primary", "md", "w-full sm:w-auto")}>
                  Review and sign this agreement
                </a>
              ) : (
                <p>
                  This is a preview. The signing link is emailed to you when the agreement is issued; you sign it after logging in with that email.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
