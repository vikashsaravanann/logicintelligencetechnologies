"use client";

import { Eye, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { actionButton, adminButton, tabButtonClass } from "@/app/admin/components/ui";
import { formatIST } from "@/lib/format/datetime";
import { EmailFrame } from "./EmailFrame";
import { emailStatus } from "./email-status";

export interface InspectEmailData {
  id: string;
  recipient: string;
  sender?: string | null;
  replyTo?: string | null;
  subject: string;
  status: string;
  eventType?: string | null;
  html?: string | null;
  text?: string | null;
  sentAt?: string | null;
  createdAt?: string | null;
  providerMessageId?: string | null;
  lastError?: string | null;
  attemptCount?: number | null;
}

const TABS = [["email", "Email"], ["text", "Plain text"], ["details", "Details"]] as const;

/** Opens one email from the outbox. Escape closes it; the keyboard stays inside. */
export function InspectEmailButton({ email }: { email: InspectEmailData }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("email");

  const details: [string, string][] = [
    ["To", email.recipient],
    ["Sender", email.sender || "Not recorded"],
    ["Answers go to", email.replyTo || "Not recorded"],
    ["Status", emailStatus(email.status).label],
    ["Kind", email.eventType || "Not recorded"],
    ["Created", formatIST(email.createdAt)],
    ["Sent", email.sentAt ? formatIST(email.sentAt) : "Not sent"],
    ["Tries", String(email.attemptCount ?? 0)],
    ["Mail server number", email.providerMessageId || "None"],
    ["Email number", email.id],
  ];

  return (
    <>
      <button type="button" className={actionButton("neutral")} onClick={() => { setOpen(true); dialog.current?.showModal(); }}>
        <Eye aria-hidden className="h-3 w-3" />
        Open
      </button>
      <dialog ref={dialog} aria-labelledby={titleId} onClose={() => setOpen(false)} className="m-auto w-[min(48rem,calc(100vw-1rem))] max-h-[90vh] rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-0 text-left backdrop:bg-slate-900/60">
        {open ? (
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 id={titleId} className="min-w-0 break-words text-base font-bold normal-case text-[var(--lit-navy,#0B2545)]">{email.subject}</h2>
              <button type="button" aria-label="Close" className={adminButton("secondary", "sm")} onClick={() => dialog.current?.close()}>
                <X aria-hidden className="h-4 w-4" />
              </button>
            </div>
            {email.lastError ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{email.lastError}</p> : null}
            <div className="flex flex-wrap gap-2">
              {TABS.map(([key, label]) => (
                <button key={key} type="button" aria-pressed={tab === key} className={tabButtonClass(tab === key)} onClick={() => setTab(key)}>{label}</button>
              ))}
            </div>
            {tab === "email" ? (
              email.html ? <EmailFrame html={email.html} device="computer" title={email.subject} /> : <p className="text-sm text-[var(--lit-text-muted,#52677C)]">The email itself was not saved.</p>
            ) : tab === "text" ? (
              <pre className="whitespace-pre-wrap break-words rounded-xl bg-[var(--lit-cloud,#F7F9FC)] p-4 text-xs text-[var(--lit-navy,#0B2545)]">{email.text || "No plain text was saved."}</pre>
            ) : (
              <dl className="space-y-2 text-sm">
                {details.map(([label, value]) => (
                  <div key={label} className="flex flex-wrap justify-between gap-x-4">
                    <dt className="text-[var(--lit-text-muted,#52677C)]">{label}</dt>
                    <dd className="min-w-0 break-all font-semibold text-[var(--lit-navy,#0B2545)]">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
