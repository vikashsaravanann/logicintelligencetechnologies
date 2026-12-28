import { FormPendingSpinner } from "@/components/ui/form-pending-spinner";
import { ExportButtons } from "@/app/admin/components/ExportButtons";
import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PURPOSE_LABELS } from "@/lib/payments/fulfil";
import type { PaymentOrderRow } from "@/lib/payments/checkout";
import { formatPaise } from "@/config/catalog";
import { formatIST } from "@/lib/format/datetime";
import { DeleteButton } from "../components/DeleteButton";
import { AdminBackLink } from "../components/AdminBackLink";
import { CashfreeSelfTestButton } from "./selftest-button";
import {
  AdminCard,
  AdminEmpty,
  AdminPageHeader,
  AdminPill,
  AdminStat,
  AdminTabs,
  adminButton,
  statusTone,
} from "../components/ui";

export const metadata: Metadata = {
  title: "Payments | Admin | Logic Intelligence Technologies",
  description: "Every online payment and every payment link sent to a client.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const STATUSES = ["paid", "created", "active", "failed", "expired", "review", "cancelled"] as const;

const SEND_BACK = "Paid before it was cancelled. Please send the money back.";

interface Props {
  searchParams: Promise<{ purpose?: string; status?: string; ref?: string }>;
}

/**
 * One payments view. Cashfree confirms every payment automatically, so there is
 * nothing to verify by hand: this page is for looking things up and spotting
 * orders whose follow-up (invoice, email, portal) failed.
 */
export default async function AdminPaymentsPage({ searchParams }: Props) {
  await requireCapabilityPage("payment.verify", "/admin/payments");
  const { purpose, status, ref } = await searchParams;
  const refQuery = (ref || "").trim();

  let query = supabaseAdmin.from("payment_orders").select("*").order("created_at", { ascending: false }).limit(200);
  if (purpose && purpose in PURPOSE_LABELS) query = query.eq("purpose", purpose);
  if (status && (STATUSES as readonly string[]).includes(status)) query = query.eq("status", status);
  if (refQuery) {
    const safe = refQuery.replace(/[%,()]/g, "");
    query = query.or(`order_reference.ilike.%${safe}%,customer_email.ilike.%${safe}%,customer_name.ilike.%${safe}%`);
  }

  const [ordersRes, linksRes] = await Promise.all([
    query,
    supabaseAdmin
      .from("engagement_payment_requests")
      .select("id, milestone_title, total_payable_paise, status, secure_token, expires_at, created_at, engagement_id")
      .not("status", "in", "(approved,rejected,cancelled)")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const orders = (ordersRes.data ?? []) as PaymentOrderRow[];
  const openLinks = linksRes.data ?? [];
  const paid = orders.filter((o) => o.status === "paid");
  const paidTotal = paid.reduce((sum, o) => sum + o.total_paise, 0);
  const attention = orders.filter((o) => o.status === "review" || (o.status === "paid" && o.fulfilment_error));

  const href = (next: { purpose?: string; status?: string }) => {
    const p = new URLSearchParams();
    const pu = next.purpose ?? purpose;
    const st = next.status ?? status;
    if (pu) p.set("purpose", pu);
    if (st) p.set("status", st);
    if (refQuery) p.set("ref", refQuery);
    const qs = p.toString();
    return `/admin/payments${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Dashboard" />}
        title="Payments"
        description="Every online payment. Paid orders get their invoice and receipt issued and emailed automatically."
        actions={
          <>
            <ExportButtons kind="payments" />
            <CashfreeSelfTestButton />
          </>
        }
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat label="Paid (shown)" value={formatPaise(paidTotal)} hint={`${paid.length} orders`} tone="good" />
        <AdminStat label="Orders shown" value={orders.length} />
        <AdminStat label="Unpaid payment links" value={openLinks.length} hint="Sent to clients" />
        <AdminStat
          label="Needs attention"
          value={attention.length}
          hint="Under review or follow-up failed"
          tone={attention.length ? "bad" : "default"}
          href={attention.length ? href({ status: "review" }) : undefined}
        />
      </section>

      {ordersRes.error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Could not load payments: {ordersRes.error.message}
        </p>
      ) : null}

      <div className="space-y-3">
        <AdminTabs
          active={purpose || "all"}
          tabs={[
            { id: "all", label: "All types", href: href({ purpose: "" }) },
            ...Object.entries(PURPOSE_LABELS).map(([k, label]) => ({ id: k, label, href: href({ purpose: k }) })),
          ]}
        />
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <AdminTabs
            active={status || "any"}
            tabs={[
              { id: "any", label: "Any status", href: href({ status: "" }) },
              ...STATUSES.map((s) => ({ id: s, label: s[0].toUpperCase() + s.slice(1), href: href({ status: s }) })),
            ]}
          />
          <form action="/admin/payments" className="flex w-full gap-2 md:w-auto">
            {purpose ? <input type="hidden" name="purpose" value={purpose} /> : null}
            {status ? <input type="hidden" name="status" value={status} /> : null}
            <label className="relative flex-1 md:w-72">
              <span className="sr-only">Search payments</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                name="ref"
                defaultValue={refQuery}
                placeholder="Order ref, name or email"
                className="h-10 w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white pl-9 pr-3 text-sm focus:border-[#1565C0] focus:outline-none focus:ring-2 focus:ring-[#1565C0]/15"
              />
            </label>
            <button type="submit" className={adminButton("primary")}><FormPendingSpinner />
              Search
            </button>
          </form>
        </div>
      </div>

      {orders.length === 0 ? (
        <AdminEmpty title="No payments match" body="Change the filters, or wait for the first online payment." />
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {orders.map((o) => (
              <li key={o.id} className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-bold text-[var(--lit-navy,#0B2545)]">{o.customer_name}</p>
                    <p className="break-words text-xs text-slate-500">{o.item_name}</p>
                  </div>
                  <AdminPill tone={statusTone(o.status)}>{o.status}</AdminPill>
                </div>
                <div className="mt-3 flex items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] text-slate-500">{o.order_reference}</p>
                    <p className="text-[11px] text-slate-500">{formatIST(o.paid_at || o.created_at)}</p>
                  </div>
                  <p className="text-base font-bold tabular-nums">{formatPaise(o.total_paise)}</p>
                </div>
                {o.status === "cancelled" && o.paid_at ? <p className="mt-2 text-xs text-amber-800">{SEND_BACK}</p> : null}
                {o.fulfilment_error ? <p className="mt-2 text-xs text-red-700">Follow-up failed: {o.fulfilment_error}</p> : null}
                <OrderLinks o={o} />
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white md:block">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Order</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Client</th>
                  <th scope="col" className="px-4 py-3 font-semibold">What they bought</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Total</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Documents</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)] align-top">
                {orders.map((o) => {
                  const req = (o.requirements ?? {}) as Record<string, string | undefined>;
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-semibold">{o.order_reference}</p>
                        <p className="text-xs text-slate-500">{formatIST(o.created_at)}</p>
                        {o.paid_at ? <p className="text-xs text-emerald-700">Paid {formatIST(o.paid_at)}</p> : null}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--lit-navy,#0B2545)]">{o.customer_name}</p>
                        <p className="break-all text-xs text-slate-600">{o.customer_email}</p>
                        <p className="text-xs text-slate-600">{o.customer_phone}</p>
                        {o.company_name ? <p className="text-xs text-slate-500">{o.company_name}</p> : null}
                        {o.gstin ? <p className="font-mono text-xs text-slate-500">GSTIN {o.gstin}</p> : null}
                      </td>
                      <td className="max-w-xs px-4 py-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1565C0]">
                          {PURPOSE_LABELS[o.purpose] ?? o.purpose}
                        </p>
                        <p className="font-medium">{o.item_name}</p>
                        {req.siteUrl ? <p className="break-all text-xs text-slate-600">Site: {req.siteUrl}</p> : null}
                        {req.stack ? <p className="text-xs text-slate-600">Stack: {req.stack}</p> : null}
                        {req.accessContact ? <p className="text-xs text-slate-600">Tech contact: {req.accessContact}</p> : null}
                        {req.summary ? <p className="text-xs text-slate-500">{req.summary}</p> : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <p className="font-semibold tabular-nums">{formatPaise(o.total_paise)}</p>
                        <p className="text-xs text-slate-500">GST {formatPaise(o.gst_paise)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <AdminPill tone={statusTone(o.status)}>{o.status}</AdminPill>
                        {o.payment_method ? <p className="mt-1 text-xs text-slate-500">{o.payment_method}</p> : null}
                        {o.status === "cancelled" && o.paid_at ? <p className="mt-1 text-xs text-amber-800">{SEND_BACK}</p> : null}
                        {o.failure_reason ? <p className="mt-1 text-xs text-red-700">{o.failure_reason}</p> : null}
                        {o.fulfilment_error ? <p className="mt-1 text-xs text-red-700">Follow-up failed: {o.fulfilment_error}</p> : null}
                      </td>
                      <td className="px-4 py-3">
                        <OrderLinks o={o} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <AdminCard title="Payment links sent to clients (unpaid)">
        {openLinks.length === 0 ? (
          <p className="text-sm text-slate-600">Every quotation and milestone payment link has been paid.</p>
        ) : (
          <ul className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
            {openLinks.map((l) => (
              <li key={l.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{l.milestone_title}</p>
                  <p className="text-xs text-slate-500">
                    Sent {formatIST(l.created_at, "date")}
                    {l.expires_at ? ` · expires ${formatIST(l.expires_at, "date")}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold tabular-nums">{formatPaise(l.total_payable_paise)}</span>
                  <AdminPill tone={statusTone(l.status)}>{l.status}</AdminPill>
                  {l.engagement_id ? (
                    <Link href={`/admin/projects/${l.engagement_id}`} className={adminButton("secondary", "sm")}>
                      Project
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>
    </div>
  );
}

function OrderLinks({ o }: { o: PaymentOrderRow }) {
  const keep = o.status === "paid" || o.status === "review" || o.paid_at ? "paid" : null;
  const links: { label: string; href: string }[] = [];
  if (o.invoice_id) links.push({ label: "Invoice", href: `/api/documents/invoice/${o.invoice_id}/pdf` });
  if (o.receipt_id) links.push({ label: "Receipt", href: `/api/documents/receipt/${o.receipt_id}/pdf` });
  if (o.engagement_id) links.push({ label: "Project", href: `/admin/projects/${o.engagement_id}` });
  if (o.booking_id) links.push({ label: "Booking", href: `/admin/bookings/${o.booking_id}` });
  links.push({ label: "Status page", href: `/pay/${o.order_reference}` });
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5 md:mt-0">
      {links.map((l) => (
        <a key={l.label} href={l.href} className={adminButton("secondary", "sm")}>
          {l.label}
        </a>
      ))}
      {keep && o.status === "cancelled" ? null : <DeleteButton kind="payment_order" id={o.id} name={o.order_reference} keep={keep} />}
    </div>
  );
}
