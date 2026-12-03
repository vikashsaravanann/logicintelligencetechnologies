import Link from "next/link";
import { FileCheck2, Plus, ExternalLink, ShieldCheck } from "lucide-react";
import type { DigitalAgreementRecord } from "@/lib/agreements/db";
import {
  ALL_30_AGREEMENTS,
  type ExtendedAgreementCategory,
} from "@/lib/agreements/extended-catalog";

const CATEGORY_ORDER: Array<{
  key: ExtendedAgreementCategory;
  label: string;
  desc: string;
}> = [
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

interface AgreementsStudioViewProps {
  agreements: DigitalAgreementRecord[];
  basePath: "/admin/agreements" | "/staff/agreements";
  backHref: string;
  backLabel: string;
}

export function AgreementsStudioView({
  agreements,
  basePath,
  backHref,
  backLabel,
}: AgreementsStudioViewProps) {
  return (
    <div className="space-y-8 text-[#121826]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DFE7EF] pb-6">
        <div>
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#1565C0] mb-2">
            <span aria-hidden className="h-px w-5 bg-[#1565C0]/60" />
            100% Digital Agreements Studio (30 Templates)
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2545] tracking-tight">
            Digital Agreements &amp; E-Sign Dispatch
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Create, customize, and dispatch any of our 30 long-form digital agreements with
            SHA-256 verification and automatic Staff Workspace provisioning upon signature.
          </p>
        </div>
        <Link
          href={backHref}
          className="inline-flex items-center justify-center rounded-2xl border border-[#DFE7EF] bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0B2545] hover:bg-[#F8FAFC] transition-colors shrink-0"
        >
          {backLabel}
        </Link>
      </div>

      {/* Live Sent & Signed Agreements Tracker */}
      <section className="rounded-3xl border border-[#DFE7EF] bg-white p-6 shadow-2xs ring-1 ring-[#DFE7EF]">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-lg font-bold text-[#0B2545] flex items-center gap-2">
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
                  <th className="py-3">Portal Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFE7EF]">
                {agreements.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 pr-4 font-mono font-bold text-[#0B2545]">
                      {a.reference_code}
                    </td>
                    <td className="py-3 pr-4 font-semibold">{a.title}</td>
                    <td className="py-3 pr-4">
                      <div>{a.recipient_name}</div>
                      <div className="text-[11px] text-[#52677C]">{a.recipient_email}</div>
                    </td>
                    <td className="py-3 pr-4 text-[#52677C]">
                      {a.recipient_role} · {a.recipient_org}
                    </td>
                    <td className="py-3 pr-4">
                      {a.status === "signed" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                          <ShieldCheck className="w-3 h-3" /> Signed
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                          {a.status}
                        </span>
                      )}
                    </td>
                    <td className="py-3">
                      <Link
                        href={`/agreement/${a.secure_token}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 font-semibold text-[#1565C0] hover:underline"
                      >
                        Open Portal <ExternalLink className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* All 30 Templates Categorized */}
      <div className="space-y-8">
        {CATEGORY_ORDER.map((cat) => {
          const items = ALL_30_AGREEMENTS.filter((item) => item.category === cat.key);
          return (
            <section key={cat.key} className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-[#0B2545]">{cat.label}</h2>
                <p className="text-xs text-[#52677C]">{cat.desc}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((item) => (
                  <div
                    key={item.type}
                    className="rounded-3xl border border-[#DFE7EF] bg-white p-5 shadow-2xs flex flex-col justify-between gap-4 hover:border-[#1565C0] transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-mono text-[11px] font-bold text-[#1565C0] bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-0.5 rounded-full">
                          {item.code}
                        </span>
                        <span className="font-mono text-[10px] text-[#64748B]">
                          12 Sections
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#0B2545]">{item.title}</h3>
                      <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                        {item.subtitle}
                      </p>
                    </div>
                    <Link
                      href={`${basePath}/new/${item.type}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#0B2545] hover:bg-[#1565C0] px-4 py-2.5 text-xs font-semibold text-white transition-colors min-h-[42px]"
                    >
                      <Plus className="w-3.5 h-3.5" /> Create &amp; Send
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
