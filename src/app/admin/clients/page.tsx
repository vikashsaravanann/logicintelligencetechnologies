import { ExportButtons } from "@/app/admin/components/ExportButtons";
import type { Metadata } from "next";
import Link from "next/link";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { formatPaise } from "@/config/catalog";
import {
  AdminCard,
  AdminEmpty,
  AdminPageHeader,
  AdminSearch,
  AdminStat,
  AdminTabs,
  adminButton,
} from "@/components/portal/ui";
import { FormPendingSpinner } from "@/components/ui/form-pending-spinner";
import { linkEngagementClient } from "./actions";
import { ClientsList } from "./ClientsList";
import { buildClientRows } from "./overview";
import { AdminBackLink } from "../components/AdminBackLink";

export const metadata: Metadata = {
  title: "Clients | Admin | Logic Intelligence Technologies",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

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

  const [{ data, error }, projects, orders, paymentSteps] = await Promise.all([
    supabaseAdmin
      .from("clients")
      .select("id, client_code, legal_name, display_name, contact_name, contact_email, status, created_at")
      .not("is_fixture", "is", true)
      .order("created_at", { ascending: false })
      .limit(500),
    must(supabaseAdmin.from("client_engagements").select("id, client_id, company_name, contact_email, contact_phone, status, current_stage, created_at, updated_at").order("created_at", { ascending: false }).limit(1000)),
    must(supabaseAdmin.from("payment_orders").select("client_id, customer_email, total_paise, paid_at").eq("status", "paid").limit(5000)),
    must(supabaseAdmin.from("engagement_stages").select("engagement_id, snapshot").in("stage_key", ["initial-invoice", "final-payment"]).eq("status", "verified").limit(2000)),
  ]);

  const all = buildClientRows(data ?? [], projects ?? [], orders ?? [], paymentSteps ?? []);
  const unlinked = (projects ?? []).filter((p) => !p.client_id);
  const needle = q.trim().toLowerCase();
  const rows = all.filter(
    (c) =>
      (status === "all" || c.status === status) &&
      (!needle ||
        [c.name, c.business, c.email, c.phone, c.code].some((v) => v?.toLowerCase().includes(needle)))
  );
  const count = (s: string) => all.filter((c) => c.status === s).length;
  const totalPaid = all.reduce((sum, c) => sum + c.paidPaise, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Command Center" />}
        title="Clients"
        description="Every client, their projects, the step they are on and what they have paid."
        actions={
          <>
            <ExportButtons kind="clients" />
            <Link href="/admin/engagements/new" className={adminButton("primary")}>
              New engagement
            </Link>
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
        <AdminStat label="Paid" value={error ? "—" : formatPaise(totalPaid)} hint="Online and recorded by you" href="/admin/payments" />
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

      {unlinked.length ? (
        <AdminCard title="Projects without a client record">
          <ul className="space-y-3">
            {unlinked.map((p) => (
              <li key={p.id} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Link href={`/admin/engagements/${p.id}`} className="min-w-0 break-words text-sm text-[var(--lit-navy,#0B2545)] hover:text-[#1565C0]">
                  <span className="font-semibold">{p.company_name}</span> · {p.contact_email}
                </Link>
                <form action={linkEngagementClient}>
                  <input type="hidden" name="engagementId" value={p.id} />
                  <button type="submit" className={adminButton("primary", "sm")}>
                    <FormPendingSpinner />
                    Link now
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </AdminCard>
      ) : null}

      {error ? (
        <AdminEmpty title="Clients could not be loaded" body="The database did not respond. Refresh the page. If it keeps failing, check System Status." />
      ) : (
        <ClientsList
          rows={rows}
          empty={
            needle || status !== "all"
              ? { title: "No clients match this filter", body: "Try another word or choose All." }
              : {
                  title: "No clients yet",
                  body: "A client appears here by itself when a project is opened for an email address: by you, or when somebody pays online for a plan. Capital letters in the address do not matter.",
                  action: <Link href="/admin/engagements/new" className={adminButton("primary")}>New engagement</Link>,
                }
          }
        />
      )}
    </div>
  );
}
