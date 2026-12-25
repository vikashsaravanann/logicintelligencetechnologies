"use client";

import { Loader2 } from "lucide-react";
import { adminButton } from "@/components/portal/ui";
import { PortalThemePill, PortalThemeRoot } from "@/components/portal-shell/PortalThemeSwitch";
import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Send, ExternalLink } from "lucide-react";

interface CreateAgreementClientProps {
  agreementType: string;
  code: string;
  title: string;
  subtitle: string;
  categoryLabel: string;
  defaultRoleLabel: string;
  backHref?: string;
  prefill: {
    name?: string;
    email?: string;
    phone?: string;
    role?: string;
    org?: string;
    leadId?: string;
  };
}

export default function CreateAgreementClient({
  agreementType,
  code,
  title,
  subtitle,
  categoryLabel,
  defaultRoleLabel,
  backHref = "/staff/agreements",
  prefill,
}: CreateAgreementClientProps) {
  const [recipientName, setRecipientName] = useState(prefill.name || "");
  const [recipientEmail, setRecipientEmail] = useState(prefill.email || "");
  const [recipientPhone, setRecipientPhone] = useState(prefill.phone || "");
  const [bccEmails, setBccEmails] = useState("");
  const [recipientOrg, setRecipientOrg] = useState(prefill.org || "Individual");
  const [recipientRole, setRecipientRole] = useState(prefill.role || defaultRoleLabel);
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [compensationOrFee, setCompensationOrFee] = useState("As per Schedule A");
  const [customTerms, setCustomTerms] = useState("");
  const [sendEmailNotification, setSendEmailNotification] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);
  const [createdRef, setCreatedRef] = useState<string | null>(null);
  const [emailed, setEmailed] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/agreements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agreementType,
          recipientName,
          recipientEmail,
          recipientPhone,
          recipientOrg,
          recipientRole,
          effectiveDate,
          compensationOrFee,
          customTerms,
          sourceLeadId: prefill.leadId || undefined,
          sendEmailNotification,
          bccEmails: bccEmails
            .split(/[,;\s]+/)
            .map((e) => e.trim())
            .filter(Boolean),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to dispatch agreement.");
      } else {
        setEmailed(data.emailed === true);
        setCreatedUrl(data.signUrl);
        setCreatedRef(data.agreement?.reference_code || null);
      }
    } catch {
      setError("Network error while creating digital agreement.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PortalThemeRoot className="min-h-screen bg-[var(--lit-cloud,#F7F9FC)] text-[var(--lit-ink,#121826)] p-4 sm:p-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1565C0] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Agreements Studio
          </Link>
          <PortalThemePill />
        </div>

        <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs">
          <span className="inline-block font-mono text-[11px] font-bold uppercase tracking-wider text-[#1565C0] bg-[#E7F3FF] px-3 py-1 rounded-full mb-3">
            {code} · {categoryLabel}
          </span>
          <h1 className="text-2xl font-extrabold text-[#121826]">{title}</h1>
          <p className="text-sm text-[#52677C] mt-1 mb-6">{subtitle}</p>

          {createdUrl ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h2 className="text-xl font-bold text-[#121826]">
                {emailed ? "Agreement Created and Sent" : "Agreement Created"}
              </h2>
              <p className="text-sm text-[#52677C]">
                Reference <span className="font-mono font-bold text-[#121826]">{createdRef}</span> is ready{emailed ? ` and was emailed to ${recipientEmail}` : ""}.
                {sendEmailNotification && !emailed ? <strong className="mt-2 block text-amber-800">The email could not be sent. Please open the signing page and share its link with {recipientEmail}.</strong> : null}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <a
                  href={createdUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={adminButton("primary", "md")}
                >
                  <span>Open Signing Page</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <Link
                  href={backHref}
                  className={adminButton("secondary", "md")}
                >
                  View All Agreements
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#121826] mb-1.5">
                    Recipient Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121826] mb-1.5">
                    Recipient Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121826] mb-1.5">
                    BCC (optional)
                  </label>
                  <input
                    type="text"
                    inputMode="email"
                    placeholder="name@example.com, other@example.com"
                    value={bccEmails}
                    onChange={(e) => setBccEmails(e.target.value)}
                    className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[#52677C]">Gets a hidden copy of the invitation and the signed copy.</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121826] mb-1.5">
                    Recipient Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121826] mb-1.5">
                    Role / Designation *
                  </label>
                  <input
                    type="text"
                    required
                    value={recipientRole}
                    onChange={(e) => setRecipientRole(e.target.value)}
                    className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121826] mb-1.5">
                    Organization / Entity
                  </label>
                  <input
                    type="text"
                    value={recipientOrg}
                    onChange={(e) => setRecipientOrg(e.target.value)}
                    placeholder="Company name or Individual"
                    className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121826] mb-1.5">
                    Effective Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                    className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121826] mb-1.5">
                    Compensation / Fee / Equity Schedule
                  </label>
                  <input
                    type="text"
                    value={compensationOrFee}
                    onChange={(e) => setCompensationOrFee(e.target.value)}
                    placeholder="e.g. INR 45,000/mo or Milestone split"
                    className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121826] mb-1.5">
                  Schedule A — Custom Terms / Role Deliverables (Optional)
                </label>
                <textarea
                  rows={4}
                  value={customTerms}
                  onChange={(e) => setCustomTerms(e.target.value)}
                  placeholder="Specify custom KPIs, deliverables, notice period, or special clauses..."
                  className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#52677C]">
                <input
                  type="checkbox"
                  checked={sendEmailNotification}
                  onChange={(e) => setSendEmailNotification(e.target.checked)}
                  className="rounded border-[#DFE7EF]"
                />
                <span>Automatically email the digital signing link to the recipient</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className={adminButton("primary", "md", "w-full sm:w-auto")} aria-busy={submitting}>{submitting ? <Loader2 aria-hidden className="inline-block h-4 w-4 shrink-0 animate-spin align-[-2px] mr-1.5" /> : null}
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? "Generating & Sending..." : "Generate & Send Digital Agreement"}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </PortalThemeRoot>
  );
}
