import { redirect } from "next/navigation";
import { requireStaffCapability } from "@/lib/auth/staff-portal";

export const dynamic = "force-dynamic";

export default async function StaffAutomationsPage() {
  await requireStaffCapability("automations.read", "/staff/automations");
  redirect("/admin/automations");
}
