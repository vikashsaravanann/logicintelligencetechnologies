import { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { AdminBackLink } from "../../components/AdminBackLink";
import { listCoupons } from "@/lib/quotations/db";
import { getServiceCatalog } from "@/lib/quotations/db";
import { must } from "@/lib/supabase/read";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { QuotationWizardClient, type QuotationProject } from "./quotation-wizard-client";
import { FilePlus, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Create Quotation | Admin | Logic Intelligence Technologies",
  description: "Choose the services, set the prices and send the quotation.",
  robots: {
    index: false,
    follow: false,
  },
};

export const revalidate = 0;

/** "Make the quotation" on a project page brings the project along. */
async function projectOf(id: string | undefined): Promise<QuotationProject | null> {
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const p = await must(supabaseAdmin.from("client_engagements").select("id, engagement_ref, company_name, contact_name, contact_email, contact_phone, project_title").eq("id", id).maybeSingle());
  if (!p) return null;
  const answers = await must(supabaseAdmin.from("engagement_stages").select("snapshot").eq("engagement_id", id).eq("stage_key", "checklist").maybeSingle());
  const sent = (answers?.snapshot ?? {}) as { what?: unknown; requirements?: { what?: unknown } }, what = sent.requirements?.what ?? sent.what;
  return { id: p.id, ref: p.engagement_ref, business: p.company_name ?? "", name: p.contact_name ?? "", email: p.contact_email, phone: p.contact_phone ?? "", title: p.project_title ?? "", brief: typeof what === "string" ? what.slice(0, 2000) : "" };
}

export default async function AdminNewQuotationPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  await requireCapabilityPage("proposals.write", "/admin/quotations/new");

  const [coupons, catalog, project] = await Promise.all([listCoupons(), getServiceCatalog(), projectOf((await searchParams).project)]);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--lit-border-light,#DFE7EF)]">
        <div>
          <AdminBackLink href="/admin/quotations" label="Quotations" />
          <div className="mt-3 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-blue-200 bg-blue-50 text-[var(--lit-blue,#1565C0)] text-[10px] font-bold uppercase tracking-wider font-mono">
              <FilePlus className="w-3 h-3" />
              7 steps
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-800 text-[10px] font-mono font-medium">
              <ShieldCheck className="w-3 h-3" />
              UDYAM-TN-03-0345274
            </span>
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--lit-navy,#0B2545)]">
            New quotation
          </h1>
          <p className="text-sm text-[var(--lit-text-muted,#52677C)] mt-1">
            Choose from {catalog.length} services, set the prices and send the quotation. The client pays in two halves.
          </p>
        </div>
      </div>

      {/* Creation Wizard */}
      <QuotationWizardClient availableCoupons={coupons} catalog={catalog} project={project} />
    </div>
  );
}
