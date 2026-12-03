import Link from "next/link";
import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth/session";
import { listDigitalAgreements } from "@/lib/agreements/db";
import { ALL_30_AGREEMENTS, ExtendedAgreementCategory } from "@/lib/agreements/extended-catalog";
import { FileCheck2, Plus, ExternalLink, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

const CATEGORY_ORDER: Array<{ key: ExtendedAgreementCategory; label: string; desc: string }> = [
  {
    key: "client_commercial",
    label: "Client, Commercial & Engagement Agreements (10)",
    desc: "SOW, Commercial Proposal, Onboarding Guide, Tech Spec, Acceptance, Change Request, Maintenance SLA, DPA, NDA & MoU.",
  },
  {
    key: "executive_leadership",
    label: "Executive, Co-Founder & Leadership Agreements (6)",
    desc: "Co-Founder Agreement, C-Suite CXO Employment, Executive LOI & 90-Day Trial, ESOP Vesting, Board Advisor & Non-Compete.",
  },
  {
    key: "staff_hr",
    label: "Full-Time Staff & HR Agreements (8)",
    desc: "Offer Letter, Full-Time Employment, Probation Charter, Employee NDA, IP Assignment, Remote/Device Security, AUP & DPDP Undertaking.",
  },
  {
    key: "contractor_partner",
    label: "Contractors, Digital Marketing & Intern Agreements (6)",
    desc: "Contractor MSA, Digital Marketing / Social Media Handler, AI Consultant, Internship, Commission Partner & Exit Release.",
  },
];

export default async function StaffAgreementsStudioPage() {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  if (!["super_admin", "admin", "operations"].includes(session.role)) {
    redirect("/staff/dashboard?notice=agreements-restricted");
  }

  const agreements = await listDigitalAgreements(100);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#121826] p-6 sm:p-10">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DFE7EF] pb-6">
          <div>
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#1565C0] mb-2">
              <span aria-hidden className="h-px w-5 bg-[#1565C0]/60" />
              100% Digital Agreements Studio (30 Templates)
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121826] tracking-tight">
              Digital Agreements &amp; E-Sign Dispatch
            </h1>
            <p className="text-sm text-[#52677C] mt-1">
              Create, customize, and dispatch any of our 30 comprehensive 10–12 page digital agreements with SHA-256 tamper verification.
            </p>
          </div>
          <Link
            href="/staff/dashboard"
            className="inline-flex items-center justify-center rounded-xl border border-[#DFE7EF] bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0B2545] hover:bg-slate-50"
          >
            Back to Command Center
          </Link>
        </div>

        {/* Live Sent & Signed Agreements Tracker */}
        <section className="rounded-3xl border border-[#DFE7EF] bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-lg font-bold text-[#121826] flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-[#1565C0]" />
              Dispatched &amp; Signed Agreements ({agreements.length})
            </h2>
          </div>

          {agreements.length === 0 ? (
            <p className="text-sm text-[#52677C] py-4">
              No digital agreements dispatched yet. Choose any template below to create and send one.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DFE7EF] text-[#52677C] font-mono uppercase">
                    <th className="py-3 pr-4">Reference</th>
                    <th className="py-3 pr-4">Agreement</th>
                    <th className="py-3 pr-4">Recipient</th>
                    <th className="py-3 pr-4">Role / Org</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3">Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFE7EF]">
                  {agreements.map((a) => (
                    <tr key={a.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 pr-4 font-mono font-semibold text-[#0B2545]">{a.reference_code}</td>
                      <td className="py-3 pr-4 font-semibold text-[#121826]">{a.title}</td>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-[#121826]">{a.recipient_name}</div>
                        <div className="text-[#52677C]">{a.recipient_email}</div>
                      </td>
                      <td className="py-3 pr-4 text-[#52677C]">
                        {a.recipient_role} ({a.recipient_org})
                      </td>
                      <td className="py-3 pr-4">
                        {a.status === "signed" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                            <ShieldCheck className="w-3 h-3" /> SIGNED · SHA-256
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-[#E7F3FF] border border-[#BFDBFE] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#1565C0] uppercase">
                            {a.status}
                          </span>
                        )}
                      </td>
                      <td className="py-3">
                        <Link
                          href={`/agreement/${a.secure_token}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 font-mono font-semibold text-[#1565C0] hover:underline"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* All 30 Agreement Templates by Category */}
        <div className="space-y-8">
          {CATEGORY_ORDER.map((cat) => {
            const items = ALL_30_AGREEMENTS.filter((a) => a.category === cat.key);
            return (
              <section key={cat.key} className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-[#121826]">{cat.label}</h2>
                  <p className="text-xs text-[#52677C]">{cat.desc}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {items.map((tpl) => (
                    <Link
                      key={tpl.type}
                      href={`/staff/agreements/new/${tpl.type}`}
                      className="group rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-xs hover:border-[#1565C0] transition-all flex flex-col justify-between gap-4"
                    >
                      <div>
                        <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-wider text-[#1565C0] bg-[#E7F3FF] px-2.5 py-0.5 rounded-full mb-2">
                          {tpl.code} · {tpl.referencePrefix}
                        </span>
                        <h3 className="text-sm font-bold text-[#121826] group-hover:text-[#1565C0] transition-colors">
                          {tpl.title}
                        </h3>
                        <p className="text-xs text-[#52677C] mt-1 leading-relaxed">{tpl.subtitle}</p>
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B2545] group-hover:text-[#1565C0]">
                        <Plus className="w-3.5 h-3.5" />
                        <span>Create &amp; Send Agreement</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
