import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { stepOfKey } from "@/lib/projects/steps";
import { projectRows, type EngagementRecord, type ProjectRow, type QuotationRecord, type StageRecord } from "./projects-pure";

/** Every project with its step, whose turn it is, and the price. The caller has checked that it is the founder: Admin, his own chat, or his report. */
export async function readProjects(): Promise<ProjectRow[]> {
  const projects = ((await must(supabaseAdmin.from("client_engagements").select("id, engagement_ref, project_title, company_name, contact_name, contact_email, contact_phone, status, updated_at, created_at").order("created_at", { ascending: false }).limit(500))) ?? []) as EngagementRecord[];
  if (!projects.length) return [];
  const ids = projects.map((p) => p.id), stages: StageRecord[] = [], quotations: QuotationRecord[] = [];
  // The database gives at most 1,000 rows at once, and each project has nine steps.
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100);
    const [s, q] = await Promise.all([
      must(supabaseAdmin.from("engagement_stages").select("engagement_id, stage_key, status, updated_at").in("engagement_id", part).limit(1000)),
      must(supabaseAdmin.from("quotations").select("engagement_id, status, total_payable_paise").in("engagement_id", part).eq("status", "accepted").order("created_at", { ascending: false }).limit(1000)),
    ]);
    stages.push(...((s ?? []) as StageRecord[]));
    quotations.push(...((q ?? []) as QuotationRecord[]));
  }
  return projectRows(projects, stages, quotations);
}

const SENT = ["completed", "signed", "verified", "paid", "accepted", "approved", "submitted", "under_review"];
/** Steps that clients have finished or sent since a time, for the evening report. What the founder or a rule did does not count. */
export async function clientSteps(since: string): Promise<{ business: string; step: string }[]> {
  const rows = ((await must(supabaseAdmin.from("engagement_stage_events").select("engagement_id, stage_key, actor_role, actor_id").in("to_status", SENT).gte("created_at", since).order("created_at").limit(500))) ?? []) as { engagement_id: string; stage_key: string; actor_role: string; actor_id: string | null }[];
  if (!rows.length) return [];
  const people = ((await must(supabaseAdmin.from("client_engagements").select("id, company_name, contact_name, contact_email").in("id", [...new Set(rows.map((r) => r.engagement_id))]))) ?? []) as { id: string; company_name: string | null; contact_name: string | null; contact_email: string }[];
  const byClient = rows.flatMap((r) => {
    const p = people.find((x) => x.id === r.engagement_id), step = stepOfKey(r.stage_key), who = r.actor_id?.toLowerCase();
    return p && step && (r.actor_role === "client" || who === "client" || who === p.contact_email.toLowerCase()) ? [{ business: p.company_name || p.contact_name || p.contact_email, step: step.title }] : [];
  });
  return byClient.filter((x, i) => byClient.findIndex((y) => y.business === x.business && y.step === x.step) === i);
}
