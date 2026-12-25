/** Work that staff prepare and the Super Admin decides on. */
export const STAFF_WORK = {
  draft: { table: "quotation_technical_drafts", module: "quotation.technical_draft.create", name: "Technical draft", number: "draft_number", text: "scope_summary", note: "review_notes", by: "reviewed_by", at: "reviewed_at", staffPage: "/staff/quotations", adminPage: "/admin/quotations", waiting: "submitted_for_commercial_review", done: "converted_to_quotation" },
  invoice: { table: "invoice_preparation_requests", module: "invoice.preparation.create", name: "Invoice preparation", number: "request_number", text: "deliverable_summary", note: "approval_notes", by: "approved_by", at: "approved_at", staffPage: "/staff/invoices", adminPage: "/admin/invoices", waiting: "submitted_for_super_admin", done: "approved_and_issued" },
} as const;
export type StaffWorkKind = keyof typeof STAFF_WORK;
export type StaffWorkDecision = "done" | "changes_requested" | "rejected";

const WORDS: Record<string, string> = {
  technical_draft: "Saved, not sent",
  draft: "Saved, not sent",
  submitted_for_commercial_review: "Sent to the founder",
  submitted_for_super_admin: "Sent to the founder",
  changes_requested: "Changes needed",
  approved_by_super_admin: "Approved",
  converted_to_quotation: "Quotation created",
  approved_and_issued: "Invoice issued",
  rejected: "Declined",
};
export const workStatus = (status: string): string => WORDS[status] ?? status.replace(/_/g, " ");

export const MILESTONES = { initial_50_advance: "First payment (50% advance)", final_50_deployment: "Final payment (50% on completion)" } as const;
export const milestoneName = (key: string | null): string => MILESTONES[key as keyof typeof MILESTONES] ?? "Milestone";

export const TASK_STATES = { todo: "To do", in_progress: "In progress", review: "Ready for review", completed: "Done", blocked: "Blocked" } as const;
export type TaskState = keyof typeof TASK_STATES;
export const taskState = (state: string): string => TASK_STATES[state as TaskState] ?? state.replace(/_/g, " ");
