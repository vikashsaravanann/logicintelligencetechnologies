import type { Metadata } from "next";
import Link from "next/link";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AdminBackLink } from "../components/AdminBackLink";
import { PURPOSE_LABELS } from "@/lib/payments/fulfil";
import type { PaymentOrderRow } from "@/lib/payments/checkout";

export const metadata: Metadata = {
  title: "Online Orders | Admin | Logic Intelligence Technologies",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const STATUSES = ["paid", "active", "created", "failed", "expired", "review"] as const;

const inr = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(paise / 100);

const STATUS_STYLE: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-800 border-emerald-200",
  review: "bg-rose-50 text-rose-800 border-rose-200",
  failed: "bg-slate-100 text-slate-700 border-slate-200",
  expired: "bg-slate-100 text-slate-500 border-slate-200",
  active: "bg-amber-50 text-amber-800 border-amber-200",
  created: "bg-amber-50 text-amber-800 border-amber-200",
};

interface Props {
  searchParams: Promise<{ purpose?: string; status?: string }>;
}

/**
 * Every Cashfree order: consultations, starter plans, product plans,
 * maintenance plans and quotation milestones. Maintenance intake details
 * (site, stack, technical contact) are shown inline.
 */
export default async function AdminOrdersPage({ searchParams }: Props) {
  await requireCapabilityPage("payment.verify", "/admin/orders");
  const { purpose, status } = await searchParams;

  let query = supabaseAdmin.from("payment_orders").select("*").order("created_at", { ascending: false }).limit(200);
  if (purpose && purpose in PURPOSE_LABELS) query = query.eq("purpose", purpose);
  if (status && (STATUSES as readonly string[]).includes(status)) query = query.eq("status", status);
  const { data, error } = await query;
  const orders = (data ?? []) as PaymentOrderRow[];

  const paidTotal = orders.filter((o) => o.status === "paid").reduce((sum, o) => sum + o.total_paise, 0);
  const needsAttention = orders.filter((o) => o.status === "review" || (o.status === "paid" && o.fulfilment_error)).length;

  const filterHref = (next: { purpose?: string; status?: string }) => {
    const p = new URLSearchParams();
    const pu = next.purpose === undefined ? purpose : next.purpose;
    const st = next.status === undefined ? status : next.status;
    if (pu) p.set("purpose", pu);
    if (st) p.set("status", st);
    const qs = p.toString();
    return `/admin/orders${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <AdminBackLink />
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Online orders</h1>
        <p className="text-sm text-slate-600 mt-1">
          Payments taken through Cashfree. Paid orders have their GST invoice and receipt issued and emailed automatically.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-slate-500">Orders shown</p>
          <p className="text-2xl font-bold text-slate-900">{orders.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-slate-500">Paid (shown)</p>
          <p className="text-2xl font-bold text-emerald-700">{inr(paidTotal)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-slate-500">Needs attention</p>
          <p className={`text-2xl font-bold ${needsAttention ? "text-rose-700" : "text-slate-900"}`}>{needsAttention}</p>
        </div>
      </div>

      <nav className="flex flex-wrap gap-2 text-xs" aria-label="Filter by type">
        <Link href={filterHref({ purpose: "" })} className={`px-3 py-1.5 rounded-full border ${!purpose ? "bg-slate-900 text-white" : "bg-white"}`}>
          All types
        </Link>
        {Object.entries(PURPOSE_LABELS).map(([key, label]) => (
          <Link key={key} href={filterHref({ purpose: key })} className={`px-3 py-1.5 rounded-full border ${purpose === key ? "bg-slate-900 text-white" : "bg-white"}`}>
            {label}
          </Link>
        ))}
      </nav>
      <nav className="flex flex-wrap gap-2 text-xs" aria-label="Filter by status">
        <Link href={filterHref({ status: "" })} className={`px-3 py-1.5 rounded-full border ${!status ? "bg-slate-900 text-white" : "bg-white"}`}>
          Any status
        </Link>
        {STATUSES.map((s) => (
          <Link key={s} href={filterHref({ status: s })} className={`px-3 py-1.5 rounded-full border capitalize ${status === s ? "bg-slate-900 text-white" : "bg-white"}`}>
            {s}
          </Link>
        ))}
      </nav>

      {error ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          Could not load orders: {error.message}. Has the Cashfree migration been applied?
        </p>
      ) : orders.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No orders match these filters.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-3">Order</th>
                <th className="p-3">Client</th>
                <th className="p-3">Item</th>
                <th className="p-3 text-right">Total</th>
                <th className="p-3">Status</th>
                <th className="p-3">Links</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top">
              {orders.map((o) => {
                const req = (o.requirements ?? {}) as Record<string, string | undefined>;
                return (
                  <tr key={o.id}>
                    <td className="p-3">
                      <p className="font-mono text-xs font-semibold text-slate-900">{o.order_reference}</p>
                      <p className="text-xs text-slate-500">{new Date(o.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
                      {o.paid_at ? <p className="text-xs text-emerald-700">Paid {new Date(o.paid_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p> : null}
                    </td>
                    <td className="p-3">
                      <p className="font-medium text-slate-900">{o.customer_name}</p>
                      <p className="text-xs text-slate-600">{o.customer_email}</p>
                      <p className="text-xs text-slate-600">{o.customer_phone}</p>
                      {o.customer_company ? <p className="text-xs text-slate-500">{o.customer_company}</p> : null}
                      {o.gstin ? <p className="text-xs font-mono text-slate-500">GSTIN {o.gstin}</p> : null}
                    </td>
                    <td className="p-3 max-w-xs">
                      <p className="text-xs uppercase tracking-wider text-[#1565C0]">{PURPOSE_LABELS[o.purpose] ?? o.purpose}</p>
                      <p className="font-medium text-slate-900">{o.item_name}</p>
                      {req.siteUrl ? <p className="text-xs text-slate-600 break-all">Site: {req.siteUrl}</p> : null}
                      {req.stack ? <p className="text-xs text-slate-600">Stack: {req.stack}</p> : null}
                      {req.accessContact ? <p className="text-xs text-slate-600">Tech contact: {req.accessContact}</p> : null}
                      {req.timeline ? <p className="text-xs text-slate-600">Timeline: {req.timeline}</p> : null}
                      {req.summary ? <p className="text-xs text-slate-500 line-clamp-3">{req.summary}</p> : null}
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <p className="font-semibold text-slate-900">{inr(o.total_paise)}</p>
                      <p className="text-xs text-slate-500">incl. GST {inr(o.gst_paise)}</p>
                    </td>
                    <td className="p-3">
                      <span className={`inline-block rounded-full border px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLE[o.status] ?? ""}`}>{o.status}</span>
                      {o.payment_method ? <p className="text-xs text-slate-500 mt-1">{o.payment_method}</p> : null}
                      {o.failure_reason ? <p className="text-xs text-rose-700 mt-1">{o.failure_reason}</p> : null}
                      {o.fulfilment_error ? <p className="text-xs text-rose-700 mt-1">Follow-up failed: {o.fulfilment_error}</p> : null}
                    </td>
                    <td className="p-3 text-xs space-y-1">
                      {o.invoice_id ? <a className="block text-[#1565C0] underline" href={`/api/documents/invoice/${o.invoice_id}/pdf`}>Invoice</a> : null}
                      {o.receipt_id ? <a className="block text-[#1565C0] underline" href={`/api/documents/receipt/${o.receipt_id}/pdf`}>Receipt</a> : null}
                      {o.engagement_id ? <Link className="block text-[#1565C0] underline" href={`/admin/engagements/${o.engagement_id}`}>Engagement</Link> : null}
                      {o.booking_id ? <Link className="block text-[#1565C0] underline" href="/admin/bookings">Booking</Link> : null}
                      <Link className="block text-slate-600 underline" href={`/pay/${o.order_reference}`}>Status page</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
