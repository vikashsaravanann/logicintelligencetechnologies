import { ExportButtons } from "@/app/admin/components/ExportButtons";
import type { Metadata } from "next";
import Link from "next/link";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { formatIST } from "@/lib/format/datetime";
import { formatPaise } from "@/config/catalog";
import {
  AdminEmpty,
  AdminPageHeader,
  AdminPill,
  AdminSearch,
  AdminStat,
  AdminTable,
  AdminTabs,
  adminButton,
  statusTone,
  type AdminColumn,
} from "@/components/portal/ui";
import { AdminBackLink } from "../components/AdminBackLink";

export const metadata: Metadata = {
  title: "Clients | Admin | Logic Intelligence Technologies",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface ClientRow {
  id: string;
  client_code: string;
  legal_name: string;
  display_name: string | null;
  contact_email: string | null;
  status: string;
  created_at: string;
  projects: number;
  paidPaise: number;
}

const STATUSES = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "prospect", label: "Prospect" },
  { id: "paused", label: "Paused" },
  { id: "closed", label: "Closed" },
] as const;

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await requireCapabilityPage("clients.read", "/admin/clients");
  const { status = "all", q = "" } = await searchParams;

  const [{ data, error }, engagements, orders] = await Promise.all([
    supabaseAdmin
      .from("clients")
      .select("id, client_code, legal_name, display_name, contact_email, status, created_at")
      .not("is_fixture", "is", true)
      .order("created_at", { ascending: false })
      .limit(500),
    must(supabaseAdmin.from("client_engagements").select("client_id")),
    must(supabaseAdmin.from("payment_orders").select("client_id, total_paise").eq("status", "paid")),
  ]);

  const projectsBy = new Map<string, number>();
  for (const e of engagements ?? []) {
    if (e.client_id) projectsBy.set(e.client_id, (projectsBy.get(e.client_id) ?? 0) + 1);
  }
  const paidBy = new Map<string, number>();
  for (const o of orders ?? []) {
    if (o.client_id) paidBy.set(o.client_id, (paidBy.get(o.client_id) ?? 0) + Number(o.total_paise));
  }

  const all: ClientRow[] = (data ?? []).map((c) => ({
    ...c,
    projects: projectsBy.get(c.id) ?? 0,
    paidPaise: paidBy.get(c.id) ?? 0,
  }));
  const needle = q.trim().toLowerCase();
  const rows = all.filter(
    (c) =>
      (status === "all" || c.status === status) &&
      (!needle ||
        [c.legal_name, c.display_name, c.contact_email, c.client_code].some((v) => v?.toLowerCase().includes(needle)))
  );
  const count = (s: string) => all.filter((c) => c.status === s).length;
  const totalPaid = all.reduce((sum, c) => sum + c.paidPaise, 0);

  const columns: AdminColumn<ClientRow>[] = [
    {
      label: "Client",
      cell: (c) => (
        <div className="min-w-0">
          <Link href={`/admin/clients/${c.id}`} className="font-semibold text-[var(--lit-navy,#0B2545)] hover:text-[#1565C0]">
            {c.legal_name}
          </Link>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--lit-text-muted,#52677C)]">{c.client_code}</p>
        </div>
      ),
    },
    {
      label: "Email",
      cell: (c) =>
        c.contact_email ? (
          <a href={`mailto:${c.contact_email}`} className="break-all text-xs text-[var(--lit-text-muted,#52677C)] hover:text-[#1565C0]">
            {c.contact_email}
          </a>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
    { label: "Status", cell: (c) => <AdminPill tone={statusTone(c.status)}>{c.status}</AdminPill> },
    { label: "Projects", cell: (c) => <span className="tabular-nums">{c.projects}</span> },
    { label: "Paid", cell: (c) => <span className="tabular-nums">{c.paidPaise ? formatPaise(c.paidPaise) : "—"}</span> },
    { label: "Since", cell: (c) => <span className="text-xs text-[var(--lit-text-muted,#52677C)]">{formatIST(c.created_at, "date")}</span> },
    {
      label: "Actions",
      align: "right",
      cell: (c) => (
        <Link href={`/admin/clients/${c.id}`} className={adminButton("secondary", "sm")}>
          Open
        </Link>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Command Center" />}
        title="Clients"
        description="Every client account, its projects and what it has paid. Accounts are created when a client pays online or accepts a quotation."
        actions={
          <>
            <ExportButtons kind="clients" />
            <Link href="/admin/engagements" className={adminButton("secondary")}>
              Engagements
            </Link>
            <Link href="/admin/payments" className={adminButton("secondary")}>
              Payments
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat label="Active clients" value={error ? "—" : count("active")} href="/admin/clients?status=active" tone="good" />
        <AdminStat label="Prospects" value={error ? "—" : count("prospect")} href="/admin/clients?status=prospect" />
        <AdminStat label="Total clients" value={error ? "—" : all.length} />
        <AdminStat label="Paid online" value={error ? "—" : formatPaise(totalPaid)} hint="All paid Cashfree orders" href="/admin/payments" />
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <AdminTabs
          active={status}
          tabs={STATUSES.map((s) => ({
            id: s.id,
            label: s.label,
            href: `/admin/clients?status=${s.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`,
            count: s.id === "all" ? all.length : count(s.id),
          }))}
        />
        <AdminSearch placeholder="Search name, email or code" defaultValue={q} keep={{ status }} />
      </div>

      {error ? (
        <AdminEmpty title="Clients could not be loaded" body="The database did not respond. Refresh the page; if it keeps failing, check System Status." />
      ) : (
        <AdminTable
          rows={rows}
          columns={columns}
          rowKey={(c) => c.id}
          empty={
            <AdminEmpty
              title={needle || status !== "all" ? "No clients match this filter" : "No clients yet"}
              body="A client account is created automatically when someone pays online or accepts a quotation."
            />
          }
        />
      )}
    </div>
  );
}
