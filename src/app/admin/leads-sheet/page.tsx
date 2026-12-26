import { Suspense } from "react";
import type { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { AdminPageHeader } from "../components/ui";
import { BlockNotice } from "./BlockNotice";
import { LeadsSheet } from "./LeadsSheet";

export const metadata: Metadata = {
  title: "Leads Sheet | Admin | Logic Intelligence Technologies",
  description: "Businesses with a fault on their website: what to do next, letters and numbers.",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

/** The page itself loads no leads: the browser reads them directly from the database, under the same rules. */
export default async function LeadsSheetPage() {
  await requireCapabilityPage("outreach.read", "/admin/leads-sheet");
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Leads Sheet" />
      <Suspense fallback={null}><BlockNotice /></Suspense>
      <LeadsSheet />
    </div>
  );
}
