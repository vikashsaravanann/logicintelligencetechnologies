import Link from "next/link";
import { AdminPageHeader, adminButton } from "@/components/portal/ui";
import { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { AdminBackLink } from "../components/AdminBackLink";
import { StaffWorkPanel } from "../components/StaffWorkPanel";
import { listStaffWork } from "@/lib/staff/work";
import { listQuotations } from "@/lib/quotations/db";
import { QuotationRegistryClient } from "./quotation-registry-client";

export const metadata: Metadata = {
  title: "Quotations | Admin | Logic Intelligence Technologies",
  description: "Manage professional IT services quotations, service catalog pricing, dual-milestone splits, and client sign-offs.",
  robots: {
    index: false,
    follow: false,
  },
};

export const revalidate = 0;

export default async function AdminQuotationsPage() {
  await requireCapabilityPage("proposals.read", "/admin/quotations");

  const [{ quotations }, staffDrafts] = await Promise.all([listQuotations({ limit: 500 }), listStaffWork("draft")]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Command Center" />}
        title="Quotations"
        description="Build itemised quotes, send them to clients, and track acceptance and payment."
        actions={
          <>
            <Link href="/admin/quotations/catalog" className={adminButton("secondary")}>
              Price list
            </Link>
            <Link href="/admin/quotations/coupons" className={adminButton("secondary")}>
              Coupons
            </Link>
            <Link href="/admin/quotations/new" className={adminButton("primary")}>
              New quotation
            </Link>
          </>
        }
      />

      <StaffWorkPanel kind="draft" items={staffDrafts} />

      {/* Main Registry Client View */}
      <QuotationRegistryClient initialQuotations={quotations} />
    </div>
  );
}
