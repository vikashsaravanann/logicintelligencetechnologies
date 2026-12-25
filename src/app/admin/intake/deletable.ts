/** Entries that can be deleted from the admin pages, by the start of their key in the list ("lead-…"). */
export const DELETABLE = {
  lead: { table: "contact_leads", label: "enquiry" },
  application: { table: "contact_leads", label: "application" },
  ai: { table: "ai_captured_leads", label: "chatbot enquiry" },
  checklist: { table: "checklist_leads", label: "checklist" },
} as const;

export type DeletableKind = keyof typeof DELETABLE;
