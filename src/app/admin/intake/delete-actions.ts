"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordAdminAction } from "@/lib/admin/audit";
import { requireCapabilityAction } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { DELETABLE, type DeletableKind } from "./deletable";

const Input = z.object({ kind: z.enum(Object.keys(DELETABLE) as [DeletableKind, ...DeletableKind[]]), id: z.string().uuid() });

/**
 * Deletes one enquiry or job application for good, together with the résumé that was sent with it. Payments, invoices and
 * agreements are separate records and stay. Reserved for the Super Admin.
 */
export async function deleteSubmission(raw: z.input<typeof Input>): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await requireCapabilityAction("leads.write", "submission.delete");
  const parsed = Input.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "This entry cannot be deleted." };
  const { kind, id } = parsed.data;
  const record = (outcome: "succeeded" | "failed" | "denied", errorCode?: string) =>
    recordAdminAction({
      actor: { userId: session.userId, email: session.email, role: session.role },
      action: "submission.delete",
      capability: "leads.write",
      target: { type: DELETABLE[kind].table, id },
      outcome,
      errorCode,
    });
  if (session.role !== "super_admin") {
    await record("denied", "super_admin_only");
    return { ok: false, error: "Only the Super Admin can delete an entry." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabaseAdmin as any).from(DELETABLE[kind].table).delete().eq("id", id).select("*").maybeSingle();
  if (error) {
    console.error("[submission.delete]", error.message);
    await record("failed", error.code);
    return { ok: false, error: "The entry could not be deleted. Please try again." };
  }
  if (!data) return { ok: false, error: "This entry is already deleted. Please reload the page." };

  const resume = /^RESUME_PATH:\s*(resumes\/[^\s]+)$/m.exec(String(data.message ?? ""))?.[1];
  if (resume && !resume.includes("..")) {
    const { error: fileError } = await supabaseAdmin.storage.from("careers-resumes").remove([resume]);
    if (fileError) console.error("[submission.delete] résumé file not removed:", fileError.message);
  }

  await record("succeeded");
  for (const path of ["/admin/intake", "/admin/careers", "/admin/command-center"]) revalidatePath(path);
  return { ok: true };
}
