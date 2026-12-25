import Link from "next/link";
import { ArrowRight, BadgeCheck, CheckCircle2 } from "lucide-react";
import { WhenSent } from "@/components/shared/AlreadySent";
import { getJobCategory, ROLE_WORK_MODE, type OpenLeadershipRole } from "@/data/jobsRolesData";
import type { FilledRoleMember } from "@/lib/jobs/filled-roles";

/** One open role. Used on /jobs search results and on every category page. */
export function RoleCard({ role, filled }: { role: OpenLeadershipRole; filled?: FilledRoleMember }) {
  const category = getJobCategory(role.tier);
  return (
    <article className="flex h-full flex-col rounded-3xl border border-[#DFE7EF] bg-white p-6 shadow-2xs transition-all hover:border-[#6D4AFF]/50 hover:shadow-md">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6D4AFF]">
        {category?.label ?? role.tierLabel} · {ROLE_WORK_MODE}
      </p>
      <h3 className="mt-2 text-base font-bold leading-snug text-[#0B2545]">{role.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-[#475569]">{role.summary}</p>

      <ul className="mt-4 space-y-2 border-t border-[#F1F5F9] pt-4">
        {role.deliverables.map((item) => (
          <li key={item} className="flex items-start gap-2 text-xs text-[#334155]">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1565C0]" aria-hidden />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      <dl className="mt-auto space-y-2 border-t border-[#DFE7EF] pt-4 text-[11px]">
        <div className="mt-4 flex items-start justify-between gap-3">
          <dt className="shrink-0 text-[#64748B]">Reports to</dt>
          <dd className="text-right font-semibold text-[#0B2545]">{role.reportsTo}</dd>
        </div>
        <div className="flex items-start justify-between gap-3">
          <dt className="shrink-0 text-[#64748B]">Pay</dt>
          <dd className="text-right font-semibold text-[#0B2545]">{role.compensation}</dd>
        </div>
      </dl>

      <div className="pt-4">
        {filled ? (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3">
            <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">Role filled</p>
              <p className="truncate text-xs font-semibold text-[#0B2545]">{filled.fullName}</p>
            </div>
          </div>
        ) : (
          <WhenSent
            form={`job:${role.id}`}
            sent={
              <Link href={`/jobs/apply/${role.id}`} className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 text-sm font-semibold text-emerald-900">
                <CheckCircle2 className="h-4 w-4" aria-hidden /> You have applied
              </Link>
            }
          >
            <Link href={`/jobs/apply/${role.id}`} className="lit-btn-pay w-full">
              <span>Apply for Role</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </WhenSent>
        )}
      </div>
    </article>
  );
}

export default RoleCard;
