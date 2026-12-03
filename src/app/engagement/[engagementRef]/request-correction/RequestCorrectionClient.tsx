'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Send, ShieldCheck } from 'lucide-react';

interface RequestCorrectionClientProps {
  engagementId: string;
  engagementRef: string;
  currentCompanyName: string;
}

const FIELD_OPTIONS = [
  { value: 'company_name', label: 'Legal Company Name', hint: 'Updates Digital Service Agreement & Tax Invoices' },
  { value: 'registered_address', label: 'Registered Corporate Address', hint: 'Statutory address as per MCA / Incorporation records' },
  { value: 'gstin', label: 'GSTIN Tax Identification', hint: '15-digit GSTIN for Input Tax Credit reconciliation' },
  { value: 'pan', label: 'PAN Identification', hint: '10-character corporate Permanent Account Number' },
  { value: 'contact_name', label: 'Primary Authorized Representative', hint: 'Executive signatory authorized to sign milestones' },
  { value: 'contact_email', label: 'Official Communications Email', hint: 'Primary email receiving milestone & invoice alerts' },
  { value: 'contact_phone', label: 'Official Contact Phone', hint: 'Direct dispatch & finance phone reference' },
  { value: 'billing_address', label: 'Billing / Invoicing Address', hint: 'Designated dispatch address for corporate billing' },
];

const INPUT_CLASS =
  'w-full rounded-2xl border border-[#DFE7EF] bg-white px-4 py-3 text-sm text-[#121826] shadow-2xs focus:border-[#0B2545] focus:outline-none focus:ring-1 focus:ring-[#0B2545] transition-colors';

export default function RequestCorrectionClient({
  engagementId,
  engagementRef,
  currentCompanyName,
}: RequestCorrectionClientProps) {
  const [targetField, setTargetField] = useState('company_name');
  const [proposedValue, setProposedValue] = useState('');
  const [changeReason, setChangeReason] = useState('');
  const [requestedBy, setRequestedBy] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<{ success?: boolean; message?: string } | null>(null);

  const selectedFieldConfig =
    FIELD_OPTIONS.find((f) => f.value === targetField) || FIELD_OPTIONS[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!proposedValue.trim() || !changeReason.trim() || !requestedBy.trim()) return;
    setIsSubmitting(true);
    setResult(null);

    try {
      const res = await fetch('/api/engagements/identity-correction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          engagementId,
          engagementRef,
          targetField,
          proposedValue: proposedValue.trim(),
          changeReason: changeReason.trim(),
          requestedBy: requestedBy.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setResult({
          success: false,
          message: data.error || 'Could not submit correction request.',
        });
      } else {
        setResult({
          success: true,
          message:
            'Your corporate identity correction request has been logged and sent for Super Admin verification.',
        });
        setProposedValue('');
        setChangeReason('');
      }
    } catch {
      setResult({
        success: false,
        message: 'Network error while submitting correction request.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href={`/engagement/${engagementRef}`}
          className="inline-flex items-center gap-2 rounded-2xl border border-[#DFE7EF] bg-white px-4 py-2.5 text-xs font-semibold text-[#0B2545] shadow-2xs hover:border-[#1565C0] transition-colors min-h-[42px]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Engagement Portal</span>
        </Link>
      </div>

      <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-10 shadow-2xs ring-1 ring-[#DFE7EF] space-y-6">
        <div className="border-b border-[#DFE7EF] pb-5 space-y-2 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-semibold text-[#1565C0] border border-blue-200">
            <ShieldCheck className="w-3.5 h-3.5" />
            Corporate Identity Governance
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">
            Request Corporate Identity Correction
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] max-w-xl mx-auto">
            Engagement <strong className="font-mono text-[#0B2545]">{engagementRef}</strong> &middot;{' '}
            {currentCompanyName || 'Client Organization'}
          </p>
        </div>

        {result?.success ? (
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#0B2545]">Correction Request Submitted</h2>
            <p className="text-sm text-[#475569] max-w-md mx-auto">{result.message}</p>
            <div className="pt-2">
              <Link
                href={`/engagement/${engagementRef}`}
                className="inline-flex items-center justify-center rounded-2xl bg-[#0B2545] hover:bg-[#1565C0] px-6 py-3 text-xs font-semibold text-white transition-colors"
              >
                Return to All 13 Stages
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {result?.success === false && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
                {result.message}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                Field to Update <span className="text-rose-500">*</span>
              </label>
              <select
                value={targetField}
                onChange={(e) => setTargetField(e.target.value)}
                className={INPUT_CLASS}
              >
                {FIELD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[#64748B] mt-1.5">{selectedFieldConfig.hint}</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                Corrected Official Value <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={proposedValue}
                onChange={(e) => setProposedValue(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                Authorized Requester Name / Email <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={requestedBy}
                onChange={(e) => setRequestedBy(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                Reason / Supporting Note <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={changeReason}
                onChange={(e) => setChangeReason(e.target.value)}
                className={`${INPUT_CLASS} resize-y`}
              />
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              <span className="text-[11px] text-[#64748B]">
                Audited &amp; verified by Super Admin before updating invoices.
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0B2545] hover:bg-[#1565C0] px-6 py-3.5 text-sm font-semibold text-white shadow-2xs transition-colors disabled:opacity-60 cursor-pointer min-h-[48px]"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting ? 'Submitting...' : 'Submit Correction Request'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
