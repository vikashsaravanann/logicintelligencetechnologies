import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import BackButton from "@/components/navigation/back-button";
import { AdminEmpty, AdminPageHeader, AdminPill, AdminStat, adminButton, statusTone } from "@/components/portal/ui";
import { getPortalContext } from "@/lib/client-portal/data";
import { listClientProjects } from "@/lib/client-portal/documents";
import { formatIST } from "@/lib/format/datetime";

export const metadata: Metadata = {
  title: "Projects | Client Portal | Logic Intelligence Technologies",
  description: "Your projects and the step each one is on.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ClientProjectsPage() {
  const { user } = await getPortalContext("/client/projects");
  const projects = await listClientProjects(user);
  const count = (status: string) => projects.filter((p) => p.status === status).length;
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader
        back={<BackButton fallbackHref="/client/dashboard" label="Back to Dashboard" inline />}
        title="Projects"
        description="Your projects, the step each one is on and what comes next."
        actions={
          <>
            <Link href="/client/messages" className={adminButton("secondary")}>Write to the team</Link>
            <Link href="/book-consultation" className={adminButton("primary")}>Book a call</Link>
          </>
        }
      />
      {projects.length ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <AdminStat label="All projects" value={projects.length} />
            <AdminStat label="Running now" value={count("active")} />
            <AdminStat label="Completed" value={count("completed")} />
          </div>
          <ul className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {projects.map((p) => (
              <li key={p.id} className="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 sm:p-6">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-xs text-[var(--lit-text-muted,#52677C)]">{p.reference}</p>
                    <AdminPill tone={statusTone(p.status)}>{p.status}</AdminPill>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-[var(--lit-navy,#0B2545)]">{p.title}</h2>
                  <p className="mt-0.5 text-sm text-[var(--lit-text-muted,#52677C)]">{p.company}</p>
                  <div className="mt-5 flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-semibold text-[var(--lit-navy,#0B2545)]">{p.currentStep}</span>
                    <span className="shrink-0 tabular-nums text-[var(--lit-text-muted,#52677C)]">{p.stepsDone} of {p.stepCount} steps done</span>
                  </div>
                  <progress value={p.stepsDone} max={p.stepCount} aria-label={`${p.stepsDone} of ${p.stepCount} steps done`} className="mt-2 h-2 w-full overflow-hidden rounded-full accent-[#1565C0]" />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--lit-border-light,#DFE7EF)] pt-4">
                  <span className="text-xs text-[var(--lit-text-muted,#52677C)]">Updated {formatIST(p.updatedAt, "date")}</span>
                  <Link href={p.href} className={adminButton("secondary", "sm")}>
                    See all steps
                    <ArrowRight aria-hidden className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <AdminEmpty title="No projects yet" body="Your project appears here as soon as we create it. You then see every step, from the first answers to the handover." />
      )}
    </div>
  );
}
