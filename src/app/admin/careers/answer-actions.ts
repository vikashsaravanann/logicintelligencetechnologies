"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordAdminAction } from "@/lib/admin/audit";
import { requireCapabilityAction } from "@/lib/auth/session";
import { sendCareerApplicationUpdateEmail } from "@/lib/email/send-ecosystem-email";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { APPLICATION_ANSWERS } from "./answers";

const Input = z.object({ id: z.string().uuid(), answer: z.enum(["declined", "information"]), message: z.string().trim().max(4000) });

/**
 * Answers a job application by email. Only when the email was accepted for sending is the application marked as answered,
 * and only then can this person apply for the role again. The address comes from the application, never from the browser.
 */
export async function answerApplication(raw: z.input<typeof Input>): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await requireCapabilityAction("leads.write", "application.answer");
  const parsed = Input.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "The answer is too long or incomplete." };
  const { id, answer, message } = parsed.data;
  if (answer === "information" && message.length < 5) return { ok: false, error: "Please write the information that you want to send." };
  const record = (outcome: "succeeded" | "failed", errorCode?: string) =>
    recordAdminAction({ actor: { userId: session.userId, email: session.email, role: session.role }, action: "application.answer", capability: "leads.write", target: { type: "contact_leads", id }, outcome, errorCode, metadata: { answer } });

  const { data: row, error } = await supabaseAdmin.from("contact_leads").select("id, name, email, company, pipeline_stage").eq("id", id).eq("source", "careers").maybeSingle();
  if (error) return { ok: false, error: "The application could not be read. Please try again." };
  if (!row) return { ok: false, error: "This application no longer exists. Please reload the page." };

  const role = String(row.company || "the role");
  const { label, text } = APPLICATION_ANSWERS[answer];
  const now = new Date().toISOString();
  const sent = await sendCareerApplicationUpdateEmail({ email: String(row.email), name: row.name, roleTitle: role, stageLabel: label, note: [text(role), message].filter(Boolean).join("\n\n"), applicationKey: `${id}:${answer}:${now}` });
  if (!sent) {
    await record("failed", "email");
    return { ok: false, error: "The email could not be sent, so nothing was changed. Please try again." };
  }

  const { error: saveError } = await supabaseAdmin.from("contact_leads").update({ pipeline_stage: answer === "declined" ? "declined" : "answered", last_replied_at: now, last_contacted_at: now, updated_at: now }).eq("id", id);
  if (saveError) {
    await record("failed", saveError.code);
    return { ok: false, error: "The email was sent, but the status could not be saved. Please do not send it again; reload the page." };
  }
  await record("succeeded");
  for (const path of ["/admin/careers", "/admin/intake", `/admin/leads/${id}`, "/admin/command-center"]) revalidatePath(path);
  return { ok: true };
}
