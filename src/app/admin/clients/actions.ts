"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordAdminAction } from "@/lib/admin/audit";
import { requireCapabilityAction } from "@/lib/auth/session";
import { linkClientForEngagement } from "@/lib/engagements/client-link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";

/** For a project whose client record could not be made when it was created. */
export async function linkEngagementClient(formData: FormData): Promise<void> {
  const session = await requireCapabilityAction("clients.write", "clients.link");
  const id = z.string().uuid().parse(formData.get("engagementId"));
  const engagement = await must(supabaseAdmin.from("client_engagements").select("id, company_name, contact_name, contact_email, client_id").eq("id", id).maybeSingle());
  if (!engagement) throw new Error("This project was not found.");
  if (engagement.client_id) return;
  const link = await linkClientForEngagement(engagement);
  await recordAdminAction({
    actor: { userId: session.userId, email: session.email, role: session.role },
    action: "clients.link",
    capability: "clients.write",
    target: { type: "client_engagement", id },
    outcome: link.ok ? "succeeded" : "failed",
  });
  if (!link.ok) throw new Error("The client record could not be made. Please try again.");
  revalidatePath("/admin/clients");
}
