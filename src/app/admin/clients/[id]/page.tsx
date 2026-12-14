import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { formatIST } from "@/lib/format/datetime";
import { formatPaise } from "@/config/catalog";
import { getDocumentType } from "@/config/documents";
import { ENGAGEMENT_STEP_COUNT, stepForStage, type StageKey } from "@/lib/engagements/types";
import {
  AdminCard,
  AdminEmpty,
  AdminPageHeader,
  AdminPill,
  AdminStat,
  AdminTable,
  adminButton,
  statusTone,
  type AdminColumn,
} from "@/components/portal/ui";
import { AdminBackLink } from "../../components/AdminBackLink";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const { data } = UUID.test(id)
    ? await supabaseAdmin.from("clients").select("legal_name").eq("id", id).maybeSingle()
    : { data: null };
  return {
    title: `${data?.legal_name ?? "Client"} | Clients | Admin`,
    robots: { index: false, follow: false },
  };
}

interface EngagementRow {
  id: string;
  engagement_ref: string;
  project_title: string;
  status: string;
  current_stage: StageKey;
  created_at: string;
}
interface OrderRow {
  id: string;
  order_reference: string;
  item_name: string;
  total_paise: number;
  status: string;
  paid_at: string | null;
  created_at: string;
  invoice_id: string | null;
  receipt_id: string | null;
}
interface ContractRow {
  id: string;
  reference: string;
  contract_type: string;
  status: string;
  signatory_name: string | null;
  signed_at: string | null;
}
interface DocumentRow {
  id: string;
  doc_type: string;
  reference: string;
  title: string;
  status: string;
  created_at: string;
}

export default async function ClientDetailPage({ params }: Props) {
  await requireCapabilityPage("clients.read", "/admin/clients");
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  // Every query below is filtered to this one client.
  const [clientRes, engagementsRes, ordersRes, contractsRes, documentsRes] = await Promise.all([
    supabaseAdmin
      .from("clients")
      .select("id, client_code, legal_name, display_name, contact_name, contact_email, status, created_at")
      .eq("id", id)
      .maybeSingle(),
    supabaseAdmin
      .from("client_engagements")
      .select("id, engagement_ref, project_title, status, current_stage, created_at")
      .eq("client_id", id)
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("payment_orders")
      .select("id, order_reference, item_name, total_paise, status, paid_at, created_at, invoice_id, receipt_id")
      .eq("client_id", id)
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("client_contracts")
      .select("id, reference, contract_type, status, signatory_name, signed_at")
      .eq("client_id", id)
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("client_documents")
      .select("id, doc_type, reference, title, status, created_at")
      .eq("client_id", id)
      .order("created_at", { ascending: false }),
  ]);

  const client = clientRes.data;
  if (!client) notFound();

  const engagements = (engagementsRes.data ?? []) as EngagementRow[];
  const orders = (ordersRes.data ?? []) as OrderRow[];
  const contracts = (contractsRes.data ?? []) as ContractRow[];
  const documents = (documentsRes.data ?? []) as DocumentRow[];
  const paidTotal = orders.filter((o) => o.status === "paid").reduce((s, o) => s + Number(o.total_paise), 0);

  const projectCols: AdminColumn<EngagementRow>[] = [
    {
      label: "Project",
      cell: (e) => (
        <div className="min-w-0">
          <Link href={`/admin/engagements/${e.id}`} className="font-semibold text-[var(--lit-navy,#0B2545)] hover:text-[#1565C0]">
            {e.project_title}
          </Link>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--lit-text-muted,#52677C)]">{e.engagement_ref}</p>
        </div>
      ),
    },
    {
      label: "Step",
      cell: (e) => {
        const step = stepForStage(e.current_stage);
        return (
          <span className="text-xs">
            {step.step}/{ENGAGEMENT_STEP_COUNT} · {step.title}
          </span>
        );
      },
    },
    { label: "Status", cell: (e) => <AdminPill tone={statusTone(e.status)}>{e.status}</AdminPill> },
    { label: "Started", cell: (e) => <span className="text-xs text-[var(--lit-text-muted,#52677C)]">{formatIST(e.created_at, "date")}</span> },
    {
      label: "Actions",
      align: "right",
      cell: (e) => (
        <Link href={`/admin/engagements/${e.id}`} className={adminButton("secondary", "sm")}>
          Open
        </Link>
      ),
    },
  ];

  const orderCols: AdminColumn<OrderRow>[] = [
    {
      label: "Item",
      cell: (o) => (
        <div className="min-w-0">
          <p className="font-semibold text-[var(--lit-navy,#0B2545)]">{o.item_name}</p>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--lit-text-muted,#52677C)]">{o.order_reference}</p>
        </div>
      ),
    },
    { label: "Amount", cell: (o) => <span className="tabular-nums">{formatPaise(Number(o.total_paise))}</span> },
    { label: "Status", cell: (o) => <AdminPill tone={statusTone(o.status)}>{o.status}</AdminPill> },
    { label: "Date", cell: (o) => <span className="text-xs text-[var(--lit-text-muted,#52677C)]">{formatIST(o.paid_at ?? o.created_at, "date")}</span> },
    {
      label: "Documents",
      align: "right",
      cell: (o) => (
        <>
          {o.invoice_id ? (
            <a href={`/api/documents/invoice/${o.invoice_id}/pdf`} className={adminButton("secondary", "sm")}>
              Invoice
            </a>
          ) : null}
          {o.receipt_id ? (
            <a href={`/api/documents/receipt/${o.receipt_id}/pdf`} className={adminButton("secondary", "sm")}>
              Receipt
            </a>
          ) : null}
          {!o.invoice_id && !o.receipt_id ? <span className="text-xs text-slate-400">—</span> : null}
        </>
      ),
    },
  ];

  const contractCols: AdminColumn<ContractRow>[] = [
    {
      label: "Contract",
      cell: (c) => (
        <div>
          <p className="font-semibold text-[var(--lit-navy,#0B2545)]">{c.contract_type}</p>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--lit-text-muted,#52677C)]">{c.reference}</p>
        </div>
      ),
    },
    { label: "Status", cell: (c) => <AdminPill tone={statusTone(c.status)}>{c.status}</AdminPill> },
    {
      label: "Signed",
      cell: (c) => (
        <span className="text-xs text-[var(--lit-text-muted,#52677C)]">
          {c.signed_at ? `${c.signatory_name ?? "Signatory"} · ${formatIST(c.signed_at, "date")}` : "Not signed yet"}
        </span>
      ),
    },
    {
      label: "Actions",
      align: "right",
      cell: (c) =>
        c.status === "signed" ? (
          <span className="text-xs text-slate-400">—</span>
        ) : (
          <Link href={`/admin/contracts/${c.id}/record-signature`} className={adminButton("primary", "sm")}>
            Record signature
          </Link>
        ),
    },
  ];

  const documentCols: AdminColumn<DocumentRow>[] = [
    {
      label: "Document",
      cell: (d) => (
        <div className="min-w-0">
          <Link href={`/admin/documents/${d.id}`} className="font-semibold text-[var(--lit-navy,#0B2545)] hover:text-[#1565C0]">
            {d.title}
          </Link>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--lit-text-muted,#52677C)]">{d.reference}</p>
        </div>
      ),
    },
    { label: "Type", cell: (d) => <span className="text-xs">{getDocumentType(d.doc_type)?.name ?? d.doc_type}</span> },
    { label: "Status", cell: (d) => <AdminPill tone={statusTone(d.status)}>{d.status}</AdminPill> },
    {
      label: "Actions",
      align: "right",
      cell: (d) => (
        <Link href={`/admin/documents/${d.id}`} className={adminButton("secondary", "sm")}>
          Open
        </Link>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/clients" label="Clients" />}
        title={client.legal_name}
        description={[client.client_code, client.contact_name, client.contact_email].filter(Boolean).join(" · ")}
        actions={
          <>
            <AdminPill tone={statusTone(client.status)}>{client.status}</AdminPill>
            {client.contact_email ? (
              <a href={`mailto:${client.contact_email}`} className={adminButton("secondary")}>
                Email client
              </a>
            ) : null}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat label="Projects" value={engagements.length} />
        <AdminStat label="Paid online" value={formatPaise(paidTotal)} tone={paidTotal ? "good" : "default"} />
        <AdminStat label="Contracts" value={contracts.length} hint={`${contracts.filter((c) => c.status === "signed").length} signed`} />
        <AdminStat label="Client since" value={formatIST(client.created_at, "date")} />
      </div>

      <AdminCard title="Projects">
        <AdminTable rows={engagements} columns={projectCols} rowKey={(e) => e.id} empty={<AdminEmpty title="No projects yet" />} />
      </AdminCard>

      <AdminCard title="Payments">
        <AdminTable rows={orders} columns={orderCols} rowKey={(o) => o.id} empty={<AdminEmpty title="No payments yet" />} />
      </AdminCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminCard title="Contracts">
          <AdminTable rows={contracts} columns={contractCols} rowKey={(c) => c.id} empty={<AdminEmpty title="No contracts on file" />} />
        </AdminCard>
        <AdminCard title="Documents">
          <AdminTable rows={documents} columns={documentCols} rowKey={(d) => d.id} empty={<AdminEmpty title="No documents yet" />} />
        </AdminCard>
      </div>
    </div>
  );
}
