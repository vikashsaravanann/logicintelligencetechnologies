import type { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { formatPaise } from "@/config/catalog";
import { formatINR } from "@/lib/format/datetime";
import { outstandingRevenue, paidRevenue, type InvoiceAmountRow } from "@/lib/admin/kpis";
import { AdminBackLink } from "../components/AdminBackLink";
import { AdminCard, AdminEmpty, AdminPageHeader, AdminStat } from "../components/ui";
import { RevenueAnalyticsCharts } from "@/components/portal-shell/AdminAnalyticsCharts";

export const metadata: Metadata = {
  title: "Revenue & Analytics | Admin | Logic Intelligence Technologies",
  description: "Money collected, what sells, and how enquiries turn into paying clients.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const PURPOSE_LABEL: Record<string, string> = {
  consultation: "₹49 consultations",
  service_starter: "Service starting plans",
  maintenance: "Maintenance plans",
  agent_plan: "AI Agent plans",
  voice_plan: "Voice Agent plans",
  chatbot_channel: "Chatbot channels",
  healthcare_plan: "Health Care plans",
  quotation_milestone: "Quotation payments",
};

const MONTHS = 6;

function monthKey(d: Date) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function AnalyticsPage() {
  await requireCapabilityPage("analytics.read", "/admin/analytics");

  const now = new Date();
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (MONTHS - 1), 1));
  const sinceIso = since.toISOString();

  const [ordersRes, invoicesRes, enquiriesRes, chatRes, consultsRes, engagementsRes] = await Promise.all([
    supabaseAdmin
      .from("payment_orders")
      .select("purpose, item_name, total_paise, gst_paise, paid_at")
      .eq("status", "paid")
      .gte("paid_at", sinceIso),
    supabaseAdmin.from("invoices").select("amount, status"),
    supabaseAdmin.from("contact_leads").select("id", { count: "exact", head: true }).gte("created_at", sinceIso).neq("source", "careers"),
    supabaseAdmin.from("ai_captured_leads").select("id", { count: "exact", head: true }).gte("created_at", sinceIso),
    supabaseAdmin.from("bookings").select("id", { count: "exact", head: true }).gte("created_at", sinceIso),
    supabaseAdmin.from("client_engagements").select("id", { count: "exact", head: true }).gte("created_at", sinceIso),
  ]);

  const orders = ordersRes.data ?? [];
  const totalPaise = orders.reduce((t, o) => t + (o.total_paise || 0), 0);
  const gstPaise = orders.reduce((t, o) => t + (o.gst_paise || 0), 0);
  const avgPaise = orders.length ? Math.round(totalPaise / orders.length) : 0;

  // Month buckets, oldest first, including empty months so the chart has no gaps.
  const months: { key: string; label: string; paise: number; count: number }[] = [];
  for (let i = 0; i < MONTHS; i++) {
    const d = new Date(Date.UTC(since.getUTCFullYear(), since.getUTCMonth() + i, 1));
    months.push({
      key: monthKey(d),
      label: d.toLocaleString("en-IN", { month: "short", timeZone: "UTC" }),
      paise: 0,
      count: 0,
    });
  }
  for (const o of orders) {
    if (!o.paid_at) continue;
    const m = months.find((x) => x.key === monthKey(new Date(o.paid_at)));
    if (m) {
      m.paise += o.total_paise || 0;
      m.count += 1;
    }
  }
  const maxMonth = Math.max(1, ...months.map((m) => m.paise));

  const byPurpose = Object.entries(
    orders.reduce<Record<string, { paise: number; count: number }>>((acc, o) => {
      const k = o.purpose || "other";
      acc[k] = acc[k] || { paise: 0, count: 0 };
      acc[k].paise += o.total_paise || 0;
      acc[k].count += 1;
      return acc;
    }, {}),
  ).sort((a, b) => b[1].paise - a[1].paise);

  const topItems = Object.entries(
    orders.reduce<Record<string, { paise: number; count: number }>>((acc, o) => {
      const k = o.item_name || "Unnamed";
      acc[k] = acc[k] || { paise: 0, count: 0 };
      acc[k].paise += o.total_paise || 0;
      acc[k].count += 1;
      return acc;
    }, {}),
  )
    .sort((a, b) => b[1].paise - a[1].paise)
    .slice(0, 8);

  const invoices = (invoicesRes.data ?? []) as InvoiceAmountRow[];
  const enquiries = (enquiriesRes.count ?? 0) + (chatRes.count ?? 0);
  const funnel = [
    { label: "Enquiries (forms + chatbot)", count: enquiries },
    { label: "Consultations booked", count: consultsRes.count ?? 0 },
    { label: "Paid orders", count: orders.length },
    { label: "Engagements started", count: engagementsRes.count ?? 0 },
  ];
  const funnelMax = Math.max(1, ...funnel.map((f) => f.count));

  const anyError = [ordersRes, invoicesRes, enquiriesRes, consultsRes, engagementsRes].some((r) => r.error);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Dashboard" />}
        title="Revenue & Analytics"
        description={`Last ${MONTHS} months. Online payments come from Cashfree; no GST is charged while the company is not registered for it.`}
      />

      {anyError ? (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          Some figures could not be loaded. The rest are live.
        </p>
      ) : null}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat label="Collected online" value={formatPaise(totalPaise)} hint={`${orders.length} paid orders`} tone="good" />
        <AdminStat label="GST collected" value={formatPaise(gstPaise)} hint="Included above" />
        <AdminStat label="Average order" value={orders.length ? formatPaise(avgPaise) : "—"} />
        <AdminStat
          label="Outstanding invoices"
          value={invoicesRes.error ? "—" : formatINR(outstandingRevenue(invoices))}
          hint={invoicesRes.error ? undefined : `${formatINR(paidRevenue(invoices))} paid to date`}
          href="/admin/invoices"
        />
      </section>

      <RevenueAnalyticsCharts
        months={months.map((m) => ({
          key: m.key,
          label: m.label,
          revenueInr: Math.round((m.paise / 100) * 100) / 100,
          count: m.count,
        }))}
        categoryMix={byPurpose.map(([purpose, v]) => ({
          name: PURPOSE_LABEL[purpose] || purpose,
          revenueInr: Math.round((v.paise / 100) * 100) / 100,
          count: v.count,
        }))}
        funnel={funnel}
      />

      <AdminCard title="Money collected per month">
        {orders.length === 0 ? (
          <AdminEmpty title="No paid orders in this period" />
        ) : (
          <div className="flex h-48 items-end gap-2 sm:gap-4" role="img" aria-label="Monthly online revenue">
            {months.map((m) => (
              <div key={m.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] font-semibold tabular-nums text-slate-600 sm:text-xs">
                  {m.paise ? formatPaise(m.paise) : ""}
                </span>
                <span
                  className="w-full max-w-14 rounded-t-lg bg-[#1565C0]"
                  style={{ height: `${Math.max(2, (m.paise / maxMonth) * 100)}%`, opacity: m.paise ? 1 : 0.15 }}
                />
                <span className="text-xs text-slate-500">{m.label}</span>
              </div>
            ))}
          </div>
        )}
      </AdminCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminCard title="Revenue by type">
          {byPurpose.length === 0 ? (
            <AdminEmpty title="Nothing sold yet" />
          ) : (
            <ul className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
              {byPurpose.map(([purpose, v]) => (
                <li key={purpose} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="text-slate-700">{PURPOSE_LABEL[purpose] || purpose}</span>
                  <span className="text-right">
                    <span className="font-semibold tabular-nums">{formatPaise(v.paise)}</span>
                    <span className="ml-2 text-xs text-slate-500">× {v.count}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>

        <AdminCard title="Best sellers">
          {topItems.length === 0 ? (
            <AdminEmpty title="Nothing sold yet" />
          ) : (
            <ol className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
              {topItems.map(([name, v], i) => (
                <li key={name} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 break-words text-slate-700">
                    <span className="mr-2 text-xs text-slate-400">{i + 1}</span>
                    {name}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">{formatPaise(v.paise)}</span>
                </li>
              ))}
            </ol>
          )}
        </AdminCard>
      </div>

      <AdminCard title="From enquiry to client">
        <ul className="space-y-3">
          {funnel.map((f, i) => {
            const prev = i > 0 ? funnel[i - 1].count : 0;
            const rate = i > 0 && prev > 0 ? Math.round((f.count / prev) * 100) : null;
            return (
              <li key={f.label} className="grid grid-cols-[minmax(0,13rem)_1fr_5rem] items-center gap-3 text-xs sm:text-sm">
                <span className="break-words text-slate-700">{f.label}</span>
                <span className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <span className="block h-full rounded-full bg-[#1565C0]" style={{ width: `${(f.count / funnelMax) * 100}%` }} />
                </span>
                <span className="text-right tabular-nums">
                  <span className="font-semibold">{f.count}</span>
                  {rate !== null ? <span className="ml-1 text-[11px] text-slate-500">({rate}%)</span> : null}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-slate-500">Percentages compare each step with the one above it.</p>
      </AdminCard>
    </div>
  );
}
