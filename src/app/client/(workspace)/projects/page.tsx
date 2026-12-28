import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { AdminEmpty, AdminPageHeader, AdminPill, adminButton } from "@/components/portal/ui";
import { getPortalContext } from "@/lib/client-portal/data";
import { formatIST } from "@/lib/format/datetime";
import { projectPath } from "@/lib/projects/steps";
import { listMyProjects } from "@/lib/projects/view";
import { todayButton, todayPill } from "../../projects/logic";

export const metadata: Metadata = { title: "Projects | Logic Intelligence Technologies", description: "Your projects and the step each one is on.", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ClientProjectsPage() {
  await getPortalContext("/client/projects");
  const projects = await listMyProjects();
  if (projects.length === 1) redirect(projectPath(projects[0].ref));
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader title="Projects" description="Your projects and the step each one is on." actions={<Link href="/book-consultation" className={adminButton("secondary")}>Book a call</Link>} />
      {projects.length ? (
        <ul className="grid auto-rows-fr grid-cols-1 gap-5 lg:grid-cols-2">
          {projects.map((p) => {
            const pill = todayPill(p);
            return (
              <li key={p.id} className="flex min-w-0 flex-col justify-between gap-5 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 sm:p-6">
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2"><p className="min-w-0 text-xs text-[var(--lit-text-muted,#52677C)] [overflow-wrap:anywhere]">{p.ref}</p><AdminPill tone={pill.tone}>{pill.word}</AdminPill></div>
                  <h2 className="mt-2 text-lg font-bold text-[var(--lit-navy,#0B2545)] [overflow-wrap:anywhere]">{p.title}</h2>
                  <p className="mt-0.5 text-sm text-[var(--lit-text-muted,#52677C)] [overflow-wrap:anywhere]">{p.business}</p>
                </div>
                <div className="border-t border-[var(--lit-border-light,#DFE7EF)] pt-4">
                  <Link href={projectPath(p.ref, p.today.slug)} className={adminButton("primary", "md", "min-h-12 w-full !whitespace-normal")}><span>{todayButton(p)}</span><ArrowRight aria-hidden className="h-4 w-4 shrink-0" /></Link>
                  <p className="mt-3 text-center text-xs text-[var(--lit-text-muted,#52677C)]">Updated {formatIST(p.updatedAt, "date")}</p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <AdminEmpty title="No projects yet" body="Your project appears here as soon as it is open. You then see one step after the other, from your requirements to the handover." action={<Link href="/book-consultation" className={adminButton("primary")}>Talk to us</Link>} />
      )}
    </div>
  );
}
