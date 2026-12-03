import { redirect } from "next/navigation";
import { requireStaffCapability } from "@/lib/auth/staff-portal";

export const dynamic = "force-dynamic";

export default async function StaffSEOPage() {
  await requireStaffCapability("seo.read", "/staff/seo");
  redirect("/admin/seo");
}
