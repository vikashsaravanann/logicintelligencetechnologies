/** The words and rules of "Delete", "Cancel" and the bin. Pure: also used in the browser. The database decides again. */

export const BIN_DAYS = 30;

/** Every kind that Admin can delete. Each one must also stand in the database function (see tests/admin/bin.test.ts). */
export const BIN_KINDS = {
  quotation: "Quotation",
  order: "Order",
  project: "Project",
  client: "Client",
  enquiry: "Enquiry",
  chat_enquiry: "Chatbot enquiry",
  checklist_form: "Checklist answers",
  lead: "Business",
  booking: "Booking",
  proposal: "Proposal",
  checklist: "Checklist",
  payment_order: "Payment",
  invoice: "Invoice",
} as const;
export type BinKind = keyof typeof BIN_KINDS;
export const BIN_KIND_LIST = Object.keys(BIN_KINDS) as [BinKind, ...BinKind[]];

/** What goes with it, in the words of the founder. */
const GOES_WITH: Partial<Record<BinKind, string>> = {
  quotation: "with its versions, its order page and its unpaid payment links",
  order: "with its unpaid payments",
  project: "with its steps, documents, messages and unpaid payment links",
  client: "with the staff notes. The projects and quotations stay",
  lead: "with its letters, orders and unpaid payments",
  booking: "with its page and its unpaid payment",
  checklist: "with the answers",
};
const CANCELS: Record<Exclude<BinKind, "chat_enquiry" | "checklist_form">, string> = {
  quotation: "The client cannot accept or pay it any more.",
  order: "The customer cannot pay it any more and gets no reminder.",
  project: "The client cannot pay any more and gets no reminder.",
  client: "The client and the open projects are closed. Nobody can pay and nobody gets a reminder.",
  enquiry: "Nobody gets a reminder.",
  lead: "The business is put aside and its open orders are stopped.",
  booking: "Nobody can pay it and nobody gets a reminder. Please tell the client yourself.",
  proposal: "The client cannot accept or pay it any more.",
  checklist: "The link does not work any more.",
  payment_order: "Nobody can pay it any more.",
  invoice: "Nobody can pay it any more.",
};

export type KeepReason = "paid" | "invoice" | "signed" | "open";
export interface BinCheck { ref: string; title: string; keep: KeepReason | null; text: string | null; /** May it be deleted completely as a test? */ test: boolean }

export const deleteSentence = (kind: BinKind) => `It goes into the bin${GOES_WITH[kind] ? ` ${GOES_WITH[kind]}` : ""}. You can bring it back for ${BIN_DAYS} days.`;
export const deleteManySentence = () => `They go into the bin with everything that belongs to them. You can bring them back for ${BIN_DAYS} days. Paid and signed ones stay.`;
export function cancelSentence(kind: BinKind, keep: KeepReason | null): string {
  const what = kind in CANCELS ? CANCELS[kind as keyof typeof CANCELS] : "";
  return `It stays in the list as cancelled. ${what}${keep === "paid" ? " No money is moved: please send it back in Admin › Payments." : ""}`.trim();
}
export const TEST_SENTENCE = "Everything goes away at once and does not reach the bin. This cannot be undone. Anything really paid, invoiced or signed stays, and can only be cancelled.";

/**
 * May "Delete" run? A paid, invoiced or signed record is never deleted, not even with the tick for
 * tests: we have to keep those, so they can only be cancelled. The tick only clears away things
 * that never really carried money.
 */
export function mayDelete(check: BinCheck, test: boolean): { ok: true } | { ok: false; error: string } {
  if (check.keep) {
    return { ok: false, error: check.text ?? "This must be kept. You can only cancel it." };
  }
  if (test && !check.test) {
    return { ok: false, error: "This is not marked as a test, so it cannot be deleted completely." };
  }
  return { ok: true };
}

/** Full days until it is gone for ever. */
export const daysLeft = (expiresAt: string, now: Date) => Math.max(0, Math.ceil((Date.parse(expiresAt) - now.getTime()) / 86_400_000));

/** The id of a business in the Leads Sheet is a text; every other id is a uuid. */
export const validBinId = (kind: BinKind, id: string) =>
  kind === "lead" ? id.length >= 3 && id.length <= 160 : /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

/** The sentences of our own database functions (code P0001) are written for people. Every other error is not. */
export const binError = (error: { code?: string; message?: string }) => (error.code === "P0001" && error.message ? error.message : null);

/** The résumé that an applicant sent lies in a folder. Only this path is ever removed. */
export function resumeOf(message: unknown): string | null {
  const path = /^RESUME_PATH:\s*(resumes\/[^\s]+)$/m.exec(String(message ?? ""))?.[1];
  return path && !path.includes("..") ? path : null;
}

type BinRows = Readonly<Record<string, ReadonlyArray<Readonly<Record<string, unknown>>> | undefined>>;
/**
 * The last look before something leaves the bin for ever. The database never lets paid, invoiced or signed things in; if one
 * lies there all the same, it stays. Entries that cannot be read stay too.
 */
export function mustStay(rows: BinRows | null | undefined): boolean {
  if (!rows || !Object.values(rows).some((list) => list?.length)) return true;
  const any = (table: string, test: (row: Readonly<Record<string, unknown>>) => unknown) => (rows[table] ?? []).some((row) => !!test(row));
  const is = (value: unknown, ...words: string[]) => words.includes(String(value ?? "").toLowerCase());
  return (
    any("financial_documents", () => true) ||
    any("payment_orders", (r) => r.paid_at || is(r.status, "paid", "review")) ||
    any("invoices", (r) => r.paid_at || is(r.status, "paid")) ||
    any("service_orders", (r) => r.paid_at || r.first_paid_at || is(r.status, "paid")) ||
    any("engagement_payment_requests", (r) => r.invoice_id || r.receipt_id || is(r.status, "approved", "payment_reported", "under_review")) ||
    any("maintenance_orders", (r) => is(r.status, "verification_pending", "verified", "refund_pending", "refunded")) ||
    any("invoice_preparation_requests", (r) => r.issued_invoice_id || is(r.status, "approved_and_issued")) ||
    any("engagement_stages", (r) => (is(r.stage_key, "initial-invoice", "final-payment") && is(r.status, "customer_claimed_paid", "verification_pending", "partially_verified", "verified", "paid", "approved", "completed")) || (is(r.stage_key, "sow") && is(r.status, "signed", "accepted", "approved", "verified", "completed"))) ||
    any("engagement_document_links", (r) => is(r.signature_status, "signed")) ||
    any("digital_agreements", (r) => r.signed_at_utc || is(r.status, "signed")) ||
    any("client_contracts", (r) => r.signed_at || is(r.status, "signed")) ||
    any("proposals", (r) => r.approved_at || is(r.status, "approved")) ||
    any("contact_leads", (r) => is(r.payment_status, "paid")) ||
    any("outreach_leads", (r) => r.paid_on || Number(r.paid_paise ?? 0) > 0)
  );
}
