import { AdminCard, AdminEmpty, AdminPageHeader, AdminPill, AdminStat, adminButton } from "@/components/portal/ui";
import { completeDeletionRequest, rejectDataRequest } from "./data-request-actions";
import { formatIST } from "@/lib/format/datetime";
import { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AdminBackLink } from "../components/AdminBackLink";
import { SupportQueueTable, type TicketRow } from "./support-queue-table";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Support tickets | Admin | Logic Intelligence Technologies",
  description: "Enterprise ticket triage, client inquiries, priority escalation, and SLA tracking.",
  robots: {
    index: false,
    follow: false,
  },
};

export const revalidate = 0;

export default async function AdminSupportPage() {
  await requireCapabilityPage("support.read", "/admin/support");

  const { data: rawTickets, error } = await supabaseAdmin
    .from("support_tickets")
    .select("*")
    .order("created_at", { ascending: false });

  const tickets = (rawTickets ?? []) as TicketRow[];

  // Account deletion requests from Settings › Privacy (DPDP Act 2023: complete within 30 days).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: requests } = await (supabaseAdmin as any)
    .from("data_requests")
    .select("id, email, type, status, note, created_at")
    .eq("type", "delete_account")
    .eq("status", "open")
    .order("created_at", { ascending: true });
  const openRequests = (requests ?? []) as { id: string; email: string; note: string | null; created_at: string }[];

  // How Logic Super Intelligence replies are rated (counts only; chat text stays private).
  const since30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const lsi = supabaseAdmin as any;
  const [{ count: up30 }, { count: down30 }, { count: replies30 }, { count: upAll }, { count: downAll }] = await Promise.all([
    lsi.from("logic_messages").select("id", { count: "exact", head: true }).eq("feedback", 1).gte("created_at", since30),
    lsi.from("logic_messages").select("id", { count: "exact", head: true }).eq("feedback", -1).gte("created_at", since30),
    lsi.from("logic_messages").select("id", { count: "exact", head: true }).eq("role", "assistant").gte("created_at", since30),
    lsi.from("logic_messages").select("id", { count: "exact", head: true }).eq("feedback", 1),
    lsi.from("logic_messages").select("id", { count: "exact", head: true }).eq("feedback", -1),
  ]);
  const rated30 = (up30 ?? 0) + (down30 ?? 0);
  const satisfaction = rated30 ? Math.round(((up30 ?? 0) / rated30) * 100) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Command Center" />}
        title="Support tickets"
        description="Client issues and requests. Open a ticket to reply, change its priority or close it."
        actions={
          <Link href="/support" target="_blank" className={adminButton("secondary")}>
            Public support page
          </Link>
        }
      />

      <AdminCard title="Logic Super Intelligence reply ratings">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          <AdminStat label="Good replies 👍 (30 days)" value={up30 ?? 0} />
          <AdminStat label="Bad replies 👎 (30 days)" value={down30 ?? 0} tone={(down30 ?? 0) > (up30 ?? 0) ? "warn" : "default"} />
          <AdminStat label="Rated good" value={satisfaction === null ? "—" : `${satisfaction}%`} hint={rated30 ? `${rated30} rated replies` : "No ratings yet"} />
          <AdminStat label="Replies sent (30 days)" value={replies30 ?? 0} />
          <AdminStat label="All-time 👍 / 👎" value={`${upAll ?? 0} / ${downAll ?? 0}`} />
        </div>
        <p className="mt-3 text-[12.5px] text-[var(--lit-text-muted)]">Per-client counts are on each client's page. Only counts are shown; the chats themselves stay private.</p>
      </AdminCard>

      {openRequests.length ? (
        <AdminCard title={`Account deletion requests (${openRequests.length})`}>
          <ul className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
            {openRequests.map((r) => {
              const dueBy = new Date(new Date(r.created_at).getTime() + 30 * 86_400_000);
              const overdue = dueBy.getTime() < Date.now();
              return (
                <li key={r.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{r.email}</p>
                    <p className="text-xs text-[var(--lit-text-muted,#52677C)]">
                      Requested {formatIST(r.created_at, "date")} · complete by {formatIST(dueBy.toISOString(), "date")}
                      {r.note ? ` · "${r.note}"` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <AdminPill tone={overdue ? "red" : "amber"}>{overdue ? "Overdue" : "Open"}</AdminPill>
                    <form action={completeDeletionRequest}>
                      <input type="hidden" name="requestId" value={r.id} />
                      <button type="submit" className={adminButton("danger", "sm")}>Delete account</button>
                    </form>
                    <form action={rejectDataRequest}>
                      <input type="hidden" name="requestId" value={r.id} />
                      <button type="submit" className={adminButton("secondary", "sm")}>Reject</button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        </AdminCard>
      ) : null}

      {error ? (
        <AdminEmpty title="Tickets could not be loaded" body="The database did not respond. Refresh the page; if it keeps failing, check System Status." />
      ) : (
        <SupportQueueTable tickets={tickets} />
      )}
    </div>
  );
}
