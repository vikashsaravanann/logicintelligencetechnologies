"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AdminPill, adminButton, statusTone } from "@/components/portal/ui";
import { CHANGE_REQUEST_ANSWERS, type ChangeRequestAnswer } from "@/lib/client-portal/change-request-answers";
import type { ClientChangeRequest } from "@/lib/client-portal/v4-actions";
import { formatINR, formatIST } from "@/lib/format/datetime";
import { errorText } from "@/lib/ui/error-text";
import { answerChangeRequest } from "../change-request-actions";

const FIELD = "mt-1 w-full min-w-0 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white px-3 py-2 text-sm text-[var(--lit-ink,#121826)]";
const LABEL = "block min-w-0 text-xs font-semibold text-[var(--lit-navy,#0B2545)]";
const label = (status: ClientChangeRequest["status"]) => (status in CHANGE_REQUEST_ANSWERS ? CHANGE_REQUEST_ANSWERS[status as ChangeRequestAnswer] : "New");
const amount = (value: FormDataEntryValue | null) => (String(value ?? "").trim() === "" ? null : Number(value));

function AnswerForm({ request }: { request: ClientChangeRequest }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    start(async () => {
      try {
        const result = await answerChangeRequest({
          id: request.id,
          status: data.get("status") as ChangeRequestAnswer,
          cost: amount(data.get("cost")),
          days: amount(data.get("days")),
          note: String(data.get("note") ?? ""),
        });
        if (!result.ok) return void toast.error(result.error);
        if (result.emailed) toast.success("Saved. The client has been told by email and in the portal.");
        else toast.warning("Saved and shown in the client's portal, but the email could not be sent.");
        router.refresh();
      } catch (error) {
        toast.error(errorText(error, "The answer could not be saved. Please try again."));
      }
    });
  };
  return (
    <form onSubmit={submit} className="mt-4 grid gap-3 border-t border-[var(--lit-border-light,#DFE7EF)] pt-4 sm:grid-cols-3">
      <label className={LABEL}>
        Answer
        <select name="status" defaultValue={request.status in CHANGE_REQUEST_ANSWERS ? request.status : "in_review"} className={FIELD}>
          {Object.entries(CHANGE_REQUEST_ANSWERS).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select>
      </label>
      <label className={LABEL}>
        Price in ₹ (optional)
        <input name="cost" type="number" min={0} step="0.01" inputMode="decimal" defaultValue={request.estimatedCostInr ?? ""} className={FIELD} />
      </label>
      <label className={LABEL}>
        Working days (optional)
        <input name="days" type="number" min={0} step={1} inputMode="numeric" defaultValue={request.estimatedTimelineDays ?? ""} className={FIELD} />
      </label>
      <label className={`${LABEL} sm:col-span-3`}>
        Note to the client (optional)
        <textarea name="note" rows={3} maxLength={2000} defaultValue={request.impactSummary ?? ""} className={FIELD} />
      </label>
      <button type="submit" disabled={pending} className={adminButton("primary", "md", "sm:col-span-3 sm:justify-self-start")}>
        {pending ? "Saving…" : "Save and tell the client"}
      </button>
    </form>
  );
}

/** Change requests of the clients. Only the Super Admin sees prices and can answer. */
export function ChangeRequestsPanel({ requests, canAnswer }: { requests: ClientChangeRequest[]; canAnswer: boolean }) {
  if (!requests.length) return null;
  const open = requests.filter((request) => ["submitted", "in_review", "quoted"].includes(request.status)).length;
  return (
    <section className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 shadow-2xs sm:p-6">
      <h2 className="text-base font-bold text-[var(--lit-navy,#0B2545)]">Change requests</h2>
      <p className="mt-1 text-xs text-[var(--lit-text-muted,#52677C)]">
        {open ? `${open} waiting for an answer or a decision.` : "All change requests are answered."}
      </p>
      <ul className="mt-4 space-y-3">
        {requests.map((request) => (
          <li key={request.id} className="min-w-0 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[var(--lit-navy,#0B2545)]">{request.rfcRef}</span>
              <AdminPill tone={statusTone(request.status)}>{label(request.status)}</AdminPill>
              <span className="text-xs text-[var(--lit-text-muted,#52677C)]">{formatIST(request.createdAt, "datetime")}</span>
            </div>
            <h3 className="mt-2 break-words text-sm font-bold text-[var(--lit-navy,#0B2545)]">{request.title}</h3>
            <p className="mt-1 break-all text-xs text-[var(--lit-text-muted,#52677C)]">
              {request.clientEmail}
              {request.engagementRef !== "GENERAL" ? ` · Project ${request.engagementRef}` : " · No project named"}
            </p>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--lit-ink,#121826)]">{request.description}</p>
            {request.justification ? <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[var(--lit-text-muted,#52677C)]">Reason: {request.justification}</p> : null}
            {canAnswer && (request.estimatedCostInr != null || request.estimatedTimelineDays != null) ? (
              <p className="mt-2 text-sm font-semibold text-[var(--lit-navy,#0B2545)]">
                {[request.estimatedCostInr != null ? formatINR(request.estimatedCostInr) : "", request.estimatedTimelineDays != null ? `${request.estimatedTimelineDays} working days` : ""].filter(Boolean).join(" · ")}
              </p>
            ) : null}
            {canAnswer ? <AnswerForm key={`${request.status}-${request.reviewedAt}`} request={request} /> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
