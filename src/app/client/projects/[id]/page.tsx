import { adminButton } from "@/components/portal/ui";
import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BackButton from "@/components/navigation/back-button";
import {
  CheckCircle2,
  Clock,
  Calendar,
  ArrowRight,
  ShieldCheck,
  FileText,
  PlusCircle,
  Briefcase,
  GitBranch,
  Layers,
  Sparkles,
  Users,
} from "lucide-react";
import { getPortalContext, getOwnRow, listOwnRows } from "@/lib/client-portal/data";
import { formatINR, formatIST } from "@/lib/format/datetime";
import { getDeliveryTeamForClientProject } from "@/lib/collaboration/project-collaboration-service";

interface Props {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: "Project Milestone Details | Client Portal | Logic Intelligence Technologies",
  description: "The progress, the team and the invoices of your project.",
};

export const revalidate = 0;

export default async function ClientProjectDetailPage({ params }: Props) {
  const { id } = await params;

  const portal = await getPortalContext(`/client/projects/${id}`);
  const [project, allInvoices, deliveryTeam] = await Promise.all([
    getOwnRow(portal, "projects", id),
    listOwnRows(portal, "invoices"),
    getDeliveryTeamForClientProject(id, portal.user.id),
  ]);

  if (!project) {
    notFound();
  }

  const projectInvoices = allInvoices?.filter((inv) => inv.project_id === id) || [];
  const isDone = (project.progress ?? 0) === 100 || project.status === "Completed";
  const statusStyle = isDone
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : project.status === "In Progress" || project.status === "Active"
      ? "bg-teal-50 text-[var(--lit-teal,#1FA9A2)] border-teal-200"
      : "bg-blue-50 text-blue-700 border-blue-200";

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Navigation Breadcrumb */}
      <div>
        <BackButton fallbackHref="/client/projects" label="Back to Projects" inline />
      </div>

      {/* Project Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-[var(--lit-border-light,#DFE7EF)]">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-bold uppercase tracking-wider bg-slate-100 text-[var(--lit-navy,#0B2545)] border border-slate-200">
              {project.project_code || "PRJ-LIT"}
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider border font-mono ${statusStyle}`}>
              {project.status || "In Progress"}
            </span>
            <span className="text-xs text-[var(--lit-text-muted,#52677C)]">
              Client: <strong className="text-[var(--lit-ink,#121826)]">{project.client_name}</strong>
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--lit-navy,#0B2545)] font-poppins tracking-tight">
            {project.name}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--lit-text-muted,#52677C)] mt-1">
            The progress, the team and the invoices of this project.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/client/support?project=${encodeURIComponent(project.project_code || project.name)}`}
            className={adminButton("secondary", "md")}
          >
            <PlusCircle className="w-4 h-4 text-[var(--lit-teal,#1FA9A2)]" />
            <span>Report Blocker</span>
          </Link>
          <Link
            href="/book-consultation"
            className={adminButton("primary", "md")}
          >
            <Calendar className="w-4 h-4 text-cyan-300" />
            <span>Sprint Review Call</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Overall Progress */}
        <div className="p-5 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
            <span>Overall Progress</span>
            <GitBranch className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[var(--lit-navy,#0B2545)] font-poppins">
            {project.progress ?? 0}%
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--lit-cloud,#F7F9FC)] border border-slate-200 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[var(--lit-teal,#1FA9A2)] to-[var(--lit-blue,#1565C0)] rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, project.progress ?? 0))}%` }}
            />
          </div>
        </div>

        {/* Project SOW Value */}
        <div className="p-5 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
            <span>Committed Value</span>
            <Briefcase className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[var(--lit-navy,#0B2545)] font-poppins">
            {formatINR(project.value)}
          </div>
          <p className="text-[11px] text-[var(--lit-text-muted,#52677C)]">
            As agreed
          </p>
        </div>

        {/* Target Delivery Date */}
        <div className="p-5 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
            <span>Target Completion</span>
            <Clock className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-base sm:text-lg font-bold text-[var(--lit-navy,#0B2545)] font-poppins truncate">
            {project.due_date ? formatIST(project.due_date, "date") : "Not set yet"}
          </div>
          <p className="text-[11px] text-[var(--lit-text-muted,#52677C)]">
            Planned date
          </p>
        </div>

        {/* Security & Verification */}
        <div className="p-5 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
            <span>Access</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-base sm:text-lg font-bold text-emerald-700 font-poppins">
            Private
          </div>
          <p className="text-[11px] text-[var(--lit-text-muted,#52677C)]">
            Only you and our team can see this project
          </p>
        </div>
      </div>

      {/* Assigned LIT Delivery Team */}
      <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[var(--lit-border-light,#DFE7EF)]">
          <div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-teal-600" />
              <h2 className="text-lg font-bold text-[var(--lit-navy,#0B2545)] font-poppins tracking-tight">
                Assigned LIT Delivery Team
              </h2>
            </div>
            <p className="text-xs text-[var(--lit-text-muted,#52677C)] mt-0.5">
              The people who work on your project.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-[var(--lit-navy,#0B2545)] border border-slate-200 self-start sm:self-auto font-mono">
            {deliveryTeam.length} {deliveryTeam.length === 1 ? "Specialist" : "Specialists"} Assigned
          </span>
        </div>

        {deliveryTeam.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-[var(--lit-cloud,#F7F9FC)]/50 p-6 text-center text-xs text-[var(--lit-text-muted,#52677C)] space-y-1.5">
            <Users className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="font-medium text-[var(--lit-navy,#0B2545)]">Your team is not assigned yet</p>
            <p>We are choosing the team for your project. Until then, please write to hello@logicintelligencetechnologies.in.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {deliveryTeam.map((member) => (
              <div
                key={member.userId}
                className="p-5 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)]/30 hover:bg-white transition-all space-y-3"
              >
                <div className="flex items-start gap-3.5">
                  <div className="relative w-12 h-15 rounded-lg overflow-hidden border border-[var(--lit-border-light,#DFE7EF)] bg-slate-100 shrink-0 aspect-[4/5] flex items-center justify-center">
                    {member.portraitUrl || member.avatarUrl ? (
                      <img
                        src={member.portraitUrl || member.avatarUrl || ""}
                        alt={member.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-bold text-xs text-[var(--lit-navy,#0B2545)] bg-slate-200">
                        {member.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[var(--lit-navy,#0B2545)] font-poppins truncate">
                        {member.name}
                      </h3>
                      {member.isPrimaryLead && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-50 text-[var(--lit-teal,#1FA9A2)] border border-teal-200 shrink-0 font-mono">
                          Team Lead
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-[var(--lit-teal,#1FA9A2)] mt-0.5">
                      {member.role}
                    </p>
                    {member.bio && (
                      <p className="text-[11px] text-[var(--lit-text-muted,#52677C)] mt-1 line-clamp-2">
                        {member.bio}
                      </p>
                    )}
                  </div>
                </div>

                {member.skills && member.skills.length > 0 && (
                  <div className="pt-2 border-t border-[var(--lit-border-light,#DFE7EF)] flex flex-wrap gap-1.5">
                    {member.skills.slice(0, 4).map((skill, sIdx) => (
                      <span
                        key={sIdx}
                        className="px-2 py-0.5 rounded text-[10px] bg-white border border-[var(--lit-border-light,#DFE7EF)] text-[var(--lit-navy,#0B2545)] font-mono"
                      >
                        {skill}
                      </span>
                    ))}
                    {member.skills.length > 4 && (
                      <span className="px-1.5 py-0.5 text-[10px] text-[var(--lit-text-muted,#52677C)] font-mono">
                        +{member.skills.length - 4}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Associated Invoices Section */}
      {projectInvoices.length > 0 && (
        <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-6 sm:p-8 space-y-4 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--lit-border-light,#DFE7EF)]">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-teal-600" />
              <h2 className="text-base font-bold text-[var(--lit-navy,#0B2545)] font-poppins">
                Milestone Invoices & Billing
              </h2>
            </div>
            <Link
              href="/client/invoices"
              className="text-xs font-semibold text-[var(--lit-teal,#1FA9A2)] hover:underline inline-flex items-center gap-1"
            >
              <span>View All Invoices</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
            {projectInvoices.map((inv) => (
              <div key={inv.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono font-bold text-[var(--lit-navy,#0B2545)]">
                    {inv.invoice_code || "INV-LIT"}
                  </span>
                  <span className="text-[var(--lit-text-muted,#52677C)] ml-3">
                    Due: {inv.due_date ? formatIST(inv.due_date, "date") : "Due on receipt"}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-bold text-[var(--lit-navy,#0B2545)] font-mono">
                    {formatINR(inv.amount)}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase font-mono border ${
                      inv.status === "Paid"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-amber-50 text-amber-700 border-amber-200"
                    }`}
                  >
                    {inv.status || "Pending"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Engineering Delivery Assurance Card */}
      <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50/40 via-white to-blue-50/30 p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            <h3 className="text-sm font-bold text-[var(--lit-navy,#0B2545)] font-poppins">
              Ownership after the handover
            </h3>
          </div>
          <p className="text-xs text-[var(--lit-text-muted,#52677C)] max-w-2xl">
            After the final payment, the source code and the rights in the work made for you pass to you, as your agreement says.
          </p>
        </div>
        <Link
          href="/client/documents"
          className={adminButton("secondary", "md", "shrink-0")}
        >
          <span>Document Vault</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
