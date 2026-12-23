import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck } from "lucide-react";
import { OPEN_ROLES } from "@/data/jobsRolesData";
import { getExtendedAgreement } from "@/lib/agreements/extended-catalog";
import { getFilledRolesMap } from "@/lib/jobs/filled-roles";
import { RoleApplyFormClient } from "./RoleApplyFormClient";
import { pageMetadata } from "@/lib/seo/metadata";
import type { Metadata } from "next";

// Filled-role badges refresh hourly, and at once when a role is filled (see invalidateFilledRolesCache).
export const revalidate = 3600;

export function generateStaticParams() {
  return OPEN_ROLES.map((role) => ({ roleId: role.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ roleId: string }> }): Promise<Metadata> {
  const { roleId } = await params;
  const role = OPEN_ROLES.find((r) => r.id === roleId);
  if (!role) return { robots: { index: false, follow: false } };
  return pageMetadata({
    path: `/jobs/apply/${role.id}`,
    title: `${role.title} | Careers at Logic Intelligence Technologies`,
    description: role.summary.length > 160 ? `${role.summary.slice(0, 157).trimEnd()}…` : role.summary,
  });
}

export default async function RoleApplyPage({
  params,
}: {
  params: Promise<{ roleId: string }>;
}) {
  const { roleId } = await params;
  const role = OPEN_ROLES.find((r) => r.id === roleId);
  if (!role) notFound();

  const filledRoles = await getFilledRolesMap();
  const filledMember = filledRoles[role.id];

  if (filledMember) {
    return (
      <main className="min-h-screen bg-[#F8FAFC] text-[#121826] pt-28 pb-20 px-4 sm:px-6">
        <div className="mx-auto max-w-2xl space-y-6">
          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 rounded-2xl border border-[#DFE7EF] bg-white px-4 py-2 text-xs font-semibold text-[#0B2545] shadow-2xs hover:border-[#1565C0] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Open Roles</span>
          </Link>

          <div className="rounded-3xl border border-emerald-200 bg-white p-8 sm:p-10 shadow-xs ring-1 ring-emerald-200 text-center space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
              <BadgeCheck className="w-4 h-4 text-emerald-600" />
              Seat Filled &amp; Allocated
            </span>

            <div className="flex flex-col items-center gap-3">
              {filledMember.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={filledMember.avatarUrl}
                  alt={filledMember.fullName}
                  className="w-20 h-20 rounded-full object-cover border-2 border-emerald-300 shadow-xs"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-[#0B2545] text-white flex items-center justify-center text-xl font-bold shadow-xs">
                  {filledMember.fullName
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
              <div>
                <h1 className="text-2xl font-bold text-[#0B2545]">{filledMember.fullName}</h1>
                <p className="text-sm font-semibold text-[#1565C0] mt-0.5">
                  {filledMember.jobTitle}
                </p>
              </div>
            </div>

            <p className="text-sm text-[#475569] leading-relaxed max-w-lg mx-auto">
              This leadership seat has been filled and its Staff Workspace is active. Please explore
              our remaining open roles on the careers directory.
            </p>

            <div className="pt-2">
              <Link
                href="/jobs"
                className="inline-flex items-center justify-center rounded-2xl bg-[#0B2545] hover:bg-[#1565C0] px-6 py-3 text-xs font-semibold text-white shadow-xs transition-colors"
              >
                View Open Positions
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const agreementDef = getExtendedAgreement(role.recommendedAgreementType);
  const agreementTitle = agreementDef?.title || "Standard Employment & Confidentiality Agreement";
  const agreementSubtitle =
    agreementDef?.subtitle ||
    "Covers role deliverables, IP assignment, confidentiality, and DPDP data protection.";

  return (
    <RoleApplyFormClient
      role={role}
      agreementTitle={agreementTitle}
      agreementSubtitle={agreementSubtitle}
    />
  );
}
