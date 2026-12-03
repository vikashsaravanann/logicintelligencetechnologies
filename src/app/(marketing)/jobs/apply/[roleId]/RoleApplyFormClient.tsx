"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import type { OpenLeadershipRole } from "@/data/jobsRolesData";

interface RoleApplyFormClientProps {
  role: OpenLeadershipRole;
  agreementTitle: string;
  agreementSubtitle: string;
}

const INPUT_CLASS =
  "w-full rounded-2xl border border-[#DFE7EF] bg-white px-4 py-3 text-sm text-[#121826] shadow-2xs placeholder:text-[#94A3B8] focus:border-[#0B2545] focus:outline-none focus:ring-1 focus:ring-[#0B2545] transition-colors";

const LABEL_CLASS = "block text-xs font-semibold text-[#0B2545] mb-1.5";

export function RoleApplyFormClient({
  role,
  agreementTitle,
  agreementSubtitle,
}: RoleApplyFormClientProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [portfolio, setPortfolio] = useState("");
  const [noticePeriod, setNoticePeriod] = useState("Immediate / 15 Days");
  const [compensationExpectation, setCompensationExpectation] = useState("");
  const [tierExtra1, setTierExtra1] = useState("");
  const [tierExtra2, setTierExtra2] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [consentChecked, setConsentChecked] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    setSubmitError("");
    if (!file) {
      setResumeFile(null);
      return;
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setSubmitError("Please upload your resume in PDF format (.pdf only).");
      setResumeFile(null);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setSubmitError("PDF resume must be 2 MB or smaller.");
      setResumeFile(null);
      return;
    }
    setResumeFile(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError("");

    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setSubmitError("Please enter your full name, email address, and phone number.");
      return;
    }

    for (const q of role.questions) {
      if (!answers[q.key]?.trim()) {
        setSubmitError(`Please answer: ${q.label.replace(" *", "")}`);
        return;
      }
    }

    if (!resumeFile) {
      setSubmitError("Please attach your PDF resume (max 2 MB).");
      return;
    }

    if (!consentChecked) {
      setSubmitError("Please confirm the DPDP / application accuracy consent checkbox.");
      return;
    }

    setSubmitting(true);
    try {
      const combinedAnswers: Record<string, string> = {
        ...answers,
        notice_period: noticePeriod,
        compensation_expectation: compensationExpectation.trim() || "Open / As per track",
      };

      if (role.tier === "c_suite") {
        if (tierExtra1.trim()) combinedAnswers.executive_scale_and_pnl = tierExtra1.trim();
        if (tierExtra2.trim()) combinedAnswers.governance_and_compliance = tierExtra2.trim();
      } else if (role.tier === "directors") {
        if (tierExtra1.trim()) combinedAnswers.practice_or_team_scale = tierExtra1.trim();
        if (tierExtra2.trim()) combinedAnswers.rfp_and_sla_ownership = tierExtra2.trim();
      } else if (role.tier === "managers") {
        if (tierExtra1.trim()) combinedAnswers.delivery_cadence_and_team = tierExtra1.trim();
        if (tierExtra2.trim()) combinedAnswers.client_escalation_example = tierExtra2.trim();
      } else {
        if (tierExtra1.trim()) combinedAnswers.primary_stack_proficiency = tierExtra1.trim();
        if (tierExtra2.trim()) combinedAnswers.agile_scope_creep_handling = tierExtra2.trim();
      }

      const formData = new FormData();
      formData.append("seat", role.title);
      formData.append("roleId", role.id);
      formData.append("recommendedAgreementType", role.recommendedAgreementType);
      formData.append("fullName", fullName.trim());
      formData.append("email", email.trim());
      formData.append("phone", phone.trim());
      formData.append("city", city.trim());
      formData.append("portfolio", portfolio.trim());
      formData.append("answers", JSON.stringify(combinedAnswers));
      formData.append("resume", resumeFile);

      const res = await fetch("/api/jobs/apply", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setSubmitError(data.error || "Unable to submit application. Please try again.");
        setSubmitting(false);
        return;
      }

      setSubmitted(true);
    } catch {
      setSubmitError("Network error while submitting your application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#121826] pt-28 pb-20 px-4 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Back link */}
        <div>
          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 rounded-2xl border border-[#DFE7EF] bg-white px-4 py-2 text-xs font-semibold text-[#0B2545] shadow-2xs hover:border-[#1565C0] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All 24 Open Roles</span>
          </Link>
        </div>

        {/* Centered Role Header Card (CSC Circle /contact style) */}
        <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-10 shadow-xs ring-1 ring-[#DFE7EF] text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
            <Building2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>{role.tierLabel} &bull; {role.location}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B2545]">
            {role.title}
          </h1>

          <p className="text-sm text-[#475569] leading-relaxed max-w-2xl mx-auto">
            {role.summary}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs">
            <span className="rounded-full bg-[#F8FAFC] border border-[#DFE7EF] px-3 py-1 font-medium text-[#334155]">
              Reports to: <strong className="text-[#0B2545]">{role.reportsTo}</strong>
            </span>
            <span className="rounded-full bg-[#F8FAFC] border border-[#DFE7EF] px-3 py-1 font-medium text-[#334155]">
              Track: <strong className="text-[#0B2545]">{role.compensation}</strong>
            </span>
          </div>

          <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF]/70 p-4 text-left max-w-2xl mx-auto">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#1565C0] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-[#0B2545]">
                  Onboarding Agreement: {agreementTitle}
                </p>
                <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                  {agreementSubtitle} Once accepted, this agreement is sent digitally for
                  SHA-256 e-sign, which automatically activates your Staff Workspace.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Form Card (CSC Circle /contact rounded-3xl style) */}
        {submitted ? (
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-8 text-center sm:p-10 space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-bold text-[#0B2545]">Application Received</h2>
            <p className="text-sm text-[#475569] max-w-lg mx-auto leading-relaxed">
              Thank you for applying for <strong className="text-[#0B2545]">{role.title}</strong>.
              We have sent a confirmation email and forwarded your PDF resume to Vikash Saravanan
              and our leadership review desk.
            </p>
            <div className="pt-2">
              <Link
                href="/jobs"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#DFE7EF] bg-white px-6 py-3 text-xs font-semibold text-[#0B2545] shadow-2xs hover:border-[#1565C0] transition-colors"
              >
                Explore Other Open Roles
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-10 shadow-xs ring-1 ring-[#DFE7EF] space-y-5"
          >
            <div className="border-b border-[#DFE7EF] pb-4">
              <h2 className="text-lg sm:text-xl font-bold text-[#0B2545]">
                Role-Specific Application Form
              </h2>
              <p className="text-xs text-[#64748B] mt-1">
                Tailored screening for {role.tierLabel}. Complete all required fields below.
              </p>
            </div>

            {submitError && (
              <div className="p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
                {submitError}
              </div>
            )}

            {/* Basic Identity */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full legal name"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>
                  Phone / WhatsApp <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Current City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Coimbatore, Bengaluru, Chennai"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Notice Period & Compensation / CTC */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>
                  Notice Period / Availability <span className="text-rose-500">*</span>
                </label>
                <select
                  value={noticePeriod}
                  onChange={(e) => setNoticePeriod(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="Immediate / 15 Days">Immediate / 15 Days</option>
                  <option value="30 Days">30 Days</option>
                  <option value="60 Days">60 Days</option>
                  <option value="90 Days">90 Days</option>
                  <option value="Fractional / Advisory">Fractional / Advisory</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>
                  {role.tier === "c_suite"
                    ? "Target Compensation / Equity Expectation"
                    : "Current & Expected CTC (INR / Year)"}
                </label>
                <input
                  type="text"
                  value={compensationExpectation}
                  onChange={(e) => setCompensationExpectation(e.target.value)}
                  placeholder={
                    role.tier === "c_suite"
                      ? "e.g. Retainer + Equity / Revenue Share"
                      : "e.g. Current 8 LPA / Expected 12 LPA"
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>
                {role.tier === "staff"
                  ? "GitHub / Live Production Portfolio URL"
                  : "LinkedIn / Executive Profile / Portfolio URL"}
              </label>
              <input
                type="url"
                value={portfolio}
                onChange={(e) => setPortfolio(e.target.value)}
                placeholder="https://linkedin.com/in/... or https://github.com/..."
                className={INPUT_CLASS}
              />
            </div>

            {/* Tier-Specific Distinct Fields */}
            {role.tier === "c_suite" && (
              <div className="space-y-5 pt-2 border-t border-[#F1F5F9]">
                <div>
                  <label className={LABEL_CLASS}>
                    Executive Org Scale &amp; P&amp;L Ownership
                  </label>
                  <textarea
                    rows={3}
                    value={tierExtra1}
                    onChange={(e) => setTierExtra1(e.target.value)}
                    placeholder="Largest team, revenue/P&L scope, or multi-product organization you led..."
                    className={`${INPUT_CLASS} resize-y`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    Governance, Security &amp; Compliance Framework (DPDP / SOC2 / HIPAA)
                  </label>
                  <textarea
                    rows={3}
                    value={tierExtra2}
                    onChange={(e) => setTierExtra2(e.target.value)}
                    placeholder="How you enforce data privacy, IP protection, and audit readiness..."
                    className={`${INPUT_CLASS} resize-y`}
                  />
                </div>
              </div>
            )}

            {role.tier === "directors" && (
              <div className="space-y-5 pt-2 border-t border-[#F1F5F9]">
                <div>
                  <label className={LABEL_CLASS}>
                    Practice / Vertical Scaled &amp; Team Size
                  </label>
                  <textarea
                    rows={3}
                    value={tierExtra1}
                    onChange={(e) => setTierExtra1(e.target.value)}
                    placeholder="Describe a vertical or delivery practice you built from scratch..."
                    className={`${INPUT_CLASS} resize-y`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    Pre-Sales, RFP Solutioning &amp; Delivery SLA Ownership
                  </label>
                  <textarea
                    rows={3}
                    value={tierExtra2}
                    onChange={(e) => setTierExtra2(e.target.value)}
                    placeholder="How you balance client pricing pressure with realistic engineering SLAs..."
                    className={`${INPUT_CLASS} resize-y`}
                  />
                </div>
              </div>
            )}

            {role.tier === "managers" && (
              <div className="space-y-5 pt-2 border-t border-[#F1F5F9]">
                <div>
                  <label className={LABEL_CLASS}>
                    Sprint Cadence, Margin &amp; Talent Retention Strategy
                  </label>
                  <textarea
                    rows={3}
                    value={tierExtra1}
                    onChange={(e) => setTierExtra1(e.target.value)}
                    placeholder="How you prevent schedule slippage and retain high-performing specialists..."
                    className={`${INPUT_CLASS} resize-y`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    Client Escalation Handling Example
                  </label>
                  <textarea
                    rows={3}
                    value={tierExtra2}
                    onChange={(e) => setTierExtra2(e.target.value)}
                    placeholder="Describe a high-stakes client escalation you resolved cleanly..."
                    className={`${INPUT_CLASS} resize-y`}
                  />
                </div>
              </div>
            )}

            {role.tier === "staff" && (
              <div className="space-y-5 pt-2 border-t border-[#F1F5F9]">
                <div>
                  <label className={LABEL_CLASS}>
                    Primary Tech / Tool Stack &amp; Self-Rating (1–5)
                  </label>
                  <textarea
                    rows={3}
                    value={tierExtra1}
                    onChange={(e) => setTierExtra1(e.target.value)}
                    placeholder="e.g. Next.js (5/5), TypeScript (5/5), Python FastAPI (4/5), Supabase/PostgreSQL (4/5)..."
                    className={`${INPUT_CLASS} resize-y`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    Handling Rapid Requirement Changes &amp; Code Quality
                  </label>
                  <textarea
                    rows={3}
                    value={tierExtra2}
                    onChange={(e) => setTierExtra2(e.target.value)}
                    placeholder="How you manage scope changes mid-sprint while keeping tests and CI green..."
                    className={`${INPUT_CLASS} resize-y`}
                  />
                </div>
              </div>
            )}

            {/* Role-Specific Prompts */}
            {role.questions.map((q) => (
              <div key={q.key}>
                <label className={LABEL_CLASS}>
                  {q.label.replace(" *", "")} <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={answers[q.key] || ""}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [q.key]: e.target.value }))
                  }
                  placeholder={q.placeholder}
                  className={`${INPUT_CLASS} resize-y`}
                />
              </div>
            ))}

            {/* PDF Resume Upload */}
            <div>
              <label className={LABEL_CLASS}>
                Resume (PDF only, max 2 MB) <span className="text-rose-500">*</span>
              </label>
              <label className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#0B2545] cursor-pointer transition-colors">
                <div className="flex items-center gap-2.5 min-w-0">
                  {resumeFile ? (
                    <FileText className="w-4 h-4 text-[#1565C0] shrink-0" />
                  ) : (
                    <Upload className="w-4 h-4 text-[#64748B] shrink-0" />
                  )}
                  <span className="text-xs text-[#334155] truncate">
                    {resumeFile
                      ? `${resumeFile.name} (${Math.round(resumeFile.size / 1024)} KB)`
                      : "Choose PDF resume file (.pdf)..."}
                  </span>
                </div>
                <span className="text-xs font-semibold text-[#1565C0] shrink-0">Browse</span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {/* Consent Box (CSC Circle /contact style) */}
            <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC]/70 p-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 size-4 rounded border-[#CBD5E1] text-[#0B2545] focus:ring-[#0B2545]"
                />
                <span className="text-xs text-[#475569] leading-relaxed">
                  I confirm that all details and my attached PDF resume are accurate, and I consent
                  to Logic Intelligence Technologies processing this application under the DPDP
                  Act, 2023.
                </span>
              </label>
            </div>

            {/* Submit Row (CSC Circle /contact style) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Encrypted submission &bull; Private review by Founder</span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0B2545] hover:bg-[#1565C0] px-6 py-3.5 text-sm font-semibold text-white shadow-xs transition disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                <span>{submitting ? "Submitting Application..." : "Submit Application"}</span>
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
