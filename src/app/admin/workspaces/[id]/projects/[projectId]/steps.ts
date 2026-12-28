import { isRestrictedStage } from "@/lib/engagements/redaction";
import type { ClientEngagement, StageKey } from "@/lib/engagements/types";

/**
 * What the browser of a staff member gets about the steps: the name and the state, nothing else. The rows of the database
 * also hold the agreement with its prices and the payment records, so they never leave the server.
 */
export function stepsForStaffPage(rows: ReadonlyArray<{ stage_key: string; status: string }>, isSuperAdmin: boolean): { key: string; status: string }[] {
  return rows.map((r) => ({ key: r.stage_key, status: !isSuperAdmin && isRestrictedStage(r.stage_key as StageKey) ? "locked" : r.status }));
}

export type StaffProject = Pick<ClientEngagement, "id" | "engagement_ref" | "status" | "company_name" | "project_title" | "contact_name" | "contact_email">;
/** The notes of a project hold its price and the text of the quotation: staff get only what the page shows. */
export const projectForStaffPage = (p: ClientEngagement): StaffProject => ({ id: p.id, engagement_ref: p.engagement_ref, status: p.status, company_name: p.company_name, project_title: p.project_title, contact_name: p.contact_name, contact_email: p.contact_email });
