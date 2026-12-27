import { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireCapabilityPage } from "@/lib/auth/session";
import { getQuotationDetails } from "@/lib/quotations/service";
import { projectMissing } from "@/lib/engagements/from-quotation";
import { adminButton } from "@/components/portal/ui";
import { FormPendingSpinner } from "@/components/ui/form-pending-spinner";
import { createProjectFromQuotation } from "./project-actions";
import { QuotationDetailClient } from "./quotation-detail-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { id } = await props.params;
  const data = await getQuotationDetails(id);

  if (!data) {
    return {
      title: "Quotation Not Found | Admin | Logic Intelligence Technologies",
    };
  }

  return {
    title: `${data.quotation.quotation_ref} — ${data.quotation.company_name} | Admin Quotation Suite`,
    description: `Inspect and manage ${data.quotation.quotation_ref} for ${data.quotation.company_name}. Dual 50% milestone billing, PDF generation, and client sign-off.`,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function AdminQuotationDetailPage(props: PageProps) {
  await requireCapabilityPage("proposals.read", "/admin/quotations");

  const { id } = await props.params;
  const data = await getQuotationDetails(id);

  if (!data) {
    notFound();
  }

  return (
    <div className="space-y-4">
      {(await projectMissing(data.quotation)) ? (
        <div role="alert" className="mx-auto flex max-w-7xl flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <p>The client accepted this quotation, but the project is not open yet.</p>
          <form action={createProjectFromQuotation} className="shrink-0">
            <input type="hidden" name="quotationId" value={data.quotation.id} />
            <button type="submit" className={adminButton("primary", "md", "w-full")}>
              <FormPendingSpinner />
              Create the project
            </button>
          </form>
        </div>
      ) : null}
      <QuotationDetailClient initialData={data} />
    </div>
  );
}
