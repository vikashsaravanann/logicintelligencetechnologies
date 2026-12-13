import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth/session";
import { listDigitalAgreements, listDigitalAgreementsForStaff } from "@/lib/agreements/db";
import { AgreementsStudioView } from "@/components/agreements/AgreementsStudioView";

export const dynamic = "force-dynamic";

export default async function StaffAgreementsStudioPage() {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  if (!["super_admin", "admin", "operations"].includes(session.role)) {
    redirect("/staff/dashboard?notice=agreements-restricted");
  }

  // Super Admin sees everything; other staff see only their own and their assigned clients' agreements.
  const agreements =
    session.role === "super_admin" ? await listDigitalAgreements(100) : await listDigitalAgreementsForStaff(session.userId, 100);

  return (
    <AgreementsStudioView
      agreements={agreements}
      basePath="/staff/agreements"
      backHref="/staff/dashboard"
      backLabel="Back to Workspace"
    />
  );
}
