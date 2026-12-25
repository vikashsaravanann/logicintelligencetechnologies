/**
 * Whether something that was sent still waits for our answer. The same rule decides on the server (may it be sent again?)
 * and on the page (is the form shown?).
 */
export type SentState = "waiting" | "accepted" | "answered";

/** An enquiry or a job application. An answer from the admin area opens the form again; an accepted applicant does not apply twice. */
export function leadState(row: { last_replied_at: string | null; pipeline_stage: string | null } | null): SentState {
  if (!row) return "answered"; // Deleted in the admin area.
  if (row.pipeline_stage === "accepted") return "accepted";
  return row.last_replied_at ? "answered" : "waiting";
}

/** A support ticket waits until somebody has answered it. A reply sets it to "Waiting on Client". */
export const isUnansweredTicket = (status: string | null): boolean => ["open", "new", "in progress"].includes((status ?? "open").toLowerCase().replace(/_/g, " "));

export const ticketState = (row: { status: string | null } | null): SentState => (row && isUnansweredTicket(row.status) ? "waiting" : "answered");

/** A beta request waits while it is only requested; an invitation or an end of the request is our answer. */
export const betaState = (row: { status: string } | null): SentState => (row?.status === "requested" ? "waiting" : "answered");

/** A paid consultation. The next one can be booked when this one is over, completed or cancelled. */
export function bookingState(row: { status: string; slot_time: string } | null, now: number): SentState {
  if (!row || !["Pending", "Scheduled", "Rescheduled"].includes(row.status)) return "answered";
  return Date.parse(row.slot_time) > now ? "waiting" : "answered";
}
