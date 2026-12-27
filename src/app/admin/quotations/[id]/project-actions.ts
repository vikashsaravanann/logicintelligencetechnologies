"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordAdminAction } from "@/lib/admin/audit";
import { requireCapabilityAction } from "@/lib/auth/session";
import { openProjectForQuotation } from "@/lib/engagements/from-quotation";

/** For an accepted quotation whose project could not be opened when the client accepted it. */
export async function createProjectFromQuotation(formData: FormData): Promise<void> {
  const session = await requireCapabilityAction("clients.write", "quotation.open_project");
  const id = z.string().uuid().parse(formData.get("quotationId"));
  const project = await openProjectForQuotation(id);
  await recordAdminAction({
    actor: { userId: session.userId, email: session.email, role: session.role },
    action: "quotation.open_project",
    capability: "clients.write",
    target: { type: "quotation", id },
    outcome: project.ok ? "succeeded" : "failed",
  });
  if (!project.ok) throw new Error(project.error);
  if (project.welcomed) {
    const { projectNews } = await import("@/lib/orders/service");
    await projectNews({ quotationId: id }, "accepted");
  }
  revalidatePath(`/admin/quotations/${id}`);
}
