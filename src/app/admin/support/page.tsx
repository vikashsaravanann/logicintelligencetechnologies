import { AdminCard, AdminEmpty, AdminPageHeader, AdminPill, AdminStat, adminButton } from "@/components/portal/ui";
import { completeDeletionRequest, rejectDataRequest, updateProblemReportStatus } from "./data-request-actions";
import { formatIST } from "@/lib/format/datetime";
import { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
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
  const requests = await must((supabaseAdmin as any)
    .from("data_requests")
    .select("id, email, type, status, note, created_at")
    .eq("type", "delete_account")
    .eq("status", "open")
    .order("created_at", { ascending: true }));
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
  const ratingRows = await must(lsi
    .from("logic_message_ratings")
    .select("value, reasons, comment, consent, created_at")
    .gte("created_at", since30)
    .order("created_at", { ascending: false })
    .limit(500));
  const ratings = (ratingRows ?? []) as { value: number; reasons: string[] | null; comment: string | null; consent: boolean; created_at: string }[];
  const reasonCounts = new Map<string, { up: number; down: number }>();
  for (const r of ratings) for (const reason of r.reasons ?? []) {
    const c = reasonCounts.get(reason) ?? { up: 0, down: 0 };
    if (r.value > 0) c.up++;
    else c.down++;
    reasonCounts.set(reason, c);
  }
  const topReasons = [...reasonCounts.entries()].sort((x, y) => y[1].up + y[1].down - (x[1].up + x[1].down)).slice(0, 10);
  // Comments are shown only when the person ticked "allow review".
  const comments = ratings.filter((r) => r.consent && r.comment?.trim()).slice(0, 12);
  const { count: improveOptIns } = await lsi.from("user_settings").select("user_id", { count: "exact", head: true }).eq("prefs->>improveModel", "true");
  const openReports = await must(lsi
    .from("problem_reports")
    .select("id, report_ref, reporter_email, category, summary, details, diagnostics, status, admin_note, created_at")
    .order("created_at", { ascending: false })
    .limit(25));
  const problemReports = (openReports ?? []) as {
    id: string;
    report_ref: string;
    reporter_email: string | null;
    category: string;
    summary: string;
    details: string;
    diagnostics: { appVersion?: string; theme?: string; viewport?: string; platform?: string } | null;
    status: string;
    admin_note: string | null;
    created_at: string;
  }[];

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
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sky-50 px-4 py-3">
          <p className="text-[13px] text-[var(--lit-ink)]">
            <strong>{improveOptIns ?? 0}</strong> {improveOptIns === 1 ? "person has" : "people have"} agreed to share chats for training, plus every rating with the review box ticked.
          </p>
          <Link href="/api/logic/training-export" prefetch={false} className={adminButton("secondary")}>Download training data (.jsonl)</Link>
        </div>
        {topReasons.length ? (
          <div className="mt-4">
            <p className="text-[13px] font-semibold text-[var(--lit-navy,#0B2545)]">Why people rated replies (30 days)</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {topReasons.map(([reason, c]) => (
                <li key={reason} className="rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-white px-3 py-1 text-[12.5px] text-[var(--lit-ink)]">
                  {reason} <span className="text-[var(--lit-text-muted)]">· {c.up ? `👍 ${c.up}` : ""}{c.up && c.down ? " " : ""}{c.down ? `👎 ${c.down}` : ""}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {comments.length ? (
          <div className="mt-4">
            <p className="text-[13px] font-semibold text-[var(--lit-navy,#0B2545)]">Feedback people agreed to share</p>
            <ul className="mt-2 space-y-2">
              {comments.map((c, i) => (
                <li key={i} className="rounded-xl bg-[var(--lit-cloud,#F7F9FC)] px-3 py-2 text-[13px] text-[var(--lit-ink)]">
                  <span className="mr-2">{c.value > 0 ? "👍" : "👎"}</span>
                  {c.comment}
                  <span className="ml-2 text-[11.5px] text-[var(--lit-text-muted)]">{new Date(c.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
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
                    <p className="break-words text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{r.email}</p>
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

      <div id="problem-reports" className="scroll-mt-6">
        <AdminCard title={`Problem reports from Settings (${problemReports.length})`}>
          {problemReports.length === 0 ? (
            <p className="text-sm text-[var(--lit-text-muted,#52677C)]">
              No structured problem reports submitted yet. Reports raised in Settings → Report a Problem appear here with diagnostics.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
              {problemReports.map((pr) => (
                <li key={pr.id} className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#1565C0]">{pr.report_ref}</span>
                      <AdminPill tone={pr.status === "resolved" ? "green" : pr.status === "triaged" ? "blue" : "amber"}>{pr.status}</AdminPill>
                      <span className="rounded-full bg-[var(--lit-cloud,#F1F4F8)] px-2 py-0.5 text-[11px] font-medium">{pr.category}</span>
                    </div>
                    <p className="text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{pr.summary}</p>
                    <p className="text-xs text-[var(--lit-text-muted,#52677C)]">{pr.details}</p>
                    <p className="font-mono text-[11px] text-[var(--lit-text-muted,#52677C)]">
                      {pr.reporter_email ?? "Authenticated user"} · {formatIST(pr.created_at, "date")}
                      {pr.diagnostics?.appVersion ? ` · ${pr.diagnostics.appVersion}` : ""}
                      {pr.diagnostics?.viewport ? ` · ${pr.diagnostics.viewport}` : ""}
                      {pr.diagnostics?.theme ? ` · ${pr.diagnostics.theme}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {pr.status !== "triaged" ? (
                      <form action={updateProblemReportStatus}>
                        <input type="hidden" name="reportId" value={pr.id} />
                        <input type="hidden" name="status" value="triaged" />
                        <button type="submit" className={adminButton("secondary", "sm")}>Mark Triaged</button>
                      </form>
                    ) : null}
                    {pr.status !== "resolved" ? (
                      <form action={updateProblemReportStatus}>
                        <input type="hidden" name="reportId" value={pr.id} />
                        <input type="hidden" name="status" value="resolved" />
                        <input type="hidden" name="adminNote" value="Resolved by Logic Intelligence Technologies engineering team." />
                        <button type="submit" className={adminButton("primary", "sm")}>Resolve</button>
                      </form>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
