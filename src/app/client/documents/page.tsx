import type { Metadata } from "next";
import { Download, FileText, Lock, PenLine } from "lucide-react";
import BackButton from "@/components/navigation/back-button";
import { AdminEmpty, AdminPageHeader, AdminPill, AdminTable, adminButton, type AdminColumn } from "@/components/portal/ui";
import { getPortalContext } from "@/lib/client-portal/data";
import { listClientDocuments, type ClientDocument } from "@/lib/client-portal/documents";
import { formatIST } from "@/lib/format/datetime";

export const metadata: Metadata = {
  title: "Documents | Client Portal | Logic Intelligence Technologies",
  description: "Your agreements, proposals, invoices, receipts and project documents.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const columns: AdminColumn<ClientDocument>[] = [
  {
    label: "Document",
    cell: (d) => (
      <div className="flex items-start gap-3">
        <FileText aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[#1565C0]" />
        <div className="min-w-0">
          <p className="break-words font-semibold text-[var(--lit-navy,#0B2545)]">{d.name}</p>
          <p className="text-xs text-[var(--lit-text-muted,#52677C)]">{d.reference}</p>
        </div>
      </div>
    ),
  },
  { label: "Type", cell: (d) => d.kind },
  { label: "Date", cell: (d) => formatIST(d.date, "date") },
  { label: "Status", cell: (d) => <AdminPill tone={d.status.startsWith("Waiting") ? "amber" : "green"}>{d.status}</AdminPill> },
  {
    label: "Action",
    align: "right",
    cell: (d) => {
      const sign = d.href.startsWith("/agreement/");
      const Icon = sign ? PenLine : Download;
      return (
        <a href={d.href} target="_blank" rel="noopener noreferrer" className={adminButton(sign ? "primary" : "secondary", "sm")}>
          <Icon aria-hidden className="h-3.5 w-3.5" />
          {sign ? "Read and sign" : "Open PDF"}
        </a>
      );
    },
  },
];

export default async function ClientDocumentsPage() {
  const { user } = await getPortalContext("/client/documents");
  const { documents, incomplete } = await listClientDocuments(user);
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader
        back={<BackButton fallbackHref="/client/dashboard" label="Back to Dashboard" inline />}
        title="Documents"
        description="Your agreements, proposals, invoices, receipts and project documents, newest first."
      />
      {incomplete ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Some documents could not be loaded. Please open this page again in a moment.</p> : null}
      <AdminTable
        rows={documents}
        columns={columns}
        rowKey={(d) => `${d.kind}-${d.id}`}
        empty={<AdminEmpty title="No documents yet" body="Agreements, proposals, invoices and receipts appear here as soon as we send them to you." />}
      />
      <p className="flex items-start gap-2 text-xs leading-relaxed text-[var(--lit-text-muted,#52677C)]">
        <Lock aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Only you and Logic&nbsp;Intelligence&nbsp;Technologies can see this list. Every document checks your sign-in or your personal link before it opens.
      </p>
    </div>
  );
}
