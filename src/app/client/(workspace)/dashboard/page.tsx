import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar, FileText, LifeBuoy, MessageSquare } from "lucide-react";
import { AdminCard, AdminEmpty, AdminPageHeader, AdminPill, AdminStat, adminButton, statusTone } from "@/components/portal/ui";
import { getPortalContext } from "@/lib/client-portal/data";
import { listClientDocuments, listClientInvoices, listClientTickets } from "@/lib/client-portal/documents";
import { ensureWelcomeEmail } from "@/lib/email/send-welcome";
import { formatINR, formatIST } from "@/lib/format/datetime";
import { projectPath } from "@/lib/projects/steps";
import { listMyProjects } from "@/lib/projects/view";
import { ProjectLine } from "../../components/ProjectLine";
import { todayButton, todayPill } from "../../projects/logic";

export const metadata: Metadata = { title: "Dashboard | Logic Intelligence Technologies", description: "Your projects, documents, invoices and support in one place.", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const muted = "text-[var(--lit-text-muted,#52677C)]";
const box = "rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white";
const SHORT = [
  { href: "/client/messages", label: "Write to us", text: "A question or a wish", icon: MessageSquare },
  { href: "/client/documents", label: "Documents", text: "Agreements and receipts", icon: FileText },
  { href: "/client/support", label: "Support", text: "Something does not work", icon: LifeBuoy },
];

export default async function ClientDashboardPage({ searchParams }: { searchParams?: Promise<{ ref?: string }> }) {
  const { ref } = (await searchParams) ?? {};
  const portal = await getPortalContext(ref ? `/client/dashboard?ref=${encodeURIComponent(ref)}` : "/client/dashboard");
  const { user } = portal, meta = user.user_metadata ?? {};
  const fullName = (meta.full_name as string | undefined) || (meta.name as string | undefined) || null;
  if (user.email) ensureWelcomeEmail({ userId: user.id, email: user.email, fullName }).catch((error) => console.warn("[client dashboard] the welcome email was not sent:", error));

  const [projects, invoices, tickets, files] = await Promise.all([listMyProjects(), listClientInvoices(user), listClientTickets(user), listClientDocuments(user).then((r) => r.documents)]);
  const open = tickets.filter((t) => t.status === "Open" || t.status === "In Progress").length;
  const unpaid = invoices.filter((i) => i.status !== "Paid" && i.status !== "Cancelled").length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader title={fullName ? `Welcome, ${fullName}` : "Welcome"} description="Your projects, documents, invoices and support in one place." actions={<Link href="/book-consultation" className={adminButton("secondary")}><Calendar className="h-4 w-4" aria-hidden />Book a call</Link>} />

      <div id="milestones" role="region" aria-label="Your projects" className="scroll-mt-6 space-y-5">
        {projects.length ? projects.map((p) => {
          const pill = todayPill(p);
          return (
            <article key={p.id} className={`${box} min-w-0 p-5 sm:p-6`}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-[var(--lit-navy,#0B2545)] [overflow-wrap:anywhere]">{p.title}</h2>
                  <p className={`mt-0.5 text-sm [overflow-wrap:anywhere] ${muted}`}>{[p.business, p.ref].filter(Boolean).join(", ")}</p>
                </div>
                <div className="shrink-0"><AdminPill tone={pill.tone}>{pill.word}</AdminPill></div>
              </div>
              <ProjectLine number={p.today.number} title={p.today.title} finished={p.status === "completed"} />
              <Link href={projectPath(p.ref, p.today.slug)} className={adminButton("primary", "md", "mt-5 min-h-12 w-full !whitespace-normal sm:w-auto sm:px-6")}><span>{todayButton(p)}</span><ArrowRight className="h-4 w-4 shrink-0" aria-hidden /></Link>
            </article>
          );
        }) : <AdminEmpty title="No project yet" body="Your project appears here as soon as it is open. You then go through nine short steps, one after the other." action={<Link href="/book-consultation" className={adminButton("primary")}>Talk to us</Link>} />}
      </div>

      <div className="grid auto-rows-fr grid-cols-2 gap-4 lg:grid-cols-4">
        <AdminStat label="Projects" value={projects.filter((p) => p.status === "active").length} hint="Running now" href="/client/projects" />
        <AdminStat label="Invoices" value={unpaid} hint="To be paid" href="/client/invoices" />
        <AdminStat label="Tickets" value={open} hint="Not solved yet" href="/client/support" />
        <AdminStat label="Documents" value={files.length} hint="To read and save" href="/client/documents" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AdminCard className="!px-0" title="Your last invoices" action={<Link href="/client/invoices" className={adminButton("secondary", "sm")}>See all</Link>}>
          {invoices.length ? (
            <ul className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
              {invoices.slice(0, 4).map((i) => (
                <li key={i.id} className="flex min-h-14 items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0"><p className="text-sm font-semibold text-[var(--lit-navy,#0B2545)] [overflow-wrap:anywhere]">{i.invoice_code || "Invoice"}</p><p className={`text-xs ${muted}`}>{i.due_date ? `Due ${formatIST(i.due_date, "date")}` : formatIST(i.created_at, "date")}</p></div>
                  <div className="flex shrink-0 flex-col items-end gap-1"><span className="text-sm font-semibold tabular-nums text-[var(--lit-navy,#0B2545)]">{formatINR(i.amount)}</span><AdminPill tone={statusTone(i.status)}>{i.status}</AdminPill></div>
                </li>
              ))}
            </ul>
          ) : <p className={`py-6 text-center text-sm ${muted}`}>No invoices yet. You get an invoice and a receipt for every payment.</p>}
        </AdminCard>
        <AdminCard className="!px-0" title="How can we help?">
          <ul className="grid auto-rows-fr gap-3">
            {SHORT.map((s) => <li key={s.href}><Link href={s.href} className="flex h-full min-h-14 items-center gap-3 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-4 py-2.5 transition-colors hover:border-[#1565C0]"><s.icon className="h-5 w-5 shrink-0 text-[#1565C0]" aria-hidden /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{s.label}</span><span className={`block text-xs ${muted}`}>{s.text}</span></span><ArrowRight className={`h-4 w-4 shrink-0 ${muted}`} aria-hidden /></Link></li>)}
          </ul>
        </AdminCard>
      </div>
    </div>
  );
}
