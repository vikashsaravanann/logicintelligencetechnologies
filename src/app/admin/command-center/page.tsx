import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { paidRevenue, outstandingRevenue, type InvoiceAmountRow } from "@/lib/admin/kpis";
import { formatINR, formatIST } from "@/lib/format/datetime";
import { listAllEngagements } from "@/lib/engagements/db";
import { ENGAGEMENT_STEPS, stepForStage, type StageKey } from "@/lib/engagements/types";
import { formatPaise } from "@/config/catalog";
import { IssueEngagementModal } from "@/app/admin/engagements/components/IssueEngagementModal";
import { IntegrationHealthPanel } from "./IntegrationHealthPanel";
import {
  CommandCenterCharts,
  type CategoryBreakdownPoint,
  type DailyOrderPoint,
  type EngagementStepPoint,
} from "@/components/portal-shell/AdminAnalyticsCharts";
import {
  AdminButtonLink,
  AdminCard,
  AdminEmpty,
  AdminPageHeader,
  AdminPill,
  AdminStat,
  adminButton,
  statusTone,
} from "../components/ui";

export const metadata: Metadata = {
  title: "Dashboard | Admin | Logic Intelligence Technologies",
  description: "Money, pipeline and the work waiting on you, in one screen.",
  robots: { index: false, follow: false },
};

export const revalidate = 0;

const PURPOSE_LABEL: Record<string, string> = {
  consultation: "Consultation",
  service_starter: "Starting plan",
  maintenance: "Maintenance",
  agent_plan: "AI Agent",
  voice_plan: "Voice Agent",
  chatbot_channel: "Chatbot channel",
  healthcare_plan: "Health Care",
  quotation_milestone: "Quotation payment",
};

/** Stage statuses that mean the client has done their part and LIT must act. */
const WAITING_ON_LIT = ["submitted", "under_review"];

export default async function AdminDashboardPage() {
  await requireCapabilityPage("dashboard.view", "/admin/command-center");

  const now = new Date();
  const nowIso = now.toISOString();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86_400_000).toISOString();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86_400_000).toISOString();

  const [
    paidOrdersMonth,
    paidOrders30,
    recentOrders,
    invoicesRes,
    newEnquiries,
    newChatLeads,
    upcomingCalls,
    openTickets,
    openProblemReports,
    waitingStages,
    quotesAwaiting,
    failedEmails,
    activeMaintenance,
    latestLeads,
    engagements,
  ] = await Promise.all([
    supabaseAdmin.from("payment_orders").select("total_paise").eq("status", "paid").gte("paid_at", monthStart),
    supabaseAdmin.from("payment_orders").select("purpose, total_paise, paid_at").eq("status", "paid").gte("paid_at", thirtyDaysAgo),
    supabaseAdmin
      .from("payment_orders")
      .select("id, order_reference, purpose, item_name, customer_name, total_paise, status, created_at")
      .order("created_at", { ascending: false })
      .limit(6),
    supabaseAdmin.from("invoices").select("amount, status"),
    supabaseAdmin.from("contact_leads").select("id", { count: "exact", head: true }).gte("created_at", sevenDaysAgo).neq("source", "careers"),
    supabaseAdmin.from("ai_captured_leads").select("id", { count: "exact", head: true }).gte("created_at", sevenDaysAgo),
    supabaseAdmin.from("bookings").select("id", { count: "exact", head: true }).gte("slot_time", nowIso).in("status", ["Scheduled", "scheduled", "confirmed", "Confirmed"]),
    supabaseAdmin.from("support_tickets").select("id", { count: "exact", head: true }).in("status", ["Open", "open", "In Progress", "in_progress"]),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabaseAdmin as any).from("problem_reports").select("id", { count: "exact", head: true }).in("status", ["open", "triaged"]),
    supabaseAdmin.from("engagement_stages").select("id", { count: "exact", head: true }).in("status", WAITING_ON_LIT),
    supabaseAdmin.from("quotations").select("id", { count: "exact", head: true }).in("status", ["awaiting_founder_review"]),
    supabaseAdmin.from("email_outbox").select("id", { count: "exact", head: true }).eq("status", "failed"),
    supabaseAdmin.from("maintenance_subscriptions").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabaseAdmin
      .from("contact_leads")
      .select("id, name, company, project_type, status:pipeline_stage, created_at")
      .neq("source", "careers")
      .order("created_at", { ascending: false })
      .limit(5),
    listAllEngagements().catch(() => []),
  ]);

  const sum = (rows: { total_paise: number | null }[] | null) => (rows || []).reduce((t, r) => t + (r.total_paise || 0), 0);
  const collectedMonth = sum(paidOrdersMonth.data);
  const orders30 = (paidOrders30.data || []) as { purpose: string | null; total_paise: number | null; paid_at: string | null }[];
  const consultations30 = orders30.filter((o) => o.purpose === "consultation").length;
  const invoices = (invoicesRes.data ?? []) as InvoiceAmountRow[];
  const outstanding = outstandingRevenue(invoices);
  const invoicePaid = paidRevenue(invoices);

  const active = engagements.filter((e) => e.status === "active");
  const byStep = ENGAGEMENT_STEPS.map((s) => ({
    step: s,
    count: active.filter((e) => stepForStage((e.current_stage || "checklist") as StageKey).step === s.step).length,
  }));
  const maxStep = Math.max(1, ...byStep.map((b) => b.count));

  // Build 30-day chart series & category mix strictly from real payment_orders rows.
  const dailyMap = new Map<string, DailyOrderPoint>();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, {
      date: key,
      label: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", timeZone: "UTC" }),
      revenueInr: 0,
      orders: 0,
    });
  }
  const catMap = new Map<string, CategoryBreakdownPoint>();
  for (const o of orders30) {
    const inr = (o.total_paise || 0) / 100;
    const dayKey = o.paid_at ? String(o.paid_at).slice(0, 10) : "";
    const pt = dailyMap.get(dayKey);
    if (pt) {
      pt.revenueInr = Math.round((pt.revenueInr + inr) * 100) / 100;
      pt.orders += 1;
    }
    const label = PURPOSE_LABEL[o.purpose || ""] || o.purpose || "Other";
    const cur = catMap.get(label) || { name: label, revenueInr: 0, count: 0 };
    cur.revenueInr = Math.round((cur.revenueInr + inr) * 100) / 100;
    cur.count += 1;
    catMap.set(label, cur);
  }
  const dailySeries = Array.from(dailyMap.values());
  const categoryMix = Array.from(catMap.values()).sort((a, b) => b.revenueInr - a.revenueInr);
  const engagementStepsChart: EngagementStepPoint[] = byStep.map(({ step, count }) => ({
    step: `S${step.step}`,
    count,
  }));

  const loadErrors = [paidOrdersMonth, paidOrders30, recentOrders, invoicesRes, newEnquiries, upcomingCalls, openTickets].some(
    (r) => r.error,
  );
  const n = (r: { count: number | null; error: unknown }) => (r.error ? "—" : String(r.count ?? 0));

  const attention = [
    { label: "Client steps waiting for your review", count: waitingStages.count ?? 0, href: "/admin/engagements" },
    { label: "Quotations waiting for approval", count: quotesAwaiting.count ?? 0, href: "/admin/quotations" },
    { label: "Emails that failed to send", count: failedEmails.count ?? 0, href: "/admin/emails" },
    { label: "Open support tickets", count: openTickets.count ?? 0, href: "/admin/support" },
    { label: "Problem reports (Settings)", count: openProblemReports.count ?? 0, href: "/admin/support#problem-reports" },
  ];
  const attentionTotal = attention.reduce((t, a) => t + a.count, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        title="Dashboard"
        description="Money in, new demand and the work waiting on you. Everything else is in the menu."
        actions={
          <>
            <IssueEngagementModal buttonLabel="New engagement" buttonClassName={adminButton("primary")} />
            <AdminButtonLink href="/admin/quotations/new" icon={Plus}>
              New quotation
            </AdminButtonLink>
            <AdminButtonLink href="/admin/invoices/new" icon={Plus}>
              New invoice
            </AdminButtonLink>
          </>
        }
      />

      <IntegrationHealthPanel />

      {loadErrors ? (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          Some figures could not be loaded and show “—”. The rest are live.
        </p>
      ) : null}

      <section aria-label="Money" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="Collected this month"
          value={paidOrdersMonth.error ? "—" : formatPaise(collectedMonth)}
          hint="Paid on our secure payment page"
          href="/admin/payments?status=paid"
          tone="good"
        />
        <AdminStat
          label="Paid orders (30 days)"
          value={paidOrders30.error ? "—" : orders30.length}
          hint={paidOrders30.error ? undefined : `${formatPaise(sum(orders30))} total`}
          href="/admin/payments"
        />
        <AdminStat
          label="Outstanding invoices"
          value={invoicesRes.error ? "—" : formatINR(outstanding)}
          hint={invoicesRes.error ? undefined : `${formatINR(invoicePaid)} paid to date`}
          href="/admin/invoices"
          tone={outstanding > 0 ? "warn" : "default"}
        />
        <AdminStat
          label="₹49 consultations (30 days)"
          value={paidOrders30.error ? "—" : consultations30}
          href="/admin/bookings"
        />
      </section>

      <section aria-label="Pipeline" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="New enquiries (7 days)"
          value={newEnquiries.error ? "—" : (newEnquiries.count ?? 0) + (newChatLeads.count ?? 0)}
          hint="Website forms + chatbot"
          href="/admin/intake?tab=enquiry"
        />
        <AdminStat label="Upcoming calls" value={n(upcomingCalls)} href="/admin/bookings" />
        <AdminStat label="Active engagements" value={active.length} href="/admin/engagements" />
        <AdminStat label="Active maintenance plans" value={n(activeMaintenance)} href="/admin/subscriptions" />
      </section>

      <CommandCenterCharts
        dailySeries={dailySeries}
        categoryMix={categoryMix}
        engagementSteps={engagementStepsChart}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <AdminCard title="Needs your attention" className="lg:col-span-1">
          {attentionTotal === 0 ? (
            <p className="text-sm text-slate-600">Nothing is waiting on you right now.</p>
          ) : (
            <ul className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
              {attention.map((a) => (
                <li key={a.label}>
                  <Link href={a.href} className="flex min-h-11 items-center justify-between gap-3 py-2.5 text-sm hover:text-[#1565C0]">
                    <span className="text-slate-700">{a.label}</span>
                    <AdminPill tone={a.count > 0 ? "amber" : "neutral"}>{a.count}</AdminPill>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>

        <AdminCard
          title="Active engagements by step"
          className="lg:col-span-2"
          action={<AdminButtonLink href="/admin/engagements" size="sm">All engagements</AdminButtonLink>}
        >
          {active.length === 0 ? (
            <AdminEmpty title="No active engagements" body="Create one with “New engagement” or when a client pays a starting plan." />
          ) : (
            <ul className="space-y-2">
              {byStep.map(({ step, count }) => (
                <li key={step.step} className="grid grid-cols-[minmax(0,11rem)_1fr_2rem] items-center gap-3 text-xs">
                  <span className="break-words text-slate-700">
                    {step.step}. {step.title}
                  </span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <span
                      className="block h-full rounded-full bg-[#1565C0]"
                      style={{ width: `${(count / maxStep) * 100}%` }}
                    />
                  </span>
                  <span className="text-right font-semibold tabular-nums text-[var(--lit-navy,#0B2545)]">{count}</span>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminCard
          title="Recent online orders"
          action={<AdminButtonLink href="/admin/payments" size="sm">All payments</AdminButtonLink>}
        >
          {(recentOrders.data || []).length === 0 ? (
            <AdminEmpty title="No online orders yet" body="Online payments for consultations, plans and quotations appear here." />
          ) : (
            <ul className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
              {(recentOrders.data || []).map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{o.customer_name}</p>
                    <p className="break-words text-xs text-slate-500">
                      {PURPOSE_LABEL[o.purpose] || o.purpose} · {o.item_name}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold tabular-nums">{formatPaise(o.total_paise)}</p>
                    <AdminPill tone={statusTone(o.status)}>{o.status}</AdminPill>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>

        <AdminCard
          title="Latest enquiries"
          action={<AdminButtonLink href="/admin/intake?tab=enquiry" size="sm">All submissions</AdminButtonLink>}
        >
          {(latestLeads.data || []).length === 0 ? (
            <AdminEmpty title="No enquiries yet" />
          ) : (
            <ul className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
              {(latestLeads.data || []).map((l) => (
                <li key={l.id}>
                  <Link href={`/admin/leads/${l.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-[#1565C0]">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{l.name}</p>
                      <p className="break-words text-xs text-slate-500">
                        {[l.company, l.project_type].filter(Boolean).join(" · ") || "General enquiry"} · {formatIST(l.created_at, "date")}
                      </p>
                    </div>
                    <span className="flex shrink-0 items-center gap-2">
                      <AdminPill tone={statusTone(l.status)}>{l.status || "new"}</AdminPill>
                      <ArrowUpRight className="h-4 w-4 text-slate-400" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
