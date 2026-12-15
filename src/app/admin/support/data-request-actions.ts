"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireCapabilityAction } from "@/lib/auth/session";
import { recordAdminAction } from "@/lib/admin/audit";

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

  const { data: req } = await db.from("data_requests").select("id, user_id, email, type, status").eq("id", id).maybeSingle();
  if (!req || req.type !== "delete_account" || req.status !== "open") throw new Error("This request is not open.");

  const uid = req.user_id as string | null;
  let note = "Logic Super Intelligence data, keys and settings deleted.";
  if (uid) {
    await db.from("logic_conversations").delete().eq("user_id", uid);
    await db.from("logic_usage_daily").delete().eq("user_id", uid);
    await db.from("user_provider_keys").delete().eq("user_id", uid);
    await db.from("user_settings").delete().eq("user_id", uid);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(uid);
    note = error ? `${note} Sign-in account could not be deleted automatically (${error.message.slice(0, 120)}); remove it in Supabase Auth.` : `${note} Sign-in account deleted.`;
  }
  await db.from("data_requests").update({ status: "completed", handled_by: session.userId, handled_at: new Date().toISOString(), note }).eq("id", id);
  await recordAdminAction({ actor, action: "data_request.complete", capability: "clients.write", target: { type: "data_request", id }, outcome: "succeeded", metadata: { note } });
  revalidatePath("/admin/support");
}

export async function rejectDataRequest(formData: FormData): Promise<void> {
  const session = await requireCapabilityAction("clients.write", "data_request.reject");
  const actor = { userId: session.userId, email: session.email, role: session.role };
  const id = String(formData.get("requestId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 300) || "Rejected by admin";
  if (!UUID.test(id)) throw new Error("Invalid request");
  await db.from("data_requests").update({ status: "rejected", handled_by: session.userId, handled_at: new Date().toISOString(), note: reason }).eq("id", id).eq("status", "open");
  await recordAdminAction({ actor, action: "data_request.reject", capability: "clients.write", target: { type: "data_request", id }, outcome: "succeeded" });
  revalidatePath("/admin/support");
}
