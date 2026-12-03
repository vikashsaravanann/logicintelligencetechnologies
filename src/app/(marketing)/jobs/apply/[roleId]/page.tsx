import { notFound } from "next/navigation";
import { OPEN_ROLES } from "@/data/jobsRolesData";
import { getExtendedAgreement } from "@/lib/agreements/extended-catalog";
import { RoleApplyFormClient } from "./RoleApplyFormClient";

export function generateStaticParams() {
  return OPEN_ROLES.map((role) => ({ roleId: role.id }));
}

export default async function RoleApplyPage({
  params,
}: {
  params: Promise<{ roleId: string }>;
}) {
  const { roleId } = await params;
  const role = OPEN_ROLES.find((r) => r.id === roleId);
  if (!role) notFound();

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
