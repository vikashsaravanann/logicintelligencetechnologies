"use client";

import { MessageSquare } from "lucide-react";
import InlineTicketForm from "@/app/(marketing)/support/InlineTicketForm";
import { EmptyNote, Section, StatusPill, fmtDate } from "./shared";

type Ticket = {
  id: string; ticket_ref: string | null; subject: string | null; message: string | null; status: string | null;
  priority: string | null; source: string | null; created_at: string; resolved_at: string | null; resolution_notes: string | null;
};


export function SupportTab({ tickets }: { tickets: Ticket[] }) {
  return (
    <div className="space-y-6">
      {/* Same form, fields and checks as the public Support page; tickets are linked to this account. */}
      <InlineTicketForm />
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
