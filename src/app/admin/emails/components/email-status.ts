/** The words for the status of an email in the outbox, for every admin page. Pure module. */
export type StatusTone = "green" | "amber" | "red" | "blue" | "neutral";

const STATUS: Record<string, readonly [string, StatusTone]> = {
  sent: ["Sent", "green"],
  delivered: ["Delivered", "green"],
  queued: ["Waiting", "amber"],
  pending: ["Waiting", "amber"],
  processing: ["Sending", "amber"],
  sending: ["Sending", "amber"],
  retrying: ["Trying again", "amber"],
  failed: ["Failed", "red"],
  dead_letter: ["Gave up", "red"],
  bounced: ["Came back", "red"],
  suppressed: ["Blocked", "neutral"],
  cancelled: ["Cancelled", "neutral"],
  skipped: ["Skipped", "neutral"],
  simulated: ["Test only", "blue"],
};

/** An unknown word is shown as it is, never as something else. */
export function emailStatus(status: string | null | undefined, nextAttemptAt?: string | null, now = Date.now()): { label: string; tone: StatusTone } {
  const raw = (status ?? "").trim();
  const key = raw.toLowerCase();
  if (key === "queued" && nextAttemptAt && Date.parse(nextAttemptAt) > now) return { label: "Scheduled", tone: "blue" };
  if (Object.hasOwn(STATUS, key)) return { label: STATUS[key][0], tone: STATUS[key][1] };
  return { label: raw || "No status", tone: "neutral" };
}

/** The choices of the status filter, and the stored words behind each one. */
export const STATUS_FILTERS = [
  { value: "sent", label: "Sent", statuses: ["sent", "delivered"] },
  { value: "waiting", label: "Waiting or scheduled", statuses: ["queued", "pending", "processing", "sending", "retrying"] },
  { value: "failed", label: "Failed", statuses: ["failed", "dead_letter", "bounced"] },
  { value: "test", label: "Test only", statuses: ["simulated"] },
  { value: "stopped", label: "Cancelled or blocked", statuses: ["cancelled", "suppressed", "skipped"] },
] as const;

export interface OutboxQuery {
  q: string;
  status: string;
  page: number;
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export function readOutboxQuery(params: Record<string, string | string[] | undefined>): OutboxQuery {
  const status = first(params.status);
  const page = Number(first(params.page));
  return {
    q: first(params.q).trim().slice(0, 100),
    status: STATUS_FILTERS.some((f) => f.value === status) ? status : "",
    page: Number.isInteger(page) && page > 0 && page < 100_000 ? page : 1,
  };
}

/** The search for Supabase `.or()`. Characters that would change the question are removed. */
export function searchFilter(q: string): string | null {
  const term = q.replace(/["\\%*]/g, "").trim();
  return term ? `recipient.ilike."%${term}%",subject.ilike."%${term}%"` : null;
}

export function outboxHref(query: OutboxQuery): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.page > 1) params.set("page", String(query.page));
  const text = params.toString();
  return text ? `/admin/emails/outbox?${text}` : "/admin/emails/outbox";
}
