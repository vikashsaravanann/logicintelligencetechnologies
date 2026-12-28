import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { AdminCard, AdminEmpty, AdminPageHeader, AdminPill, AdminStat, adminButton } from "@/components/portal/ui";
import { SUPPORT_HOURS, SUPPORT_LEVELS } from "@/config/support-levels";
import { getPortalContext } from "@/lib/client-portal/data";
import { listClientTickets } from "@/lib/client-portal/documents";
import { formatIST } from "@/lib/format/datetime";

export const metadata: Metadata = { title: "Support | Logic Intelligence Technologies", description: "Your support tickets and how soon you get an answer.", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const solved = (status: string) => status === "Resolved" || status === "Closed";
const head = "px-5 py-3 font-semibold";
const cell = "px-5 py-4 align-middle";

export default async function ClientSupportPage() {
  const portal = await getPortalContext("/client/support");
  const tickets = await listClientTickets(portal.user);
  const done = tickets.filter((t) => solved(t.status)).length;
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader title="Support" description="Something does not work, or you have a question? Open a ticket and read our answers here." actions={<Link href="/support#open-ticket" className={adminButton("primary")}><Plus className="h-4 w-4" aria-hidden />Open a ticket</Link>} />
      <div className="grid auto-rows-fr grid-cols-2 gap-4 lg:grid-cols-4">
        <AdminStat label="All tickets" value={tickets.length} hint="Since the start" />
        <AdminStat label="Open" value={tickets.length - done} hint="We work on these" />
        <AdminStat label="Solved" value={done} hint="Finished" />
        <AdminStat label="First answer" value="1 day" hint="On working days" />
      </div>
      {tickets.length ? (
        <div role="region" aria-label="Your tickets" className="overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white">
          <table className="stack-table w-full text-left text-sm">
            <thead className="border-b border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] text-xs text-[var(--lit-text-muted,#52677C)]"><tr><th scope="col" className={head}>Ticket</th><th scope="col" className={head}>State</th><th scope="col" className={head}>Opened</th><th scope="col" className={`${head} text-right`}>Answers</th></tr></thead>
            <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
              {tickets.map((t) => (
                <tr key={t.id}>
                  <td data-label="Ticket" className={`${cell} max-w-md [overflow-wrap:anywhere]`}><Link href={`/support/${t.id}`} className="font-semibold text-[var(--lit-navy,#0B2545)] hover:underline">{t.subject}</Link>{t.message ? <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[var(--lit-text-muted,#52677C)]">{t.message}</p> : null}</td>
                  <td data-label="State" className={cell}><AdminPill tone={solved(t.status) ? "green" : t.status === "Open" ? "blue" : "amber"}>{solved(t.status) ? "Solved" : t.status || "Open"}</AdminPill></td>
                  <td data-label="Opened" className={`${cell} text-[var(--lit-text-muted,#52677C)]`}>{t.created_at ? formatIST(t.created_at, "date") : ""}</td>
                  <td className="px-5 py-4 text-right max-md:text-left"><Link href={`/support/${t.id}`} className={adminButton("secondary", "sm")}>Read<ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <AdminEmpty title="No tickets yet" body="When something does not work, open a ticket. You read our answers here and by email." action={<Link href="/support#open-ticket" className={adminButton("primary")}>Open a ticket</Link>} />}
      <AdminCard className="!px-0" title="How soon do you get an answer?">
        <ul className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SUPPORT_LEVELS.map((row) => <li key={row.level} className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] p-4"><p className="text-xs font-semibold text-[#1565C0]">{row.level}</p><p className="mt-1 text-base font-bold text-[var(--lit-navy,#0B2545)]">{row.firstAnswer}</p><p className="mt-1 text-xs leading-relaxed text-[var(--lit-text-muted,#52677C)]">{row.forWhom}</p></li>)}
        </ul>
        <p className="mt-4 text-xs text-[var(--lit-text-muted,#52677C)]">Working hours: {SUPPORT_HOURS}. How long a solution takes depends on the problem.</p>
      </AdminCard>
    </div>
  );
}
