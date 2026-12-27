import type { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PURPOSE_LABELS, maintenanceAddonOf } from "@/lib/payments/fulfil";
import type { PaymentOrderRow } from "@/lib/payments/checkout";
import { formatPaise } from "@/config/catalog";
import { formatIST } from "@/lib/format/datetime";
import { paymentMethodDisplay } from "@/lib/payments/method-label";
import { AdminBackLink } from "../components/AdminBackLink";
import { AdminEmpty, AdminPageHeader, AdminPill, AdminStat, AdminTabs, adminButton } from "../components/ui";

export const metadata: Metadata = {
  title: "Subscriptions | Admin | Logic Intelligence Technologies",
  description: "Maintenance plans and monthly product plans, with their next renewal date.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/** Purposes that bill again after the first payment. */
const RECURRING = ["maintenance", "agent_plan", "voice_plan", "chatbot_channel", "healthcare_plan", "logic_plan"] as const;
const DAY = 86_400_000;

/** One billable plan: either a plan order, or a maintenance plan added to a starting-plan order. */
interface Sub {
  o: PaymentOrderRow;
  label: string;
  name: string;
  annual: boolean;
  totalPaise: number;
  addedAtCheckout: boolean;
}

function toSubs(o: PaymentOrderRow): Sub[] {
  if (o.purpose === "service_starter") {
    const a = maintenanceAddonOf(o);
    return a
      ? [{ o, label: "Maintenance & Care plan", name: a.name, annual: a.cycle === "annual", totalPaise: a.totalPaise, addedAtCheckout: true }]
      : [];
  }
  const annual = (o.item_options as { cycle?: string } | null)?.cycle === "annual";
  return [{ o, label: PURPOSE_LABELS[o.purpose] ?? o.purpose, name: o.item_name, annual, totalPaise: o.total_paise, addedAtCheckout: false }];
}

function renewsOn(sub: Sub): Date | null {
  if (!sub.o.paid_at) return null;
  const d = new Date(sub.o.paid_at);
  d.setMonth(d.getMonth() + (sub.annual ? 12 : 1));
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
    .in("purpose", [...RECURRING, "service_starter"])
    .eq("status", "paid")
    .order("paid_at", { ascending: false })
    .limit(300);

  // Logic Console wallets, top-ups and how customers pay.
  const [topupsRes, walletsRes, methodsRes] = await Promise.all([
    supabaseAdmin
      .from("payment_orders")
      .select("id, order_reference, customer_name, customer_email, total_paise, payment_method, paid_at")
      .eq("purpose", "wallet_topup")
      .eq("status", "paid")
      .order("paid_at", { ascending: false })
      .limit(20),
    supabaseAdmin.from("credit_wallets").select("prepaid_balance_paise, promo_balance_paise, auto_reload_enabled").limit(1000),
    supabaseAdmin.from("payment_orders").select("payment_method").eq("status", "paid").limit(1000),
  ]);
  const topups = (topupsRes.data ?? []) as Array<{ id: string; order_reference: string; customer_name: string; customer_email: string; total_paise: number; payment_method: string | null; paid_at: string | null }>;
  const wallets = (walletsRes.data ?? []) as Array<{ prepaid_balance_paise: number; promo_balance_paise: number; auto_reload_enabled: boolean }>;
  const walletTotalPaise = wallets.reduce((t, w) => t + Number(w.prepaid_balance_paise) + Number(w.promo_balance_paise), 0);
  const autoReloadOn = wallets.filter((w) => w.auto_reload_enabled).length;
  const methodCounts = new Map<string, number>();
  for (const r of (methodsRes.data ?? []) as Array<{ payment_method: string | null }>) {
    const k = paymentMethodDisplay(r.payment_method);
    methodCounts.set(k, (methodCounts.get(k) ?? 0) + 1);
  }
  const methods = [...methodCounts.entries()].sort((a, b) => b[1] - a[1]);

  const now = Date.now();
  const rows = ((data ?? []) as PaymentOrderRow[]).flatMap(toSubs).map((sub) => {
    const renew = renewsOn(sub);
    const days = renew ? Math.ceil((renew.getTime() - now) / DAY) : null;
    const state = days === null ? "unknown" : days < 0 ? "lapsed" : days <= 7 ? "due" : "active";
    return { sub, o: sub.o, renew, days, state };
  });

  const counts = {
    active: rows.filter((r) => r.state === "active").length,
    due: rows.filter((r) => r.state === "due").length,
    lapsed: rows.filter((r) => r.state === "lapsed").length,
  };
  const monthlyValue = rows
    .filter((r) => r.state !== "lapsed")
    .reduce((t, r) => t + (r.sub.annual ? r.sub.totalPaise / 12 : r.sub.totalPaise), 0);

  const shown = rows
    .filter((r) => !view || view === "all" || r.state === view)
    .sort((a, b) => (a.days ?? 9e9) - (b.days ?? 9e9));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Dashboard" />}
        title="Subscriptions"
        description="Maintenance plans, product plans and Logic Super Intelligence plans paid online, plus API wallet top-ups and payment methods. Renewal dates are counted from the last payment."
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat label="Active" value={counts.active} tone="good" />
        <AdminStat label="Renewing in 7 days" value={counts.due} tone={counts.due ? "warn" : "default"} />
        <AdminStat label="Lapsed" value={counts.lapsed} tone={counts.lapsed ? "bad" : "default"} />
        <AdminStat label="Monthly value" value={formatPaise(Math.round(monthlyValue))} hint="Active and due plans" />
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
          {shown.map(({ sub, o, renew, days, state }) => {
            const req = (o.requirements ?? {}) as Record<string, string | undefined>;
            const cycle = sub.annual ? "Yearly" : "Monthly";
            return (
              <li key={`${o.id}-${sub.addedAtCheckout ? "addon" : "plan"}`} className="flex flex-col rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1565C0]">{sub.label}</p>
                    <p className="mt-0.5 text-sm font-bold text-[var(--lit-navy,#0B2545)]">{sub.name}</p>
                    {sub.addedAtCheckout ? (
                      <p className="mt-0.5 text-[11px] text-slate-500">Added with {o.item_name.split(" + ")[0]}</p>
                    ) : null}
                  </div>
                  <AdminPill tone={state === "active" ? "green" : state === "due" ? "amber" : state === "lapsed" ? "red" : "neutral"}>
                    {state === "due" ? `${days} day${days === 1 ? "" : "s"} left` : state}
                  </AdminPill>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                  <dt className="text-slate-500">Client</dt>
                  <dd className="break-words text-right font-medium">{o.company_name || o.customer_name}</dd>
                  <dt className="text-slate-500">Billing</dt>
                  <dd className="text-right">
                    {cycle} · {formatPaise(sub.totalPaise)}
                  </dd>
                  <dt className="text-slate-500">Last paid</dt>
                  <dd className="text-right">{formatIST(o.paid_at, "date")}</dd>
                  <dt className="text-slate-500">Renews on</dt>
                  <dd className="text-right font-semibold">{renew ? formatIST(renew.toISOString(), "date") : "—"}</dd>
                  {req.siteUrl ? (
                    <>
                      <dt className="text-slate-500">Site</dt>
                      <dd className="break-words text-right">{req.siteUrl}</dd>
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

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[var(--lit-navy,#0B2545)]">Logic Console API wallets</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <AdminStat label="Wallets" value={wallets.length} />
          <AdminStat label="Credits held" value={formatPaise(walletTotalPaise)} hint="Prepaid balance across all wallets" />
          <AdminStat label="Auto-reload on" value={autoReloadOn} hint="Get a top-up link when low" />
          <AdminStat label="Recent top-ups" value={topups.length} />
        </div>
        {topups.length === 0 ? (
          <AdminEmpty title="No wallet top-ups yet" body="Top-ups from the Logic Console Add funds page appear here." />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Customer</th>
                  <th className="px-4 py-2.5 font-medium">Amount</th>
                  <th className="px-4 py-2.5 font-medium">Paid with</th>
                  <th className="px-4 py-2.5 font-medium">Paid on</th>
                </tr>
              </thead>
              <tbody>
                {topups.map((t) => (
                  <tr key={t.id} className="border-t border-slate-100">
                    <td className="px-4 py-2.5">
                      <div className="font-medium">{t.customer_name}</div>
                      <div className="text-xs text-slate-500">{t.customer_email}</div>
                    </td>
                    <td className="px-4 py-2.5 font-semibold tabular-nums">{formatPaise(t.total_paise)}</td>
                    <td className="px-4 py-2.5">{paymentMethodDisplay(t.payment_method)}</td>
                    <td className="px-4 py-2.5">{formatIST(t.paid_at, "date")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[var(--lit-navy,#0B2545)]">How customers pay</h2>
        <p className="text-xs text-slate-500">
          All paid orders. Cards show the network (Visa, Mastercard, RuPay) for payments made after this update. Cards are entered on our secure payment page. LIT never stores card numbers.
        </p>
        {methods.length === 0 ? (
          <AdminEmpty title="No paid orders yet" body="Payment methods appear after the first paid order." />
        ) : (
          <ul className="flex flex-wrap gap-2">
            {methods.map(([label, count]) => (
              <li key={label} className="rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-white px-3 py-1.5 text-xs">
                <span className="font-semibold">{label}</span> <span className="text-slate-500">· {count}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
