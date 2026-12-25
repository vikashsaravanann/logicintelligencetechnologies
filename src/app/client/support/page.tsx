import { adminButton } from "@/components/portal/ui";
import { Metadata } from "next";
import Link from "next/link";
import BackButton from "@/components/navigation/back-button";
import {
  Plus,
  ArrowRight,
  Headphones,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldCheck,
  Calendar,
  FolderOpen,
  MessageSquare,
} from "lucide-react";
import { listClientTickets } from "@/lib/client-portal/documents";
import { getPortalContext } from "@/lib/client-portal/data";
import { SUPPORT_HOURS, SUPPORT_LEVELS } from "@/config/support-levels";
import { formatIST } from "@/lib/format/datetime";

export const metadata: Metadata = {
  title: "Support Desk | Client Portal | Logic Intelligence Technologies",
  description: "Your support tickets and how soon you get an answer.",
};

export const revalidate = 0;

export default async function ClientSupportPage() {
  const portal = await getPortalContext("/client/support");
  const tickets = await listClientTickets(portal.user);

  const totalTickets = tickets?.length || 0;
  const openTickets = tickets?.filter((t) => t.status === "Open" || t.status === "In Progress") || [];
  const resolvedTickets = tickets?.filter((t) => t.status === "Resolved" || t.status === "Closed") || [];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Navigation Breadcrumb */}
      <div>
        <BackButton fallbackHref="/client/dashboard" label="Back to Dashboard" inline />
      </div>

      {/* Header & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[var(--lit-border-light,#DFE7EF)]">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-50 text-[var(--lit-teal,#1FA9A2)] border border-teal-200 font-mono">
              Support
            </span>
            <span className="text-xs text-[var(--lit-text-muted,#52677C)]">
              {portal.user.email}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--lit-navy,#0B2545)] font-poppins tracking-tight">
            Support tickets
          </h1>
          <p className="text-xs sm:text-sm text-[var(--lit-text-muted,#52677C)] mt-1">
            Report a problem or ask for a change, and follow our answers here.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/support#open-ticket"
            className={adminButton("primary", "md")}
          >
            <Plus className="w-4 h-4 text-cyan-300" />
            <span>Open New Ticket</span>
          </Link>
        </div>
      </div>

      {/* KPI Highlights Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Total Tickets */}
        <div className="p-4 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-2xs">
          <div className="flex items-center justify-between text-xs text-[var(--lit-text-muted,#52677C)] font-mono mb-1">
            <span>Total Requests</span>
            <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="text-2xl font-bold text-[var(--lit-navy,#0B2545)] font-poppins">
            {totalTickets}
          </div>
          <p className="text-[10px] text-[var(--lit-text-muted,#52677C)] mt-0.5">
            All tickets so far
          </p>
        </div>

        {/* In-Flight Tickets */}
        <div className="p-4 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-2xs">
          <div className="flex items-center justify-between text-xs text-[var(--lit-text-muted,#52677C)] font-mono mb-1">
            <span>Active / In-Flight</span>
            <Clock className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-700 font-poppins">
            {openTickets.length}
          </div>
          <p className="text-[10px] text-amber-600 mt-0.5 font-medium">
            We are working on these
          </p>
        </div>

        {/* Resolved Tickets */}
        <div className="p-4 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-2xs">
          <div className="flex items-center justify-between text-xs text-[var(--lit-text-muted,#52677C)] font-mono mb-1">
            <span>Resolved</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-700 font-poppins">
            {resolvedTickets.length}
          </div>
          <p className="text-[10px] text-emerald-600 mt-0.5 font-medium">
            Completed &amp; verified
          </p>
        </div>

        {/* Usual first answer */}
        <div className="p-4 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-2xs">
          <div className="flex items-center justify-between text-xs text-[var(--lit-text-muted,#52677C)] font-mono mb-1">
            <span>First answer</span>
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-[var(--lit-navy,#0B2545)] font-mono mt-0.5">
            1 business day
          </div>
          <p className="text-[10px] text-[var(--lit-text-muted,#52677C)] mt-0.5">
            {SUPPORT_HOURS}
          </p>
        </div>
      </div>

      {/* Tickets List Card */}
      <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--lit-border-light,#DFE7EF)] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[var(--lit-navy,#0B2545)] font-poppins">
              Your tickets
            </h2>
            <p className="text-xs text-[var(--lit-text-muted,#52677C)] mt-0.5">
              Your support tickets, newest first.
            </p>
          </div>
          <span className="text-xs text-[var(--lit-text-muted,#52677C)] font-mono">
            {totalTickets} {totalTickets === 1 ? "ticket" : "tickets"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="stack-table w-full text-left text-sm">
            <thead className="border-b border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] text-[11px] font-mono uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
              <tr>
                <th className="py-3.5 px-6">Subject</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6">Opened</th>
                <th className="py-3.5 px-6 text-right">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
              {tickets && tickets.length > 0 ? (
                tickets.map((t) => {
                  const isOpen = t.status === "Open";
                  const isInProgress = t.status === "In Progress";
                  const isResolved = t.status === "Resolved" || t.status === "Closed";

                  const statusClass = isOpen
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : isInProgress
                      ? "bg-teal-50 text-[var(--lit-teal,#1FA9A2)] border-teal-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200";

                  return (
                    <tr key={t.id} className="hover:bg-[var(--lit-cloud,#F7F9FC)]/60 transition-colors">
                      <td data-label="Subject" className="py-4 px-6 max-w-md">
                        <Link
                          href={`/support/${t.id}`}
                          className="font-bold text-[var(--lit-navy,#0B2545)] hover:underline block break-words"
                        >
                          {t.subject}
                        </Link>
                        {t.message && (
                          <p className="text-xs text-[var(--lit-text-muted,#52677C)] break-words mt-0.5">
                            {t.message}
                          </p>
                        )}
                      </td>
                      <td data-label="Status" className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono border ${statusClass}`}
                        >
                          {isResolved ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          <span>{t.status || "Open"}</span>
                        </span>
                      </td>
                      <td data-label="Opened" className="py-4 px-6 text-xs text-[var(--lit-text-muted,#52677C)] font-mono">
                        {t.created_at ? formatIST(t.created_at, "datetime") : "—"}
                      </td>
                      <td className="py-4 px-6 text-right max-md:text-left">
                        <Link
                          href={`/support/${t.id}`}
                          className={adminButton("secondary", "sm")}
                        >
                          <span>Discussion</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={4} className="py-14 px-6 text-center">
                    <div className="max-w-sm mx-auto space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-teal-50 text-[var(--lit-teal,#1FA9A2)] border border-teal-200 flex items-center justify-center mx-auto">
                        <FolderOpen className="w-6 h-6" />
                      </div>
                      <h3 className="text-sm font-bold text-[var(--lit-navy,#0B2545)] font-poppins">
                        No Active Support Tickets
                      </h3>
                      <p className="text-xs text-[var(--lit-text-muted,#52677C)]">
                        You have not opened a ticket. Write to us when something does not work or when you need a change.
                      </p>
                      <div className="pt-2">
                        <Link
                          href="/support#open-ticket"
                          className={adminButton("primary", "md")}
                        >
                          <Plus className="w-3.5 h-3.5 text-cyan-300" />
                          <span>Submit Ticket</span>
                        </Link>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* The same answer times as on the public support page */}
      <div className="space-y-4 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-6 shadow-2xs sm:p-7">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--lit-navy,#0B2545)]">
            <Headphones className="h-4 w-4 text-teal-600" aria-hidden />
            How soon you get the first answer
          </h3>
          <p className="mt-1 text-xs text-[var(--lit-text-muted,#52677C)]">Working hours: {SUPPORT_HOURS}. How long a solution takes depends on the problem.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SUPPORT_LEVELS.map((row) => (
            <div key={row.level} className="space-y-1.5 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] p-4">
              <span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold ${row.badge}`}>{row.level}</span>
              <p className="text-sm font-bold text-[var(--lit-navy,#0B2545)]">{row.firstAnswer}</p>
              <p className="text-xs leading-relaxed text-[var(--lit-text-muted,#52677C)]">{row.forWhom}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
