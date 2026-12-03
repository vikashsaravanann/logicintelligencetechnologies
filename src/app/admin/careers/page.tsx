import { Metadata } from "next";
import Link from "next/link";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AdminBackLink } from "../components/AdminBackLink";
import { formatIST } from "@/lib/format/datetime";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileCheck2,
  FileText,
  Mail,
  Phone,
  Sparkles,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Careers Applications & E-Sign Onboarding | Admin",
  description: "Review /jobs applicants, download PDF resumes, and dispatch Digital Agreements for auto staff onboarding.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminCareersPage() {
  await requireCapabilityPage("leads.read", "/admin/careers");

  const { data: applications } = await supabaseAdmin
    .from("contact_leads")
    .select("*")
    .eq("source", "careers")
    .order("created_at", { ascending: false })
    .limit(100);

  const { data: agreements } = await supabaseAdmin
    .from("digital_agreements")
    .select("id, source_lead_id, status, reference_code, secure_token")
    .not("source_lead_id", "is", null);

  const agreementByLeadId = new Map<
    string,
    { status: string; reference_code: string; secure_token: string }
  >();
  for (const ag of agreements || []) {
    if (ag.source_lead_id) {
      agreementByLeadId.set(String(ag.source_lead_id), ag);
    }
  }

  const rows = applications || [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DFE7EF] pb-5">
        <div>
          <AdminBackLink href="/admin/command-center" label="Command Center" />
          <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#1565C0]">
            <Briefcase className="w-3.5 h-3.5" />
            Jobs Hiring &amp; Automated Onboarding Hub
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#0B2545] tracking-tight">
            Careers Applications ({rows.length})
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] mt-1">
            Every role submitted on <span className="font-mono">/jobs</span> appears here. Review
            answers, download the PDF resume, and accept candidates to send their Digital Agreement.
          </p>
        </div>

        <Link
          href="/admin/agreements"
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0B2545] hover:bg-[#1565C0] px-5 py-3 text-xs font-semibold text-white shadow-2xs transition-colors shrink-0"
        >
          <FileCheck2 className="w-4 h-4" />
          <span>Open 30 Digital Agreements Studio</span>
        </Link>
      </div>

      {/* 4-Step Automation Explained */}
      <div className="rounded-3xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="rounded-2xl bg-white border border-[#DFE7EF] p-4 space-y-1">
          <span className="font-mono font-bold text-[#1565C0]">STEP 01 · APPLY</span>
          <p className="font-bold text-[#0B2545]">Saved from /jobs</p>
          <p className="text-[#475569]">
            Submitted applications store tier answers + PDF resumes here and send confirmation emails.
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#DFE7EF] p-4 space-y-1">
          <span className="font-mono font-bold text-[#1565C0]">STEP 02 · ACCEPT</span>
          <p className="font-bold text-[#0B2545]">Send Digital Agreement</p>
          <p className="text-[#475569]">
            Click Accept &amp; Send Agreement to open the matched agreement template pre-filled.
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#DFE7EF] p-4 space-y-1">
          <span className="font-mono font-bold text-[#1565C0]">STEP 03 · E-SIGN</span>
          <p className="font-bold text-[#0B2545]">Candidate Signs Online</p>
          <p className="text-[#475569]">
            Candidate signs via private link (/agreement/[token]) with SHA-256 tamper-evident seal.
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#DFE7EF] p-4 space-y-1">
          <span className="font-mono font-bold text-[#1565C0]">STEP 04 · AUTO-PROVISION</span>
          <p className="font-bold text-[#0B2545]">Staff Workspace Created</p>
          <p className="text-[#475569]">
            Role workspace + permissions activate automatically, login email is sent, and /jobs locks the seat.
          </p>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#DFE7EF] bg-white p-12 text-center space-y-2">
          <Sparkles className="w-8 h-8 text-[#94A3B8] mx-auto" />
          <p className="text-sm font-bold text-[#0B2545]">No Careers Applications Yet</p>
          <p className="text-xs text-[#64748B]">
            Once candidates submit applications on /jobs, they will appear here ready for resume
            review and Digital Agreement dispatch.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {rows.map((app) => {
            const msg = String(app.message || "");
            const resumeMatch = msg.match(/^RESUME_PATH:\s*(.+)$/m);
            const agreementMatch = msg.match(/^AGREEMENT_TYPE:\s*(.+)$/m);
            const resumePath = resumeMatch?.[1]?.trim();
            const agreementType = agreementMatch?.[1]?.trim() || "employment-agreement";
            const sentAgreement = agreementByLeadId.get(String(app.id));

            const acceptHref = `/admin/agreements/new/${encodeURIComponent(
              agreementType
            )}?name=${encodeURIComponent(String(app.name || ""))}&email=${encodeURIComponent(
              String(app.email || "")
            )}&phone=${encodeURIComponent(String(app.phone || ""))}&role=${encodeURIComponent(
              String(app.company || "")
            )}&leadId=${encodeURIComponent(String(app.id))}`;

            return (
              <div
                key={app.id}
                className="rounded-3xl border border-[#DFE7EF] bg-white p-6 shadow-2xs space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-0.5 text-[11px] font-bold text-[#1565C0]">
                        {app.company || "Leadership Role"}
                      </span>
                      <span className="font-mono text-[11px] text-[#64748B]">
                        {formatIST(app.created_at)}
                      </span>
                      {sentAgreement && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase border ${
                            sentAgreement.status === "signed"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Agreement {sentAgreement.status} ({sentAgreement.reference_code})
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-bold text-[#0B2545]">{app.name}</h2>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#475569]">
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#1565C0]" />
                        {app.email}
                      </span>
                      {app.phone && (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-[#1565C0]" />
                          {app.phone}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {resumePath && (
                      <a
                        href={`/api/admin/careers/resume?path=${encodeURIComponent(resumePath)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] hover:bg-[#DBEAFE] px-4 py-2.5 text-xs font-semibold text-[#1565C0] transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Download Resume PDF</span>
                      </a>
                    )}
                    <Link
                      href={`/admin/leads/${app.id}`}
                      className="inline-flex items-center gap-1.5 rounded-2xl border border-[#DFE7EF] bg-white hover:bg-[#F8FAFC] px-4 py-2.5 text-xs font-semibold text-[#0B2545] transition-colors"
                    >
                      <span>View Dossier</span>
                    </Link>
                    {sentAgreement ? (
                      <Link
                        href={`/agreement/${sentAgreement.secure_token}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white transition-colors"
                      >
                        <span>Open Agreement ({sentAgreement.status})</span>
                      </Link>
                    ) : (
                      <Link
                        href={acceptHref}
                        className="inline-flex items-center gap-1.5 rounded-2xl bg-[#0B2545] hover:bg-[#1565C0] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors"
                      >
                        <span>Accept &amp; Send Agreement</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>

                <details className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-4 text-xs">
                  <summary className="cursor-pointer font-semibold text-[#0B2545]">
                    Inspect Screening Answers &amp; Application Payload
                  </summary>
                  <pre className="mt-3 whitespace-pre-wrap font-mono text-[11px] text-[#334155] leading-relaxed">
                    {msg}
                  </pre>
                </details>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
