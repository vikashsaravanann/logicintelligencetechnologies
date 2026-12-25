"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordAdminAction } from "@/lib/admin/audit";
import { requireCapabilityAction } from "@/lib/auth/session";
import { notifyStaff } from "@/lib/staff/notifications";
import { STAFF_WORK, workStatus } from "@/lib/staff/work-status";
import { supabaseAdmin } from "@/lib/supabase/admin";

const Input = z.object({ kind: z.enum(["draft", "invoice"]), id: z.string().uuid(), decision: z.enum(["done", "changes_requested", "rejected"]), note: z.string().trim().max(2000) });

/** The founder's decision about a technical draft or an invoice preparation. The person who prepared it is told. */
export async function decideStaffWork(raw: z.input<typeof Input>): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await requireCapabilityAction("quotation.commercial.approve", "staff_work.decide");
  const parsed = Input.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Please check the answer." };
  const { kind, id, decision, note } = parsed.data;
  if (decision === "changes_requested" && !note) return { ok: false, error: "Please write what should be changed." };
  const work = STAFF_WORK[kind];
  const status = decision === "done" ? work.done : decision;
  const now = new Date().toISOString();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: row, error } = await (supabaseAdmin as any)
    .from(work.table)
    .update({ status, [work.note]: note || null, [work.by]: session.userId, [work.at]: now, updated_at: now })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error || !row) return { ok: false, error: "The answer could not be saved. Please try again." };
  await notifyStaff({
    recipientUserId: row.prepared_by,
    engagementId: row.engagement_id,
    eventType: kind === "draft" ? "quotation.review_feedback" : "invoice.prep_reviewed",
    title: `${work.name} ${row[work.number]}: ${workStatus(status)}`,
    summary: note || null,
    sourceId: id,
    actionUrl: kind === "draft" ? `${work.staffPage}/${id}` : work.staffPage,
    idempotencyKey: `${kind}:decision:${id}:${now}`,
  });
  await recordAdminAction({ actor: { userId: session.userId, email: session.email, role: session.role }, action: "staff_work.decide", capability: "quotation.commercial.approve", target: { type: work.table, id }, outcome: "succeeded", metadata: { status } });
  revalidatePath(work.adminPage);
  return { ok: true };
}
