import { taskState } from "@/lib/staff/work-status";
import Link from "next/link";
import { requireStaffPortal } from "@/lib/auth/staff-portal";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { presetForJobTitle } from "@/config/staff-role-presets";
import {
  Briefcase,
  CheckCircle2,
  FileCheck2,
  FolderKanban,
  LifeBuoy,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface RoleWorkspaceConfig {
  badge: string;
  headline: string;
  summary: string;
  quickActions: Array<{ label: string; href: string; desc: string }>;
}

function getRoleWorkspaceConfig(role: string, department: string): RoleWorkspaceConfig {
  const deptLower = department.toLowerCase();

  if (role === "admin" || deptLower.includes("executive")) {
    return {
      badge: "Executive & Leadership Workspace",
      headline: "Strategic Delivery, Governance & Agreements",
      summary:
        "Monitor assigned client engagements, issue binding Digital Agreements, review quotations, and track executive deliverables.",
      quickActions: [
        { label: "Digital Agreements Studio", href: "/staff/agreements", desc: "Create & dispatch 30-type contracts" },
        { label: "Client Engagements", href: "/staff/projects", desc: "Review delivery steps" },
        { label: "Quotations & Commercials", href: "/staff/quotations", desc: "Draft & review commercial quotes" },
        { label: "Leads Pipeline", href: "/staff/leads", desc: "Review incoming enquiries" },
      ],
    };
  }

  if (deptLower.includes("sales") || deptLower.includes("growth")) {
    return {
      badge: "Sales & Growth Workspace",
      headline: "Pipeline Velocity, Leads & Quotations",
      summary:
        "Manage qualified leads, prepare commercial quotations, and coordinate client handoffs.",
      quickActions: [
        { label: "Leads Pipeline", href: "/staff/leads", desc: "Qualify & follow up on leads" },
        { label: "Quotations", href: "/staff/quotations", desc: "Prepare client proposals" },
        { label: "Documents Vault", href: "/staff/documents", desc: "Access sales collateral" },
        { label: "My Tasks", href: "/staff/tasks", desc: "Track daily growth targets" },
      ],
    };
  }

  if (role === "operations") {
    return {
      badge: "Operations & Delivery Workspace",
      headline: "Execution Pipelines, SLAs & Client Milestones",
      summary:
        "Coordinate assigned client engagements, manage delivery checklists, and resolve operational bottlenecks.",
      quickActions: [
        { label: "Assigned Engagements", href: "/staff/projects", desc: "Manage active client stages" },
        { label: "Digital Agreements", href: "/staff/agreements", desc: "Prepare SOW & onboarding docs" },
        { label: "Support Escalations", href: "/staff/support", desc: "Monitor open client tickets" },
        { label: "My Tasks", href: "/staff/tasks", desc: "Track operational deliverables" },
      ],
    };
  }

  if (role === "support") {
    return {
      badge: "Support & Client Success Workspace",
      headline: "Ticket Triage & Client Communications",
      summary:
        "Resolve client support tickets quickly, respond to portal messages, and escalate engineering blockers.",
      quickActions: [
        { label: "Support Ticket Queue", href: "/staff/support", desc: "Triage & reply to open tickets" },
        { label: "Client Messages", href: "/staff/messages", desc: "Respond to project threads" },
        { label: "Assigned Projects", href: "/staff/projects", desc: "Inspect client stage context" },
        { label: "My Tasks", href: "/staff/tasks", desc: "Track follow-up actions" },
      ],
    };
  }

  return {
    badge: "Engineering, QA & Design Workspace",
    headline: "Technical Control Room & Assigned Deliverables",
    summary:
      "Focus on assigned engineering tasks, technical specification stages, and security-compliant delivery.",
    quickActions: [
      { label: "My Assigned Tasks", href: "/staff/tasks", desc: "View sprint tasks & priorities" },
      { label: "Assigned Project Stages", href: "/staff/projects", desc: "Inspect technical specs & builds" },
      { label: "Documents", href: "/staff/documents", desc: "Review architecture & spec files" },
      { label: "Security & MFA", href: "/staff/settings/security", desc: "Manage sessions & MFA" },
    ],
  };
}

/** Pages that need a module or role; anything not listed is open to every active staff member. */
const SHORTCUT_CAPABILITY: Record<string, string> = {
  "/staff/leads": "leads.read",
  "/staff/quotations": "quotation.technical_draft.create",
  "/staff/invoices": "invoice.preparation.create",
};

function canOpen(href: string, ctx: { role: string; capabilities: string[]; isSuperAdmin: boolean }): boolean {
  if (ctx.isSuperAdmin) return true;
  if (href === "/staff/agreements") return ["admin", "operations"].includes(ctx.role);
  const cap = SHORTCUT_CAPABILITY[href];
  return !cap || ctx.capabilities.includes(cap);
}

export default async function StaffDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }> | { denied?: string };
}) {
  const params = await searchParams;
  const ctx = await requireStaffPortal("/staff/dashboard");
  const baseConfig = getRoleWorkspaceConfig(ctx.role, ctx.department);
  const preset = presetForJobTitle(ctx.jobTitle);
  const roleConfig = {
    ...baseConfig,
    summary: preset ? preset.focus : baseConfig.summary,
    // Only show shortcuts this person can actually open.
    quickActions: baseConfig.quickActions.filter((a) => canOpen(a.href, ctx)),
  };

  let tasks: Array<{
    id: string;
    title: string;
    state: string;
    priority: string;
    due_at: string | null;
  }> = [];
  try {
    const { data, error } = await supabaseAdmin
      .from("staff_tasks")
      .select("id, title, state, priority, due_at")
      .eq("workspace_id", ctx.workspaceId)
      .order("created_at", { ascending: false })
      .limit(5);
    if (!error) tasks = data || [];
  } catch (e: unknown) {
    console.error("[staff/dashboard] tasks:", e);
  }

  let activeAssignments: Array<{
    id: string;
    assignment_role: string;
    title: string;
    engagementId: string | null;
  }> = [];
  try {
    const { data, error } = await supabaseAdmin
      .from("staff_client_assignments")
      .select("id, assignment_role, status, expires_at, engagement_id")
      .eq("staff_user_id", ctx.userId)
      .eq("status", "active")
      .limit(8);
    if (!error) {
      const rows = (data || []).filter(
        (a) => !a.expires_at || new Date(a.expires_at).getTime() > Date.now()
      );
      const engIds = rows.map((r) => r.engagement_id).filter(Boolean) as string[];
      const titleMap = new Map<string, string>();
      if (engIds.length) {
        const engs = await must(supabaseAdmin
          .from("client_engagements")
          .select("id, project_title, company_name")
          .in("id", engIds));
        (engs || []).forEach((e) => {
          titleMap.set(e.id, e.project_title || e.company_name || "Engagement");
        });
      }
      activeAssignments = rows.map((a) => ({
        id: a.id,
        assignment_role: a.assignment_role,
        engagementId: a.engagement_id || null,
        title: (a.engagement_id && titleMap.get(a.engagement_id)) || "Assigned engagement",
      }));
    }
  } catch (e: unknown) {
    console.error("[staff/dashboard] assignments:", e);
  }

  let openTicketsCount = 0;
  if (ctx.role === "support" || ctx.role === "operations" || ctx.role === "admin") {
    try {
      const { count } = await supabaseAdmin
        .from("support_tickets")
        .select("*", { count: "exact", head: true })
        .ilike("status", "open");
      openTicketsCount = count || 0;
    } catch {
      openTicketsCount = 0;
    }
  }

  return (
    <div className="space-y-6">
      {/* Role-Specific Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-0.5 text-[11px] font-semibold text-blue-700 border border-blue-200">
              <Sparkles className="w-3 h-3" />
              {roleConfig.badge}
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Welcome, {ctx.fullName}
            </h1>
            <p className="text-sm text-slate-600">
              {ctx.jobTitle} &middot; {ctx.department}
              {ctx.employeeCode ? ` · Code ${ctx.employeeCode}` : ""}
            </p>
            <p className="text-xs text-slate-500 max-w-2xl pt-0.5">{roleConfig.summary}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Private Workspace ({ctx.workspaceStatus})
            </span>
          </div>
        </div>
      </div>

      {params?.denied ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Access restricted for module: <code className="font-mono">{params.denied}</code>. Your
          account is strictly scoped to your assigned role workspace.
        </div>
      ) : null}

      {/* Role-Specific Quick Action Cards */}
      <section>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          {roleConfig.headline}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {roleConfig.quickActions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-blue-500 hover:shadow-sm transition-all flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">{action.label}</span>
                <Briefcase className="w-4 h-4 text-blue-600 shrink-0" />
              </div>
              <p className="text-xs text-slate-500">{action.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Isolated Data Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-600" />
              My Assigned Tasks
            </h2>
            <Link href="/staff/tasks" className="text-xs font-medium text-teal-700 hover:underline">
              View all
            </Link>
          </div>
          {tasks.length > 0 ? (
            <ul className="space-y-2">
              {tasks.map((t) => (
                <li key={t.id} className="rounded-lg border border-slate-100 px-3 py-2 text-sm">
                  <p className="font-medium text-slate-800">{t.title}</p>
                  <p className="text-xs text-slate-500">
                    {taskState(t.state)} &middot; {t.priority} priority
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No tasks currently assigned to your workspace.</p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-blue-600" />
              Assigned Client Projects
            </h2>
            <Link href="/staff/projects" className="text-xs font-medium text-teal-700 hover:underline">
              View all
            </Link>
          </div>
          {activeAssignments.length > 0 ? (
            <ul className="space-y-2">
              {activeAssignments.map((a) => (
                <li key={a.id} className="rounded-lg border border-slate-100 px-3 py-2 text-sm">
                  {a.engagementId ? (
                    <Link
                      href={`/staff/projects/${a.engagementId}`}
                      className="font-medium text-slate-800 hover:text-blue-700"
                    >
                      {a.title}
                    </Link>
                  ) : (
                    <p className="font-medium text-slate-800">{a.title}</p>
                  )}
                  <p className="text-xs text-slate-500">{a.assignment_role}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No client engagements currently assigned.</p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="mb-3 text-sm font-semibold text-slate-900 flex items-center gap-2">
            {ctx.role === "support" ? (
              <LifeBuoy className="w-4 h-4 text-emerald-600" />
            ) : ctx.role === "admin" || ctx.role === "operations" ? (
              <FileCheck2 className="w-4 h-4 text-indigo-600" />
            ) : (
              <TrendingUp className="w-4 h-4 text-slate-700" />
            )}
            Workspace Telemetry
          </h2>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Role Access Level</dt>
              <dd className="font-medium text-slate-800 capitalize">{ctx.role}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Department</dt>
              <dd className="font-medium text-slate-800">{ctx.department}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Granted Modules</dt>
              <dd className="font-medium text-slate-800">{ctx.capabilities.length}</dd>
            </div>
            {(ctx.role === "support" || ctx.role === "operations" || ctx.role === "admin") && (
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Open Support Tickets</dt>
                <dd className="font-semibold text-slate-900">{openTicketsCount}</dd>
              </div>
            )}
            <div className="pt-2 flex items-center justify-between border-t border-slate-100">
              <Link href="/staff/profile" className="text-xs font-medium text-teal-700 hover:underline">
                My Profile &rarr;
              </Link>
              <Link href="/staff/messages" className="text-xs font-medium text-blue-700 hover:underline inline-flex items-center gap-1">
                <MessageSquare className="w-3 h-3" />
                Messages
              </Link>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
