"use client";

import { useState } from "react";
import { Loader2, LifeBuoy, MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";
import { createSupportTicket } from "../actions/portal";
import { EmptyNote, Section, StatusPill, fmtDate, primaryBtn } from "./shared";

type Ticket = {
  id: string; ticket_ref: string | null; subject: string | null; message: string | null; status: string | null;
  priority: string | null; source: string | null; created_at: string; resolved_at: string | null; resolution_notes: string | null;
};

const input =
  "w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-4 py-3 text-sm text-[var(--lit-ink,#121826)] outline-none transition focus:border-[var(--lit-teal,#1FA9A2)] focus:bg-white";

export function SupportTab({ tickets }: { tickets: Ticket[] }) {
  const [busy, setBusy] = useState(false);

  const submit = async (formData: FormData) => {
    setBusy(true);
    const result = await createSupportTicket(formData);
    setBusy(false);
    if (result.success) {
      toast.success("Ticket raised. Our team will reply by email.");
      (document.getElementById("ticket-form") as HTMLFormElement | null)?.reset();
    } else {
      toast.error(result.error || "Could not raise the ticket. Please try again.");
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      <Section title="Raise a support ticket" icon={LifeBuoy}>
        <form id="ticket-form" action={submit} className="space-y-4">
          <div>
            <label htmlFor="t-subject" className="mb-1.5 block text-xs font-semibold text-[var(--lit-navy,#0B2545)]">Subject</label>
            <input id="t-subject" name="subject" required maxLength={200} className={input} placeholder="e.g. Contact form emails are not arriving" />
          </div>
          <div>
            <label htmlFor="t-message" className="mb-1.5 block text-xs font-semibold text-[var(--lit-navy,#0B2545)]">What do you need help with?</label>
            <textarea id="t-message" name="message" required rows={5} maxLength={10000} className={`${input} resize-none`} placeholder="Describe the issue, the page or feature, and what you expected." />
          </div>
          <div className="flex justify-center">
            <button type="submit" disabled={busy} className={`${primaryBtn} w-full sm:w-auto sm:min-w-[220px]`}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
              {busy ? "Sending…" : "Submit ticket"}
            </button>
          </div>
        </form>
      </Section>

      <Section title="Your tickets" icon={MessageSquare} count={tickets.length}>
        {tickets.length === 0 ? (
          <EmptyNote>Tickets you raise here or on the website support page appear here with their status.</EmptyNote>
        ) : (
          <ul className="max-h-[560px] space-y-2.5 overflow-y-auto pr-1">
            {tickets.map((t) => (
              <li key={t.id} className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 break-words text-sm font-bold text-[var(--lit-navy,#0B2545)]">{t.subject || "Support request"}</p>
                  <StatusPill status={t.status} />
                </div>
                {t.message ? <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--lit-text-muted,#52677C)]">{t.message.replace(/^From: .*\n\n/, "")}</p> : null}
                {t.resolution_notes ? (
                  <p className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{t.resolution_notes}</p>
                ) : null}
                <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
                  {t.ticket_ref ? `${t.ticket_ref} · ` : ""}{fmtDate(t.created_at)}{t.source === "web-form" ? " · Website" : t.source === "profile" ? " · Profile" : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
