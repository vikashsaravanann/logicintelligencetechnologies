import type { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PURPOSE_LABELS } from "@/lib/payments/fulfil";
import type { PaymentOrderRow } from "@/lib/payments/checkout";
import { formatPaise } from "@/config/catalog";
import { formatIST } from "@/lib/format/datetime";
import { AdminBackLink } from "../components/AdminBackLink";
import { AdminEmpty, AdminPageHeader, AdminPill, AdminStat, AdminTabs, adminButton } from "../components/ui";

export const metadata: Metadata = {
  title: "Subscriptions | Admin | Logic Intelligence Technologies",
  description: "Maintenance plans and monthly product plans, with their next renewal date.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/** Purposes that bill again after the first payment. */
const RECURRING = ["maintenance", "agent_plan", "voice_plan", "chatbot_channel", "healthcare_plan"] as const;
const DAY = 86_400_000;

function renewsOn(o: PaymentOrderRow): Date | null {
  if (!o.paid_at) return null;
  const cycle = (o.item_options as { cycle?: string } | null)?.cycle === "annual" ? 12 : 1;
  const d = new Date(o.paid_at);
  d.setMonth(d.getMonth() + cycle);
  return d;
}

interface Props {
  searchParams: Promise<{ view?: string }>;
}

export default async function AdminSubscriptionsPage({ searchParams }: Props) {
  await requireCapabilityPage("payment.verify", "/admin/subscriptions");
  const { view } = await searchParams;

  const { data, error } = await supabaseAdmin
    .from("payment_orders")
    .select("*")
    .in("purpose", RECURRING as unknown as string[])
    .eq("status", "paid")
    .order("paid_at", { ascending: false })
    .limit(300);

  const now = Date.now();
  const rows = ((data ?? []) as PaymentOrderRow[]).map((o) => {
    const renew = renewsOn(o);
    const days = renew ? Math.ceil((renew.getTime() - now) / DAY) : null;
    const state = days === null ? "unknown" : days < 0 ? "lapsed" : days <= 7 ? "due" : "active";
    return { o, renew, days, state };
  });

  const counts = {
    active: rows.filter((r) => r.state === "active").length,
    due: rows.filter((r) => r.state === "due").length,
    lapsed: rows.filter((r) => r.state === "lapsed").length,
  };
  const monthlyValue = rows
    .filter((r) => r.state !== "lapsed")
    .reduce((t, r) => t + ((r.o.item_options as { cycle?: string })?.cycle === "annual" ? r.o.total_paise / 12 : r.o.total_paise), 0);

  const shown = rows
    .filter((r) => !view || view === "all" || r.state === view)
    .sort((a, b) => (a.days ?? 9e9) - (b.days ?? 9e9));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Dashboard" />}
        title="Subscriptions"
        description="Maintenance & Care plans and monthly product plans paid through Cashfree. Renewal dates are counted from the last payment."
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat label="Active" value={counts.active} tone="good" />
        <AdminStat label="Renewing in 7 days" value={counts.due} tone={counts.due ? "warn" : "default"} />
        <AdminStat label="Lapsed" value={counts.lapsed} tone={counts.lapsed ? "bad" : "default"} />
        <AdminStat label="Monthly value" value={formatPaise(Math.round(monthlyValue))} hint="Active + due, incl. GST" />
      </section>

      <AdminTabs
        active={view || "all"}
        tabs={[
          { id: "all", label: "All", href: "/admin/subscriptions", count: rows.length },
          { id: "due", label: "Renewing soon", href: "/admin/subscriptions?view=due", count: counts.due },
          { id: "active", label: "Active", href: "/admin/subscriptions?view=active", count: counts.active },
          { id: "lapsed", label: "Lapsed", href: "/admin/subscriptions?view=lapsed", count: counts.lapsed },
        ]}
      />

      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Could not load subscriptions: {error.message}
        </p>
      ) : shown.length === 0 ? (
        <AdminEmpty title="No subscriptions here" body="Paid maintenance and monthly plans appear here automatically." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map(({ o, renew, days, state }) => {
            const req = (o.requirements ?? {}) as Record<string, string | undefined>;
            const cycle = (o.item_options as { cycle?: string })?.cycle === "annual" ? "Yearly" : "Monthly";
            return (
              <li key={o.id} className="flex flex-col rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1565C0]">
                      {PURPOSE_LABELS[o.purpose] ?? o.purpose}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[var(--lit-navy,#0B2545)]">{o.item_name}</p>
                  </div>
                  <AdminPill tone={state === "active" ? "green" : state === "due" ? "amber" : state === "lapsed" ? "red" : "neutral"}>
                    {state === "due" ? `${days} day${days === 1 ? "" : "s"} left` : state}
                  </AdminPill>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                  <dt className="text-slate-500">Client</dt>
                  <dd className="truncate text-right font-medium">{o.company_name || o.customer_name}</dd>
                  <dt className="text-slate-500">Billing</dt>
                  <dd className="text-right">
                    {cycle} · {formatPaise(o.total_paise)}
                  </dd>
                  <dt className="text-slate-500">Last paid</dt>
                  <dd className="text-right">{formatIST(o.paid_at, "date")}</dd>
                  <dt className="text-slate-500">Renews on</dt>
                  <dd className="text-right font-semibold">{renew ? formatIST(renew.toISOString(), "date") : "—"}</dd>
                  {req.siteUrl ? (
                    <>
                      <dt className="text-slate-500">Site</dt>
                      <dd className="truncate text-right">{req.siteUrl}</dd>
                    </>
                  ) : null}
                </dl>
                <div className="mt-4 flex flex-wrap gap-2 pt-1">
                  <a href={`mailto:${o.customer_email}`} className={adminButton("secondary", "sm")}>
                    Email client
                  </a>
                  <a href={`/admin/payments?ref=${encodeURIComponent(o.order_reference)}`} className={adminButton("secondary", "sm")}>
                    Payment
                  </a>
                  {o.engagement_id ? (
                    <a href={`/admin/engagements/${o.engagement_id}`} className={adminButton("secondary", "sm")}>
                      Engagement
                    </a>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
