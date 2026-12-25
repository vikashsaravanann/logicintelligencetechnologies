import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { milestoneName, STAFF_WORK, type StaffWorkKind } from "./work-status";

export type StaffWorkItem = { id: string; number: string; status: string; text: string; details: string[]; project: string | null; staffName: string; note: string | null; createdAt: string };

// The names of the tables and columns come from STAFF_WORK, which the generated types cannot follow.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

/** Saved work goes to the founder at once: it is marked as sent, and the founder gets an alert. */
export async function sendWorkToFounder(kind: StaffWorkKind, id: string, staff: { userId: string; email: string | null }): Promise<void> {
  const work = STAFF_WORK[kind];
  const now = new Date().toISOString();
  const row = await must(db.from(work.table).update({ status: work.waiting, submitted_at: now, updated_at: now }).eq("id", id).select("*").maybeSingle());
  if (!row) throw new Error("The entry was not found.");
  const [project, person] = await Promise.all([
    row.engagement_id ? must(supabaseAdmin.from("client_engagements").select("engagement_ref, project_title").eq("id", row.engagement_id).maybeSingle()) : null,
    must(supabaseAdmin.from("staff_employees").select("full_name").eq("auth_user_id", staff.userId).maybeSingle()),
  ]);
  const { notifyFounder } = await import("@/lib/omnichannel/founder");
  await notifyFounder(
    { kind: "staff_work", name: work.name, reference: row[work.number], staff: person?.full_name || staff.email || "Staff", project: project?.project_title || project?.engagement_ref || null, summary: String(row[work.text] ?? ""), place: kind === "draft" ? "Quotations" : "Invoices" },
    `staff-${kind}:${id}`,
  );
}

/** What staff sent, newest first, for the admin pages. */
export async function listStaffWork(kind: StaffWorkKind): Promise<StaffWorkItem[]> {
  const work = STAFF_WORK[kind];
  const rows = (await must(db.from(work.table).select("*").order("created_at", { ascending: false }).limit(50))) ?? [];
  if (!rows.length) return [];
  const pick = (key: string) => [...new Set(rows.map((row: Record<string, unknown>) => row[key]).filter(Boolean))] as string[];
  const [projects, people] = await Promise.all([
    must(supabaseAdmin.from("client_engagements").select("id, engagement_ref, project_title").in("id", pick("engagement_id"))),
    must(supabaseAdmin.from("staff_employees").select("auth_user_id, full_name").in("auth_user_id", pick("prepared_by"))),
  ]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return rows.map((row: any): StaffWorkItem => {
    const project = (projects ?? []).find((p) => p.id === row.engagement_id);
    return {
      id: row.id,
      number: row[work.number],
      status: row.status,
      text: row[work.text] ?? "",
      details: (kind === "draft"
        ? [["Architecture", row.architecture_notes], ["Timeline", row.timeline_notes], ["Assumptions", row.assumptions], ["Not included", row.exclusions]]
        : [["Payment", milestoneName(row.milestone_key)], ["Notes", row.stage_verification_notes]]
      ).filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`),
      project: project ? [project.project_title, project.engagement_ref].filter(Boolean).join(" · ") : null,
      staffName: (people ?? []).find((p) => p.auth_user_id === row.prepared_by)?.full_name || row.prepared_by_email || "Staff",
      note: row[work.note] ?? null,
      createdAt: row.created_at,
    };
  });
}
