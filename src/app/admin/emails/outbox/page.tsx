import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminPageHeader, adminButton } from "@/app/admin/components/ui";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AdminBackLink } from "../../components/AdminBackLink";
import { EmailNavTabs } from "../components/EmailNavTabs";
import { outboxHref, readOutboxQuery, searchFilter, STATUS_FILTERS } from "../components/email-status";
import { OutboxTable } from "../components/OutboxTable";

export const metadata: Metadata = {
  title: "Outbox | Emails | Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const field = "h-10 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white px-3 text-sm text-[var(--lit-navy,#0B2545)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565C0]/40";

export default async function OutboxPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireCapabilityPage("emails.read", "/admin/emails/outbox");
  const query = readOutboxQuery(await searchParams);
  const from = (query.page - 1) * PAGE_SIZE;

  let request = supabaseAdmin.from("email_outbox").select("*", { count: "exact" }).order("created_at", { ascending: false }).range(from, from + PAGE_SIZE - 1);
  const filter = STATUS_FILTERS.find((f) => f.value === query.status);
  if (filter) request = request.in("status", [...filter.statuses]);
  const search = searchFilter(query.q);
  if (search) request = request.or(search);

  const { data, count, error } = await request;
  // A page number behind the last page starts again at the first one.
  if (error?.code === "PGRST103") redirect(outboxHref({ ...query, page: 1 }));
  if (error) console.error("[outbox]", error.message);

  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/emails" label="Emails" />}
        title="Outbox"
        description="Every email the website sent, or is going to send. Times are India time."
      />
      <EmailNavTabs />

      <form action="/admin/emails/outbox" role="search" className="flex flex-wrap items-center gap-2">
        <input type="search" name="q" defaultValue={query.q} key={`q-${query.q}`} maxLength={100} placeholder="Address or subject" aria-label="Search address or subject" className={`${field} min-w-0 flex-1 sm:max-w-xs`} />
        <select name="status" defaultValue={query.status} key={`s-${query.status}`} aria-label="Status" className={field}>
          <option value="">All statuses</option>
          {STATUS_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
        </select>
        <button type="submit" className={adminButton("primary")}>Search</button>
        {query.q || query.status ? <Link href="/admin/emails/outbox" className={adminButton("secondary")}>Clear</Link> : null}
        <p className="w-full text-sm text-[var(--lit-text-muted,#52677C)] sm:ml-auto sm:w-auto">{error ? "" : `${total} ${total === 1 ? "email" : "emails"}`}</p>
      </form>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">The Outbox could not be read. Reload the page to try again.</p>
      ) : (
        <OutboxTable rows={data ?? []} emptyTitle={query.q || query.status ? "No email matches this search" : "No emails yet"} />
      )}

      {pages > 1 ? (
        <nav aria-label="Pages" className="flex items-center justify-center gap-3">
          {query.page > 1 ? <Link href={outboxHref({ ...query, page: query.page - 1 })} className={adminButton("secondary", "sm", "w-24")}>Newer</Link> : <span className="w-24" />}
          <span className="text-sm text-[var(--lit-text-muted,#52677C)]">Page {query.page} of {pages}</span>
          {query.page < pages ? <Link href={outboxHref({ ...query, page: query.page + 1 })} className={adminButton("secondary", "sm", "w-24")}>Older</Link> : <span className="w-24" />}
        </nav>
      ) : null}
    </div>
  );
}
