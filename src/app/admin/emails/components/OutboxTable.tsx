import { AdminEmpty } from "@/app/admin/components/ui";
import { COMPANY } from "@/config/company";
import { formatIST } from "@/lib/format/datetime";
import { CancelScheduledButton } from "./CancelScheduledButton";
import { emailStatus } from "./email-status";
import { InspectEmailButton } from "./InspectEmailButton";
import { StatusBadge } from "./StatusBadge";

const text = (row: Record<string, unknown>, key: string) => (typeof row[key] === "string" && row[key] ? (row[key] as string) : null);

/** Older rows store the full address instead of the short name. */
const mailbox = (sender: string | null) => (sender === "noReply" || sender?.includes(COMPANY.emails.noReply) ? "Automatic mail" : "Business mail");

const muted = "text-xs text-[var(--lit-text-muted,#52677C)]";

export function OutboxTable({ rows, emptyTitle }: { rows: Array<Record<string, unknown>>; emptyTitle: string }) {
  if (!rows.length) return <AdminEmpty title={emptyTitle} />;
  return (
    <div className="overflow-x-auto rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white">
      <table className="stack-table w-full text-left text-sm">
        <thead className="border-b border-[var(--lit-border-light,#DFE7EF)] bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
          <tr>
            {["To", "Subject", "Mailbox", "Time", "Status"].map((head) => <th key={head} scope="col" className="px-4 py-3">{head}</th>)}
            <th scope="col" className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
          {rows.map((row) => {
            const id = String(row.id);
            const status = text(row, "status") ?? "";
            const next = text(row, "next_attempt_at");
            const scheduled = emailStatus(status, next).label === "Scheduled";
            const recipient = text(row, "recipient") ?? "Not recorded";
            const subject = text(row, "subject") ?? "No subject";
            const sentAt = text(row, "sent_at");
            const createdAt = text(row, "created_at");
            return (
              <tr key={id} className="align-middle">
                <td data-label="To" className="max-w-[240px] break-all px-4 py-3 font-semibold text-[var(--lit-navy,#0B2545)]">{recipient}</td>
                <td data-label="Subject" className="max-w-[260px] break-words px-4 py-3 text-[var(--lit-navy,#0B2545)]">{subject}</td>
                <td data-label="Mailbox" className={`px-4 py-3 whitespace-nowrap ${muted}`}>{mailbox(text(row, "sender"))}</td>
                <td data-label="Time" className={`px-4 py-3 whitespace-nowrap ${muted}`}>{scheduled ? `Due ${formatIST(next)}` : formatIST(sentAt ?? createdAt)}</td>
                <td data-label="Status" className="px-4 py-3"><StatusBadge status={status} nextAttemptAt={next} /></td>
                <td className="px-4 py-3 text-right max-md:text-left">
                  <div className="flex flex-wrap justify-end gap-2 max-md:justify-start">
                    {scheduled && text(row, "event_type") === "admin_compose_later" ? <CancelScheduledButton id={id} subject={subject} /> : null}
                    <InspectEmailButton
                      email={{
                        id,
                        recipient,
                        sender: text(row, "sender"),
                        replyTo: text(row, "reply_to"),
                        subject,
                        status,
                        eventType: text(row, "event_type"),
                        html: text(row, "html"),
                        text: text(row, "text"),
                        sentAt,
                        createdAt,
                        providerMessageId: text(row, "provider_message_id"),
                        lastError: text(row, "last_error"),
                        attemptCount: typeof row.attempt_count === "number" ? row.attempt_count : null,
                      }}
                    />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
