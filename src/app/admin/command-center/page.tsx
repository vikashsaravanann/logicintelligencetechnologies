import { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireCapabilityPage } from "@/lib/auth/session";
import Link from "next/link";
import {
  DollarSign,
  Briefcase,
  Users,
  Calendar,
  Ticket,
  ArrowRight,
  Plus,
  FileText,
  AlertTriangle,
  ListChecks,
  ExternalLink,
  CreditCard,
  ShieldCheck,
  Receipt,
  Mail,
  Zap,
  Globe,
  Settings,
  Shield,
  Layers,
  Search,
  Sparkles,
  Inbox,
  Send,
  Building,
  CheckCircle2,
} from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { paidRevenue, outstandingRevenue, leadScoreLabel, type InvoiceAmountRow } from "@/lib/admin/kpis";
import { formatINR } from "@/lib/format/datetime";
import { listAllEngagements } from "@/lib/engagements/db";
import { IssueEngagementModal } from "@/app/admin/engagements/components/IssueEngagementModal";
import { CANONICAL_13_STAGES, type StageKey } from "@/lib/engagements/types";

export const metadata: Metadata = {
  title: "Executive Dashboard | Logic Intelligence Technologies",
  description: "Real-time revenue charts, form submissions, client engagements, bookings, and operational KPIs.",
  robots: {
    index: false,
    follow: false,
  },
};

export const revalidate = 0;

export default async function AdminCommandCenterPage() {
  const session = await requireCapabilityPage("dashboard.view", "/admin/command-center");
  if (session.role !== "super_admin") {
    redirect("/staff/dashboard?denied=command-center");
  }
  const isSuperAdmin = session.role === "super_admin";

  const now = new Date();
  const nowIso = now.toISOString();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [invoicesRes, projectsRes, leadsRes, bookingsRes, ticketsRes, newLeadsRes, rawEngagements] = await Promise.all([
    isSuperAdmin ? supabaseAdmin.from("invoices").select("amount, status") : Promise.resolve({ data: [], error: null }),
    supabaseAdmin
      .from("projects")
      .select("*", { count: "exact", head: true })
      .not("status", "in", "(Completed,Cancelled,Archived)"),
    supabaseAdmin.from("contact_leads").select("id, name, email, company, lead_score").order("created_at", { ascending: false }).limit(6),
    supabaseAdmin
      .from("bookings")
      .select("*", { count: "exact", head: true })
      .gte("slot_time", nowIso)
      .eq("status", "Scheduled"),
    supabaseAdmin.from("support_tickets").select("*", { count: "exact", head: true }).eq("status", "Open"),
    supabaseAdmin.from("contact_leads").select("*", { count: "exact", head: true }).gte("created_at", sevenDaysAgo),
    listAllEngagements().catch(() => []),
  ]);

  // AUTH13: Scope engagements for non-superadmin staff to assigned projects
  let engagements = rawEngagements;
  if (!isSuperAdmin) {
    const { data: assignments } = await supabaseAdmin
      .from("staff_client_assignments")
      .select("engagement_id, expires_at")
      .eq("staff_user_id", session.userId)
      .eq("status", "active");

    const validEngagementIds = (assignments || [])
      .filter((a) => !a.expires_at || new Date(a.expires_at).getTime() > Date.now())
      .map((a) => a.engagement_id);

    engagements = rawEngagements.filter((e: any) => validEngagementIds.includes(e.id));
  }

  const anyError = Boolean(
    invoicesRes.error || projectsRes.error || leadsRes.error || bookingsRes.error || ticketsRes.error || newLeadsRes.error,
  );

  const invoices = (invoicesRes.data ?? []) as InvoiceAmountRow[];
  const settled = isSuperAdmin ? paidRevenue(invoices) : 0;
  const outstanding = isSuperAdmin ? outstandingRevenue(invoices) : 0;
  const leads = leadsRes.data ?? [];

  const tiles = [
    {
      label: "Settled Revenue",
      value: !isSuperAdmin ? "Restricted" : (invoicesRes.error ? "—" : formatINR(settled)),
      note: !isSuperAdmin ? "Founder / Super Admin only" : "Paid invoices ledger",
      icon: DollarSign,
      tone: "text-emerald-700 bg-emerald-50 border-emerald-200",
    },
    {
      label: "Outstanding",
      value: !isSuperAdmin ? "Restricted" : (invoicesRes.error ? "—" : formatINR(outstanding)),
      note: !isSuperAdmin ? "Founder / Super Admin only" : "Pending + overdue balance",
      icon: FileText,
      tone: "text-amber-700 bg-amber-50 border-amber-200",
    },
    {
      label: "Active Projects",
      value: projectsRes.error ? "—" : String(projectsRes.count ?? 0),
      note: "In-flight delivery SOWs",
      icon: Briefcase,
      tone: "text-blue-700 bg-blue-50 border-blue-200",
    },
    {
      label: "Upcoming Bookings",
      value: bookingsRes.error ? "—" : String(bookingsRes.count ?? 0),
      note: "Scheduled client sessions",
      icon: Calendar,
      tone: "text-purple-700 bg-purple-50 border-purple-200",
    },
    {
      label: "Open Tickets",
      value: ticketsRes.error ? "—" : String(ticketsRes.count ?? 0),
      note: "Awaiting support resolution",
      icon: Ticket,
      tone: "text-rose-700 bg-rose-50 border-rose-200",
    },
    {
      label: "New Leads (7d)",
      value: newLeadsRes.error ? "—" : String(newLeadsRes.count ?? 0),
      note: "Inbound demand trailing 7d",
      icon: Users,
      tone: "text-teal-700 bg-teal-50 border-teal-200",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[var(--lit-border-light,#DFE7EF)]">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-800 text-[10px] font-bold uppercase tracking-wider mb-2 font-mono">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            Live Telemetry · Internal Operations
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--lit-navy,#0B2545)] mb-1">
            Executive Dashboard
          </h1>
          <p className="text-[var(--lit-text-muted,#52677C)] text-sm">
            Unified revenue metrics, visual KPI charts, form submissions, bookings, and active client engagements.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <IssueEngagementModal
            buttonLabel="New Engagement"
            buttonClassName="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--lit-teal,#1FA9A2)] text-white font-bold text-xs uppercase tracking-wider hover:bg-[var(--lit-teal,#1FA9A2)]/90 transition-all shadow-2xs cursor-pointer"
          />
          <Link
            href="/admin/payments"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs uppercase tracking-wider hover:bg-emerald-700 transition-all shadow-2xs"
            title="Super Admin Bank Credit Verification"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Verify Payments</span>
          </Link>
          <Link
            href="/admin/engagements"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs uppercase tracking-wider hover:bg-blue-700 transition-all shadow-2xs"
          >
            <ListChecks className="w-4 h-4" />
            <span>Engagements</span>
          </Link>
          <Link
            href="/admin/workspaces/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--lit-teal,#1FA9A2)] text-white font-bold text-xs uppercase tracking-wider hover:bg-[var(--lit-teal,#1FA9A2)]/90 transition-all shadow-2xs"
            title="Create Staff Admin Workspace"
          >
            <Plus className="w-4 h-4" />
            <span>New Staff Workspace</span>
          </Link>
          <Link
            href="/admin/workspaces"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[var(--lit-border-light,#DFE7EF)] text-[var(--lit-navy,#0B2545)] font-bold text-xs uppercase tracking-wider hover:bg-[var(--lit-cloud,#F7F9FC)] hover:border-slate-300 transition-all shadow-2xs"
            title="Staff Workspaces Directory"
          >
            <Users className="w-4 h-4 text-[var(--lit-teal,#1FA9A2)]" />
            <span>Workspaces</span>
          </Link>
          <Link
            href="/engagement"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--lit-navy,#0B2545)] text-white font-bold text-xs uppercase tracking-wider hover:bg-[#1565C0] transition-all shadow-2xs"
            title="Client 13-Stage Portal Hub"
          >
            <ExternalLink className="w-4 h-4 text-[var(--lit-teal,#1FA9A2)]" />
            <span>Portals Hub</span>
          </Link>
          <Link
            href="/admin/invoices/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--lit-navy,#0B2545)] text-white font-bold text-xs uppercase tracking-wider hover:bg-[var(--lit-navy,#0B2545)]/90 transition-all shadow-2xs"
          >
            <Plus className="w-4 h-4" />
            <span>New Invoice</span>
          </Link>
          <Link
            href="/admin/agreements"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B2545] text-white font-bold text-xs uppercase tracking-wider hover:bg-[#1565C0] transition-all shadow-2xs"
            title="30 Digital Agreements Studio"
          >
            <FileText className="w-4 h-4 text-[var(--lit-teal,#1FA9A2)]" />
            <span>Digital Agreements</span>
          </Link>
          <Link
            href="/admin/careers"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[var(--lit-border-light,#DFE7EF)] text-[var(--lit-navy,#0B2545)] font-bold text-xs uppercase tracking-wider hover:bg-[var(--lit-cloud,#F7F9FC)] hover:border-slate-300 transition-all shadow-2xs"
            title="Review /jobs Applicants & Send E-Sign Agreements"
          >
            <Briefcase className="w-4 h-4 text-[#1565C0]" />
            <span>Careers Applications</span>
          </Link>
          <Link
            href="/admin/proposals/new"
            className="px-3.5 py-2 rounded-xl bg-white border border-[var(--lit-border-light,#DFE7EF)] text-[var(--lit-navy,#0B2545)] font-bold text-xs uppercase tracking-wider hover:bg-[var(--lit-cloud,#F7F9FC)] hover:border-slate-300 transition-all shadow-2xs"
          >
            Draft Proposal
          </Link>
          <Link
            href="/admin/quotations/new"
            className="px-3.5 py-2 rounded-xl bg-white border border-[var(--lit-border-light,#DFE7EF)] text-slate-700 font-bold text-xs uppercase tracking-wider hover:bg-[var(--lit-cloud,#F7F9FC)] hover:border-slate-300 transition-all shadow-2xs"
          >
            + New Quotation
          </Link>
          <Link
            href="/admin/leads"
            className="px-3.5 py-2 rounded-xl bg-white border border-[var(--lit-border-light,#DFE7EF)] text-teal-800 font-bold text-xs uppercase tracking-wider hover:bg-teal-50 hover:border-teal-300 transition-all shadow-2xs"
          >
            CRM Leads
          </Link>
          <Link
            href="/admin/seo/url-inspection"
            className="px-3.5 py-2 rounded-xl bg-white border border-[var(--lit-border-light,#DFE7EF)] text-cyan-800 font-bold text-xs uppercase tracking-wider hover:bg-cyan-50 hover:border-cyan-300 transition-all shadow-2xs"
          >
            SEO Inspect
          </Link>
          <Link
            href="/admin/status"
            className="px-3.5 py-2 rounded-xl bg-white border border-[var(--lit-border-light,#DFE7EF)] text-slate-700 font-bold text-xs uppercase tracking-wider hover:bg-[var(--lit-cloud,#F7F9FC)] hover:border-slate-300 transition-all shadow-2xs"
          >
            Status
          </Link>
        </div>
      </div>

      {anyError ? (
        <div
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs font-medium text-amber-800 flex items-center gap-2.5 shadow-2xs"
          role="alert"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>Some metrics could not be loaded. Figures showing “—” failed to query; the rest are live.</span>
        </div>
      ) : null}

      {/* KPI Tiles Grid */}
      <div className="grid gap-6 grid-cols-2 lg:grid-cols-3">
        {tiles.map((t) => (
          <div
            key={t.label}
            className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 sm:p-6 shadow-2xs transition-all hover:border-[var(--lit-teal,#1FA9A2)]/30"
          >
            <div className="flex items-center justify-between pb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
                {t.label}
              </span>
              <div className={`p-2 rounded-xl border ${t.tone}`}>
                <t.icon className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[var(--lit-navy,#0B2545)] font-mono tracking-tight">
              {t.value}
            </div>
            <p className="text-[11px] font-medium text-[var(--lit-text-muted,#52677C)] mt-1.5">{t.note}</p>
          </div>
        ))}
      </div>

      {/* Visual Revenue & Operations KPI Diagrams */}
      {(() => {
        const totalBilled = settled + outstanding;
        const settledPct = totalBilled > 0 ? Math.round((settled / totalBilled) * 100) : 0;
        const outstandingPct = totalBilled > 0 ? 100 - settledPct : 0;
        const opsBars = [
          { label: "Active Projects", count: projectsRes.count ?? 0, href: "/admin/engagements", barColor: "bg-[#1565C0]" },
          { label: "New Leads (7d)", count: newLeadsRes.count ?? 0, href: "/admin/leads", barColor: "bg-emerald-600" },
          { label: "Upcoming Bookings", count: bookingsRes.count ?? 0, href: "/admin/bookings", barColor: "bg-indigo-600" },
          { label: "Open Support Tickets", count: ticketsRes.count ?? 0, href: "/admin/support", barColor: "bg-rose-600" },
        ];
        const maxBar = Math.max(1, ...opsBars.map((b) => b.count));

        return (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Revenue & Collection Diagram */}
            <div className="rounded-2xl border border-[#DFE7EF] bg-white p-6 shadow-2xs space-y-5">
              <div className="flex items-center justify-between border-b border-[#DFE7EF] pb-3">
                <div>
                  <h2 className="text-sm font-bold text-[#121826] uppercase tracking-wider">
                    Revenue &amp; Collection Overview
                  </h2>
                  <p className="text-xs text-[#52677C] mt-0.5">
                    Settled invoices vs. pending &amp; overdue receivables
                  </p>
                </div>
                <Link href="/admin/analytics" className="text-xs font-bold text-[#1565C0] hover:underline">
                  Full Analytics →
                </Link>
              </div>

              {isSuperAdmin ? (
                <div className="space-y-4">
                  <div className="h-4 w-full rounded-full bg-slate-100 overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-600 transition-all"
                      style={{ width: `${settledPct}%` }}
                      title={`Settled: ${settledPct}%`}
                    />
                    <div
                      className="h-full bg-amber-500 transition-all"
                      style={{ width: `${outstandingPct}%` }}
                      title={`Outstanding: ${outstandingPct}%`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
                      <div className="flex items-center gap-2 text-[#52677C] font-medium">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                        <span>Settled ({settledPct}%)</span>
                      </div>
                      <div className="mt-1 text-lg font-black font-mono text-[#121826]">
                        {formatINR(settled)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
                      <div className="flex items-center gap-2 text-[#52677C] font-medium">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                        <span>Outstanding ({outstandingPct}%)</span>
                      </div>
                      <div className="mt-1 text-lg font-black font-mono text-[#121826]">
                        {formatINR(outstanding)}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#52677C] py-6">
                  Financial revenue diagrams are visible to Founder / Super Admin accounts only.
                </p>
              )}
            </div>

            {/* Inquiries, Bookings & Delivery Distribution */}
            <div className="rounded-2xl border border-[#DFE7EF] bg-white p-6 shadow-2xs space-y-5">
              <div className="flex items-center justify-between border-b border-[#DFE7EF] pb-3">
                <div>
                  <h2 className="text-sm font-bold text-[#121826] uppercase tracking-wider">
                    Inquiries, Bookings &amp; Delivery Graph
                  </h2>
                  <p className="text-xs text-[#52677C] mt-0.5">
                    Live distribution across active forms, bookings, tickets, and projects
                  </p>
                </div>
                <Link href="/admin/intake" className="text-xs font-bold text-[#1565C0] hover:underline">
                  All Form Submissions →
                </Link>
              </div>

              <div className="space-y-3.5">
                {opsBars.map((b) => (
                  <Link key={b.label} href={b.href} className="block group">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-[#121826] group-hover:text-[#1565C0] transition-colors">
                        {b.label}
                      </span>
                      <span className="font-mono font-bold text-[#121826]">{b.count}</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${b.barColor} transition-all`}
                        style={{ width: `${Math.max(4, Math.round((b.count / maxBar) * 100))}%` }}
                      />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Lead-to-Engagement Conversion Funnel & 13-Stage Distribution */}
      {(() => {
        const stageGroups = [
          { label: "Discovery & Scoping (S1–S4)", stages: ["checklist", "discovery", "proposal", "sow"], color: "bg-[#1565C0]" },
          { label: "Commercial & Kickoff (S5–S7)", stages: ["initial_invoice", "onboarding", "technical_spec"], color: "bg-indigo-600" },
          { label: "Build & Acceptance (S8–S10)", stages: ["development", "acceptance", "delivery_acceptance"], color: "bg-emerald-600" },
          { label: "Settlement & Handover (S11–S13)", stages: ["final_payment", "handover", "support"], color: "bg-slate-700" },
        ];
        const groupCounts = stageGroups.map((g) => ({
          ...g,
          count: engagements.filter((e) => g.stages.includes(e.current_stage || "checklist")).length,
        }));
        const totalEng = Math.max(1, engagements.length);

        const funnelSteps = [
          { label: "1. Website & Form Inquiries (7d)", count: newLeadsRes.count ?? 0, href: "/admin/intake" },
          { label: "2. Scheduled Consultations", count: bookingsRes.count ?? 0, href: "/admin/bookings" },
          { label: "3. Active Client Engagements", count: engagements.filter((e) => e.status === "active").length, href: "/admin/engagements" },
          { label: "4. Open Support Tickets", count: ticketsRes.count ?? 0, href: "/admin/support" },
        ];

        return (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* 13-Stage Portfolio Distribution */}
            <div className="rounded-2xl border border-[#DFE7EF] bg-white p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#DFE7EF] pb-3">
                <div>
                  <h2 className="text-sm font-bold text-[#121826] uppercase tracking-wider">
                    13-Stage Portfolio Distribution
                  </h2>
                  <p className="text-xs text-[#52677C] mt-0.5">
                    Where active client projects sit across the delivery lifecycle
                  </p>
                </div>
                <Link href="/admin/engagements" className="text-xs font-bold text-[#1565C0] hover:underline">
                  All Engagements →
                </Link>
              </div>
              <div className="space-y-3">
                {groupCounts.map((g) => {
                  const pct = Math.round((g.count / totalEng) * 100);
                  return (
                    <div key={g.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#121826]">{g.label}</span>
                        <span className="font-mono font-bold text-[#52677C]">{g.count} ({pct}%)</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full rounded-full ${g.color}`} style={{ width: `${Math.max(g.count > 0 ? 6 : 0, pct)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Conversion & Attention Queue */}
            <div className="rounded-2xl border border-[#DFE7EF] bg-white p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#DFE7EF] pb-3">
                <div>
                  <h2 className="text-sm font-bold text-[#121826] uppercase tracking-wider">
                    Conversion Funnel &amp; Action Queue
                  </h2>
                  <p className="text-xs text-[#52677C] mt-0.5">
                    Direct jump to items requiring review or follow-up
                  </p>
                </div>
                <Link href="/admin/payments" className="text-xs font-bold text-[#1565C0] hover:underline">
                  Verify Payments →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {funnelSteps.map((s) => (
                  <Link
                    key={s.label}
                    href={s.href}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white hover:border-[#1565C0]/40 p-3.5 transition-all"
                  >
                    <p className="text-[11px] font-semibold text-[#52677C]">{s.label}</p>
                    <p className="text-2xl font-black font-mono text-[#121826] mt-1">{s.count}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Client Lifecycle Architecture & Health Telemetry */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--lit-navy,#0B2545)] tracking-tight flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--lit-blue,#1565C0)]/10 text-[var(--lit-blue,#1565C0)]">
                <ListChecks className="w-3.5 h-3.5" />
              </span>
              <span>Client Lifecycle Architecture &amp; Health Telemetry</span>
            </h2>
            <p className="text-xs text-[var(--lit-text-muted,#52677C)]">
              Universal 13-stage milestone governance, cryptographic portal access tokens, and bank UPI audit reconciliation.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/engagement"
              className="text-xs font-bold text-[var(--lit-blue,#1565C0)] hover:underline flex items-center gap-1"
            >
              <span>Client Portal Hub</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <span className="text-slate-300">·</span>
            <Link
              href="/admin/engagements"
              className="text-xs font-bold text-[var(--lit-teal,#1FA9A2)] hover:underline flex items-center gap-1"
            >
              <span>Engagements Registry</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* 4 Mini Telemetry Metrics */}
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-4">
          <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4 shadow-2xs">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)] block mb-1">
              Active Portfolios
            </span>
            <span className="text-2xl font-black font-mono text-[var(--lit-navy,#0B2545)]">
              {engagements.filter((e) => e.status === "active").length}
            </span>
            <p className="text-[11px] text-[var(--lit-text-muted,#52677C)] mt-1">In-flight client journeys</p>
          </div>

          <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4 shadow-2xs">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)] block mb-1">
              13-Stage Governance
            </span>
            <span className="text-2xl font-black font-mono text-[var(--lit-blue,#1565C0)]">
              100%
            </span>
            <p className="text-[11px] text-[var(--lit-text-muted,#52677C)] mt-1">Cryptographic token security</p>
          </div>

          <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4 shadow-2xs">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)] block mb-1">
              Payment Governance
            </span>
            <span className="text-2xl font-black font-mono text-emerald-700">
              Zero-Gateway
            </span>
            <p className="text-[11px] text-[var(--lit-text-muted,#52677C)] mt-1">Manual UPI &amp; Bank Audit</p>
          </div>

          <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4 shadow-2xs">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)] block mb-1">
              Total Engagements
            </span>
            <span className="text-2xl font-black font-mono text-purple-700">
              {engagements.length}
            </span>
            <p className="text-[11px] text-[var(--lit-text-muted,#52677C)] mt-1">Registered enterprise clients</p>
          </div>
        </div>

        {/* Recent Engagements Summary Card */}
        <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--lit-border-light,#DFE7EF)] mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[var(--lit-navy,#0B2545)] uppercase tracking-wider">
                In-Flight Client Portals &amp; Active Stages
              </span>
            </div>
            <Link
              href="/admin/engagements/new"
              className="text-xs font-bold text-[var(--lit-teal,#1FA9A2)] hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register New Client</span>
            </Link>
          </div>

          <div className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
            {engagements.length === 0 ? (
              <p className="text-xs text-[var(--lit-text-muted,#52677C)] py-6 text-center font-medium">
                No active client engagements found.
              </p>
            ) : (
              engagements.slice(0, 4).map((eng) => {
                const currentKey = (eng.current_stage || "checklist") as StageKey;
                const stageDef = CANONICAL_13_STAGES[currentKey] || CANONICAL_13_STAGES.checklist;
                return (
                  <div
                    key={eng.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:bg-[var(--lit-cloud,#F7F9FC)]/50 rounded-xl px-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--lit-navy,#0B2545)] text-sm">
                          {eng.company_name}
                        </span>
                        <span className="px-2 py-0.5 rounded-md font-mono text-[10px] font-bold bg-[#E7F3FF] text-[#1565C0] border border-[#B9DCFF]">
                          {eng.engagement_ref}
                        </span>
                      </div>
                      <p className="text-[var(--lit-text-muted,#52677C)] text-xs mt-0.5 truncate">
                        {eng.project_title} · <span className="font-mono text-slate-600">{eng.contact_name} ({eng.contact_email})</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-slate-100 text-slate-800 border border-slate-200">
                        <span className="w-2 h-2 rounded-full bg-[var(--lit-teal,#1FA9A2)]"></span>
                        <span>S{stageDef.ordinal}: {stageDef.shortTitle}</span>
                      </span>
                      <Link
                        href={`/engagement/${eng.engagement_ref}`}
                        className="px-2.5 py-1 rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-white hover:bg-[var(--lit-cloud,#F7F9FC)] text-xs font-semibold text-[var(--lit-navy,#0B2545)] shadow-2xs transition-colors flex items-center gap-1"
                        title="Open client-facing portal"
                      >
                        <span>Portal</span>
                        <ExternalLink className="w-3 h-3 text-[#1565C0]" />
                      </Link>
                      <Link
                        href={`/admin/engagements/${eng.id}`}
                        className="px-2.5 py-1 rounded-lg bg-[var(--lit-navy,#0B2545)] hover:bg-[#123663] text-white text-xs font-semibold shadow-2xs transition-colors"
                      >
                        Manage →
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Recent Inbound Leads Section */}
      <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--lit-border-light,#DFE7EF)] pb-4">
          <h2 className="text-sm font-bold text-[var(--lit-navy,#0B2545)] uppercase tracking-wider flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-teal,#1FA9A2)]/10 text-[var(--lit-teal,#1FA9A2)]">
              <Users className="w-4 h-4" />
            </span>
            <span>Recent Inbound Inquiries</span>
          </h2>
          <Link
            href="/admin/leads"
            className="text-xs text-[var(--lit-teal,#1FA9A2)] font-bold hover:underline flex items-center gap-1"
          >
            <span>View All Leads</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {leadsRes.error ? (
          <p className="text-xs text-rose-600 py-6 text-center font-medium">Could not load recent leads.</p>
        ) : (
          <div className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
            {leads.length > 0 ? (
              leads.map((l) => (
                <div
                  key={l.id}
                  className="py-3.5 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:bg-[var(--lit-cloud,#F7F9FC)] rounded-xl transition-colors"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/admin/leads/${l.id}`}
                      className="font-bold text-[var(--lit-navy,#0B2545)] hover:text-[var(--lit-teal,#1FA9A2)] text-sm block truncate transition-colors"
                    >
                      {l.name}
                    </Link>
                    <p className="text-[var(--lit-text-muted,#52677C)] text-xs mt-0.5 truncate">
                      {l.email} {l.company ? `· ${l.company}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-[var(--lit-teal,#1FA9A2)]/10 text-[var(--lit-teal,#1FA9A2)] border border-[var(--lit-teal,#1FA9A2)]/20">
                      Score: {leadScoreLabel(l.lead_score)}
                    </span>
                    <Link
                      href={`/admin/leads/${l.id}`}
                      className="px-3 py-1.5 rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-white hover:bg-[var(--lit-cloud,#F7F9FC)] text-xs font-semibold text-[var(--lit-navy,#0B2545)] shadow-2xs transition-colors"
                    >
                      Dossier →
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-[var(--lit-text-muted,#52677C)] py-8 text-center font-medium">
                No leads recorded yet.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
