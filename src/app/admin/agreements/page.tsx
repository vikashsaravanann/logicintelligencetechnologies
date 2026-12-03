import { requireCapabilityPage } from "@/lib/auth/session";
import { listDigitalAgreements } from "@/lib/agreements/db";
import { AgreementsStudioView } from "@/components/agreements/AgreementsStudioView";

export const dynamic = "force-dynamic";

export default async function AdminAgreementsPage() {
  await requireCapabilityPage("proposals.read", "/admin/agreements");
  const agreements = await listDigitalAgreements(100);

  return (
    <AgreementsStudioView
      agreements={agreements}
      basePath="/admin/agreements"
      backHref="/admin/command-center"
      backLabel="Back to Command Center"
    />
  );
}
