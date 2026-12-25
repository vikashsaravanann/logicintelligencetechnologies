import { formatINR } from "@/lib/format/datetime";
import type { ClientChangeRequest } from "./v4-actions";

export type ChangeRequestStatus = ClientChangeRequest["status"];

/** What the founder can answer, in the order of the work. */
export const CHANGE_REQUEST_ANSWERS = {
  in_review: "Under review",
  quoted: "Price and time sent",
  client_approved: "Approved and scheduled",
  implemented: "Completed",
  rejected: "Declined",
} as const satisfies Partial<Record<ChangeRequestStatus, string>>;

export type ChangeRequestAnswer = keyof typeof CHANGE_REQUEST_ANSWERS;

const SENTENCE: Record<ChangeRequestAnswer, string> = {
  in_review: "We are reviewing your request.",
  quoted: "Please review the price and the time below. Reply in Messages to approve it or to ask a question.",
  client_approved: "Your request is approved and scheduled.",
  implemented: "Your request is completed.",
  rejected: "We cannot take up this request.",
};

/** The text the client reads in the portal and in the email. */
export function changeRequestAnswerText(input: { title: string; status: ChangeRequestAnswer; cost: number | null; days: number | null; note: string }): string {
  return [
    `Your request: ${input.title}`,
    SENTENCE[input.status],
    input.cost !== null ? `Price: ${formatINR(input.cost)}` : "",
    input.days !== null ? `Time: ${input.days} working ${input.days === 1 ? "day" : "days"}` : "",
    input.note,
  ].filter(Boolean).join("\n");
}
