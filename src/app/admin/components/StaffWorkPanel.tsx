"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AdminPill, adminButton, statusTone } from "@/components/portal/ui";
import { formatIST } from "@/lib/format/datetime";
import type { StaffWorkItem } from "@/lib/staff/work";
import { STAFF_WORK, workStatus, type StaffWorkDecision, type StaffWorkKind } from "@/lib/staff/work-status";
import { errorText } from "@/lib/ui/error-text";
import { decideStaffWork } from "./staff-work-actions";

function Decision({ kind, item }: { kind: StaffWorkKind; item: StaffWorkItem }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const decide = (decision: StaffWorkDecision) =>
    start(async () => {
      try {
        const result = await decideStaffWork({ kind, id: item.id, decision, note });
        if (!result.ok) return void toast.error(result.error);
        toast.success(`Saved. ${item.staffName} has been told.`);
        router.refresh();
      } catch (error) {
        toast.error(errorText(error, "The answer could not be saved. Please try again."));
      }
    });
  return (
    <div className="mt-4 space-y-3 border-t border-[var(--lit-border-light,#DFE7EF)] pt-4">
      <label className="block text-xs font-semibold text-[var(--lit-navy,#0B2545)]">
        Note to {item.staffName} (needed when you ask for changes)
        <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} maxLength={2000} className="mt-1 w-full min-w-0 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white px-3 py-2 text-sm text-[var(--lit-ink,#121826)]" />
      </label>
      <div className="flex flex-wrap gap-2">
        <Link href={kind === "draft" ? "/admin/quotations/new" : "/admin/invoices/new"} className={adminButton("primary", "sm")}>{kind === "draft" ? "Create the quotation" : "Create the invoice"}</Link>
        <button type="button" disabled={pending} onClick={() => decide("done")} className={adminButton("secondary", "sm")}>{kind === "draft" ? "Mark as quoted" : "Mark as invoiced"}</button>
        <button type="button" disabled={pending} onClick={() => decide("changes_requested")} className={adminButton("secondary", "sm")}>Ask for changes</button>
        <button type="button" disabled={pending} onClick={() => decide("rejected")} className={adminButton("secondary", "sm")}>Decline</button>
      </div>
    </div>
  );
}

/** Technical drafts or invoice preparations that staff sent to the founder. Hidden while there are none. */
export function StaffWorkPanel({ kind, items }: { kind: StaffWorkKind; items: StaffWorkItem[] }) {
  if (!items.length) return null;
  const work = STAFF_WORK[kind];
  const waiting = items.filter((item) => item.status === work.waiting).length;
  return (
    <section className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 shadow-2xs sm:p-6">
      <h2 className="text-base font-bold text-[var(--lit-navy,#0B2545)]">{kind === "draft" ? "Technical drafts from staff" : "Invoice preparations from staff"}</h2>
      <p className="mt-1 text-xs text-[var(--lit-text-muted,#52677C)]">{waiting ? `${waiting} waiting for your answer.` : "Everything is answered."}</p>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={item.id} className="min-w-0 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="break-all text-xs font-bold text-[var(--lit-navy,#0B2545)]">{item.number}</span>
              <AdminPill tone={statusTone(item.status)}>{workStatus(item.status)}</AdminPill>
              <span className="text-xs text-[var(--lit-text-muted,#52677C)]">{formatIST(item.createdAt, "datetime")}</span>
            </div>
            <p className="mt-2 break-words text-xs text-[var(--lit-text-muted,#52677C)]">{[item.staffName, item.project].filter(Boolean).join(" · ")}</p>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--lit-ink,#121826)]">{item.text}</p>
            {item.details.map((detail) => <p key={detail} className="mt-1 whitespace-pre-wrap break-words text-sm text-[var(--lit-text-muted,#52677C)]">{detail}</p>)}
            {item.note ? <p className="mt-2 break-words text-sm font-semibold text-[var(--lit-navy,#0B2545)]">Your note: {item.note}</p> : null}
            {item.status === work.waiting ? <Decision kind={kind} item={item} /> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
