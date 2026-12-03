import { notFound } from "next/navigation";
import { requireCapabilityPage } from "@/lib/auth/session";
import { getExtendedAgreement } from "@/lib/agreements/extended-catalog";
import CreateAgreementClient from "@/app/staff/agreements/new/[type]/CreateAgreementClient";

export const dynamic = "force-dynamic";

export default async function AdminNewAgreementByTypePage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireCapabilityPage("proposals.read", "/admin/agreements");

  const { type } = await params;
  const def = getExtendedAgreement(type);
  if (!def) notFound();

  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? sp[k] : undefined);

  return (
    <CreateAgreementClient
      agreementType={def.type}
      code={def.code}
      title={def.title}
      subtitle={def.subtitle}
      categoryLabel={def.categoryLabel}
      defaultRoleLabel={def.defaultRoleLabel}
      backHref="/admin/agreements"
      prefill={{
        name: str("name"),
        email: str("email"),
        phone: str("phone"),
        role: str("role"),
        org: str("org"),
        leadId: str("leadId"),
      }}
    />
  );
}
