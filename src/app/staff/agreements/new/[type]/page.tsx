import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth/session";
import { getExtendedAgreement } from "@/lib/agreements/extended-catalog";
import CreateAgreementClient from "./CreateAgreementClient";

export const dynamic = "force-dynamic";

export default async function NewAgreementByTypePage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  if (!["super_admin", "admin", "operations"].includes(session.role)) {
    redirect("/staff/dashboard?notice=agreements-restricted");
  }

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
      backHref="/staff/agreements"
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
