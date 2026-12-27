/** The small marks under our own messages, as in WhatsApp. */
export type TickState = "sent" | "delivered" | "read" | "failed";

export function tickFor(status: string): TickState | null {
  return status === "sent" || status === "delivered" || status === "read" || status === "failed" ? status : null;
}

const LABEL: Record<TickState, string> = { sent: "Sent", delivered: "Delivered", read: "Read", failed: "Not sent" };

export function Ticks({ status }: { status: string }) {
  const state = tickFor(status);
  if (!state) return null;
  if (state === "failed") return <span role="img" aria-label={LABEL.failed} className="font-semibold text-red-300">! Not sent</span>;
  return (
    <span role="img" aria-label={LABEL[state]} title={LABEL[state]} className={`inline-flex ${state === "read" ? "text-sky-300" : "text-white/65"}`}>
      <svg viewBox="0 0 18 11" width="16" height="10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M1 6l3.5 3.5L11.5 1.5" />
        {state === "sent" ? null : <path d="M7.5 8.5l1 1L16.5 1.5" />}
      </svg>
    </span>
  );
}
