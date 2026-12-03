import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth/session";
import { listDigitalAgreements } from "@/lib/agreements/db";
import { AgreementsStudioView } from "@/components/agreements/AgreementsStudioView";

export const dynamic = "force-dynamic";

export default async function StaffAgreementsStudioPage() {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  if (!["super_admin", "admin", "operations"].includes(session.role)) {
    redirect("/staff/dashboard?notice=agreements-restricted");
  }

  const agreements = await listDigitalAgreements(100);

  return (
    <AgreementsStudioView
      agreements={agreements}
      basePath="/staff/agreements"
      backHref="/staff/dashboard"
      backLabel="Back to Workspace"
    />
  );
}
