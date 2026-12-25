"use server";

import { inBackground } from "@/lib/ops/background";
import { deleteChats } from "@/lib/logic/delete-chats";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { requireCapabilityAction } from "@/lib/auth/session";
import { recordAdminAction } from "@/lib/admin/audit";
import { dispatchUserNotification } from "@/lib/notifications/dispatch";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

/**
 * Complete an account-deletion request: remove the person's Logic Super Intelligence chats,
 * usage, provider keys and settings, then delete the sign-in account.
 * Payment and invoice records are kept as the law requires.
 */
export async function completeDeletionRequest(formData: FormData): Promise<void> {
  const session = await requireCapabilityAction("clients.write", "data_request.complete");
  const actor = { userId: session.userId, email: session.email, role: session.role };
  const id = String(formData.get("requestId") ?? "");
  if (!UUID.test(id)) throw new Error("Invalid request");

  const req = await must(db.from("data_requests").select("id, user_id, email, type, status").eq("id", id).maybeSingle());
  if (!req || req.type !== "delete_account" || req.status !== "open") throw new Error("This request is not open.");

  const uid = req.user_id as string | null;
  let note = "Logic Super Intelligence data, keys and settings deleted.";
  if (uid) {
    // The request stays open if any step fails, so it can be run again.
    if (!(await deleteChats(uid))) throw new Error("The chats could not be deleted. Nothing was marked complete; please try again.");
    for (const table of ["logic_usage_daily", "user_provider_keys", "user_settings"]) {
      const { error } = await db.from(table).delete().eq("user_id", uid);
      if (error) throw new Error("Some account data could not be deleted. The request is still open; please try again.");
    }
    const { error } = await supabaseAdmin.auth.admin.deleteUser(uid);
    if (error && error.status !== 404) throw new Error(`The sign-in account could not be deleted (${error.message.slice(0, 120)}). The request is still open.`);
    note = `${note} Sign-in account deleted.`;
  }
  await must(db.from("data_requests").update({ status: "completed", handled_by: session.userId, handled_at: new Date().toISOString(), note }).eq("id", id));
  await recordAdminAction({ actor, action: "data_request.complete", capability: "clients.write", target: { type: "data_request", id }, outcome: "succeeded", metadata: { note } });
  revalidatePath("/admin/support");
}

export async function rejectDataRequest(formData: FormData): Promise<void> {
  const session = await requireCapabilityAction("clients.write", "data_request.reject");
  const actor = { userId: session.userId, email: session.email, role: session.role };
  const id = String(formData.get("requestId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 300) || "Rejected by admin";
  if (!UUID.test(id)) throw new Error("Invalid request");
  await must(db.from("data_requests").update({ status: "rejected", handled_by: session.userId, handled_at: new Date().toISOString(), note: reason }).eq("id", id).eq("status", "open"));
  await recordAdminAction({ actor, action: "data_request.reject", capability: "clients.write", target: { type: "data_request", id }, outcome: "succeeded" });
  revalidatePath("/admin/support");
}

export async function updateProblemReportStatus(formData: FormData): Promise<void> {
  const session = await requireCapabilityAction("support.reply", "problem_report.update");
  const actor = { userId: session.userId, email: session.email, role: session.role };
  const id = String(formData.get("reportId") ?? "");
  const nextStatus = String(formData.get("status") ?? "");
  const adminNote = String(formData.get("adminNote") ?? "").trim().slice(0, 2000) || null;
  if (!UUID.test(id) || !["open", "triaged", "resolved"].includes(nextStatus)) {
    throw new Error("Invalid problem report update");
  }

  const report = await must(db
    .from("problem_reports")
    .select("id, report_ref, user_id, reporter_email, summary")
    .eq("id", id)
    .maybeSingle());
  if (!report) throw new Error("Problem report not found");

  await must(db
    .from("problem_reports")
    .update({
      status: nextStatus,
      admin_note: adminNote,
      resolved_at: nextStatus === "resolved" ? new Date().toISOString() : null,
    })
    .eq("id", id));

  await recordAdminAction({
    actor,
    action: "problem_report.update",
    capability: "support.reply",
    target: { type: "problem_report", id },
    outcome: "succeeded",
    metadata: { status: nextStatus },
  });

  if (report.user_id) {
    inBackground(() => dispatchUserNotification({
      userId: report.user_id,
      email: report.reporter_email,
      category: "support_updates",
      title: `Problem Report ${report.report_ref} marked ${nextStatus}`,
      body: adminNote || `Your report "${report.summary}" status changed to ${nextStatus}.`,
      href: "/settings/report",
    }));
  }

  revalidatePath("/admin/support");
  revalidatePath("/admin/command-center");
}
