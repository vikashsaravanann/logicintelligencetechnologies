import type { Metadata } from "next";
import Link from "next/link";
import { FileDown } from "lucide-react";
import { AdminCard, AdminEmpty, AdminPageHeader, AdminPill, AdminStat, adminButton } from "@/components/portal/ui";
import { COMPANY } from "@/config/company";
import { GST_REGISTERED, GSTIN } from "@/config/tax";
import { getPortalContext } from "@/lib/client-portal/data";
import { listClientInvoices } from "@/lib/client-portal/documents";
import { formatINR, formatIST } from "@/lib/format/datetime";

export const metadata: Metadata = { title: "Invoices | Logic Intelligence Technologies", description: "Your invoices, what is paid and what is still open.", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const muted = "text-[var(--lit-text-muted,#52677C)]";
const head = "px-5 py-3 font-semibold";
const cell = "px-5 py-4 align-middle";
/** Counted in paise, so that no rupee gets lost. */
const sum = (rows: ReadonlyArray<Record<string, unknown>>) => rows.reduce((all, i) => all + Math.round((Number(i.amount) || 0) * 100), 0) / 100;

export default async function ClientInvoicesPage() {
  const portal = await getPortalContext("/client/invoices");
  const invoices = await listClientInvoices(portal.user);
  const paid = invoices.filter((i) => i.status === "Paid"), open = invoices.filter((i) => i.status !== "Paid" && i.status !== "Cancelled");
  const facts: Array<[string, string, string]> = [
    ["Who sends the invoice", COMPANY.nameOnOneLine, `${COMPANY.address}. MSME ${COMPANY.registration.msmeUdyamNumber}. ${GST_REGISTERED ? `GSTIN ${GSTIN}.` : "No GST is charged."}`],
    ["How you pay", "Online", "UPI, card, net banking or wallet. The receipt comes by email."],
    ["A question about an invoice", COMPANY.email, "We answer within one working day."],
  ];
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader title="Invoices" description="Your invoices, what is paid and what is still open." actions={<Link href="/client/messages" className={adminButton("secondary")}>Ask a question</Link>} />
      <div className="grid auto-rows-fr grid-cols-1 gap-4 min-[420px]:grid-cols-3">
        <AdminStat label="All together" value={formatINR(sum([...paid, ...open]))} hint={`${paid.length + open.length} ${paid.length + open.length === 1 ? "invoice" : "invoices"}`} />
        <AdminStat label="Paid" value={formatINR(sum(paid))} hint="Thank you" />
        <AdminStat label="Open" value={formatINR(sum(open))} hint={open.length ? "Still to pay" : "Nothing to pay"} />
      </div>
      {invoices.length ? (
        <div role="region" aria-label="Your invoices" className="overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white">
          <table className="stack-table w-full text-left text-sm">
            <thead className={`border-b border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] text-xs ${muted}`}><tr><th scope="col" className={head}>Invoice</th><th scope="col" className={head}>For</th><th scope="col" className={head}>Amount</th><th scope="col" className={head}>Due</th><th scope="col" className={head}>State</th><th scope="col" className={`${head} text-right`}>Document</th></tr></thead>
            <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
              {invoices.map((i) => (
                <tr key={i.id}>
                  <td data-label="Invoice" className={`${cell} font-semibold text-[var(--lit-navy,#0B2545)] [overflow-wrap:anywhere]`}>{i.invoice_code || "Invoice"}</td>
                  <td data-label="For" className={`${cell} [overflow-wrap:anywhere]`}>{i.description || "Your project"}</td>
                  <td data-label="Amount" className={`${cell} whitespace-nowrap font-semibold tabular-nums text-[var(--lit-navy,#0B2545)]`}>{formatINR(i.amount)}</td>
                  <td data-label="Due" className={`${cell} whitespace-nowrap ${muted}`}>{i.due_date ? formatIST(i.due_date, "date") : "Not set"}</td>
                  <td data-label="State" className={cell}><AdminPill tone={i.status === "Paid" ? "green" : i.status === "Cancelled" ? "neutral" : "amber"}>{i.status === "Paid" || i.status === "Cancelled" ? i.status : "Open"}</AdminPill></td>
                  <td className="px-5 py-4 text-right max-md:text-left"><a href={`/api/documents/invoice/${i.id}/pdf`} target="_blank" rel="noopener noreferrer" className={adminButton("secondary", "sm")}><FileDown className="h-3.5 w-3.5" aria-hidden />PDF</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <AdminEmpty title="No invoices yet" body="You get an invoice and a receipt for every payment. They appear here and come by email." action={<Link href="/client/projects" className={adminButton("primary")}>My projects</Link>} />}
      {open.length ? <p className={`text-sm ${muted}`}>You pay on the page of your <Link href="/client/projects" className="font-semibold text-[#1565C0] underline underline-offset-4">project</Link>. You do not find the payment there? <Link href="/client/messages" className="font-semibold text-[#1565C0] underline underline-offset-4">Write to us</Link>.</p> : null}
      <AdminCard className="!px-0" title="Good to know">
        <dl className="grid auto-rows-fr gap-4 md:grid-cols-3">{facts.map(([k, v, more]) => <div key={k} className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] p-4"><dt className={`text-xs ${muted}`}>{k}</dt><dd className="mt-1 text-sm font-semibold text-[var(--lit-navy,#0B2545)] [overflow-wrap:anywhere]">{v}</dd><dd className={`mt-1 text-xs leading-relaxed ${muted}`}>{more}</dd></div>)}</dl>
      </AdminCard>
    </div>
  );
}
