"use server";

import * as React from "react";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import OperationalNoticeEmail from "@/emails/operational-notice-email";
import { recordAdminAction } from "@/lib/admin/audit";
import { requireCapabilityAction } from "@/lib/auth/session";
import { CHANGE_REQUEST_ANSWERS, changeRequestAnswerText, type ChangeRequestAnswer } from "@/lib/client-portal/change-request-answers";
import { createClientNotification } from "@/lib/client-portal/v4-actions";
import { sendEmail } from "@/lib/email/send-email";
import { supabaseAdmin } from "@/lib/supabase/admin";

const Input = z.object({
  id: z.string().uuid(),
  status: z.enum(Object.keys(CHANGE_REQUEST_ANSWERS) as [ChangeRequestAnswer, ...ChangeRequestAnswer[]]),
  cost: z.number().min(0).max(100_000_000).nullable(),
  days: z.number().int().min(0).max(1000).nullable(),
  note: z.string().trim().max(2000, "Please shorten the note to 2,000 characters."),
});

/** Saves the founder's answer to a client's change request and tells the client. Prices are decided by the Super Admin only. */
export async function answerChangeRequest(raw: z.input<typeof Input>): Promise<{ ok: true; emailed: boolean } | { ok: false; error: string }> {
  const session = await requireCapabilityAction("engagement.pricing.manage", "change_request.answer");
  const actor = { userId: session.userId, email: session.email, role: session.role };
  const parsed = Input.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the answer." };
  const { id, status, cost, days, note } = parsed.data;
  if (status === "quoted" && cost === null && days === null) return { ok: false, error: "Please enter a price or the working days." };

  const { data: row, error } = await supabaseAdmin
    .from("client_change_requests")
    .update({
      status,
      estimated_cost_inr: cost,
      estimated_timeline_days: days,
      impact_summary: note || null,
      reviewed_by: session.email ?? session.userId,
      reviewed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("rfc_ref, engagement_ref, client_email, title")
    .maybeSingle();
  if (error || !row) return { ok: false, error: "The answer could not be saved. Please try again." };

  const title = `Change request ${row.rfc_ref}: ${CHANGE_REQUEST_ANSWERS[status]}`;
  const text = changeRequestAnswerText({ title: row.title, status, cost, days, note });
  await createClientNotification({
    clientEmail: row.client_email,
    engagementRef: row.engagement_ref,
    title,
    message: text,
    category: status === "quoted" ? "action_required" : "milestone",
    actionUrl: "/client/change-requests",
    actionLabel: "View Request",
  });
  const mail = await sendEmail({
    to: row.client_email,
    from: "hello",
    subject: `${title} | Logic Intelligence Technologies`,
    category: "transactional",
    eventType: "change-request-answered",
    react: React.createElement(OperationalNoticeEmail, { title, text, brandLogo: "lit", actionUrl: "/client/change-requests", actionLabel: "View Request" }),
  }).catch(() => null);

  await recordAdminAction({
    actor,
    action: "change_request.answer",
    capability: "engagement.pricing.manage",
    target: { type: "change_request", id },
    outcome: "succeeded",
    metadata: { reference: row.rfc_ref, status },
  });
  revalidatePath("/admin/engagements", "layout");
  return { ok: true, emailed: Boolean(mail?.success && mail.status !== "skipped") };
}
