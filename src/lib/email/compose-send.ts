import "server-only";
import * as React from "react";
import { render } from "@react-email/components";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { writeAdminAudit } from "./audit";
import { preparePdfAttachment } from "./attachments";
import { ComposeEmail } from "./compose-email";
import { composeText, sanitizeComposeHtml } from "./compose-html";
import {
  checkFiles,
  checkRecipients,
  checkSendAt,
  composeOutcome,
  COMPOSE_LIMITS,
  COMPOSE_SENDERS,
  DRAFT_ID,
  isSendableAddress,
  type ComposeOutcome,
} from "./compose-shared";
import { isPreviewEmailIsolation, isSupabaseLive } from "./config";
import { finishEmail } from "./finish-email";
import { claimOutbox } from "./outbox";
import { sendEmail } from "./send-email";
import { sanitizeSubject } from "./validation";
import { formatIST } from "@/lib/format/datetime";

/** The outbox name of an email that waits for its time. Only these can be cancelled. */
export const LATER_EVENT = "admin_compose_later";

const letterSchema = z.object({
  subject: z.string().max(COMPOSE_LIMITS.subject),
  html: z.string().max(COMPOSE_LIMITS.html),
  design: z.enum(["two", "three", "four"]),
  signature: z.boolean(),
});

export const previewSchema = letterSchema;

export const composeSchema = letterSchema.extend({
  action: z.enum(["send", "test", "later"]),
  from: z.enum(["vikash", "hello", "support", "contact", "admin", "noReply"]),
  to: z.array(z.string().max(254)).max(50),
  cc: z.array(z.string().max(254)).max(50),
  bcc: z.array(z.string().max(254)).max(50),
  draftId: z.string().regex(DRAFT_ID),
  attempt: z.number().int().min(0).max(999),
  sendAt: z.string().max(40).optional(),
});
export type ComposeRequest = z.infer<typeof composeSchema>;

export type ComposeAnswer = ComposeOutcome & { status: number };

const refuse = (message: string, status = 400): ComposeAnswer => ({ ok: false, done: false, newKey: false, message, status });

const element = (input: z.infer<typeof letterSchema>, subject: string) =>
  React.createElement(ComposeEmail, { subject, html: input.html, design: input.design, signature: input.signature });

export async function renderComposePreview(input: z.infer<typeof letterSchema>): Promise<string> {
  return finishEmail(await render(element(input, input.subject.trim() || "Your subject")));
}

async function readFiles(files: readonly File[]) {
  const problem = checkFiles(files);
  if (problem) return { problem };
  try {
    return { attachments: await Promise.all(files.map(async (f) => preparePdfAttachment(f.name, Buffer.from(await f.arrayBuffer())))) };
  } catch (error) {
    return { problem: error instanceof Error ? error.message : "The file could not be read." };
  }
}

export async function deliverCompose(
  input: ComposeRequest,
  files: readonly File[],
  actor: { userId: string; email: string | null; ip: string },
): Promise<ComposeAnswer> {
  const subject = sanitizeSubject(input.subject.trim());
  if (!input.subject.trim()) return refuse("Write a subject.");
  if (!composeText(sanitizeComposeHtml(input.html))) return refuse("Write your message.");

  const sender = COMPOSE_SENDERS.find((s) => s.key === input.from)!;
  const test = input.action === "test";
  if (test && !(actor.email && isSendableAddress(actor.email))) return refuse("Your account has no email address for a test.");
  const people = test ? { ok: true as const, to: [actor.email!.toLowerCase()], cc: [] as string[], bcc: [] as string[] } : checkRecipients(input);
  if (!people.ok) return refuse(people.message);
  const to = people.to;
  const everyone = [...to, ...people.cc, ...people.bcc].join(",");
  const key = test ? `compose-test:${input.draftId}:${Date.now()}` : `compose:${input.draftId}:${input.attempt}`;

  const audit = (emailType: string, status: "sent" | "failed" | "dry_run", outboxId?: string, errorMessage?: string) =>
    writeAdminAudit({ triggeredBy: `session:${actor.email || actor.userId}`, emailType, recipient: everyone, outboxId, status, errorMessage, ipAddress: actor.ip });

  if (input.action === "later") {
    if (files.length) return refuse("An email with files cannot wait. Remove the files or send it now.");
    const problem = checkSendAt(input.sendAt ?? "", Date.now());
    if (problem) return refuse(problem);
    if (!isSupabaseLive() || isPreviewEmailIsolation()) return refuse("Send later does not work on this copy of the website.", 409);
    const at = new Date(input.sendAt!).toISOString();
    const html = finishEmail(await render(element(input, subject)));
    const text = await render(element(input, subject), { plainText: true });
    // Held as "processing" first, which the Outbox does not send, and then set to wait until the chosen time.
    const row = await claimOutbox({
      eventType: LATER_EVENT,
      category: "transactional",
      recipient: to.join(","),
      sender: sender.key,
      replyTo: sender.replyTo,
      subject,
      html,
      text,
      idempotencyKey: key,
      templateData: people.cc.length || people.bcc.length ? { ...(people.cc.length ? { cc: people.cc } : {}), ...(people.bcc.length ? { bcc: people.bcc } : {}) } : undefined,
    });
    if (!row) return { ...refuse("Not saved. The Outbox could not take the email.", 502), newKey: true };
    if (row.duplicate) return { ok: true, done: true, newKey: false, status: 200, message: "This email is already in the Outbox. It was not saved a second time." };
    const { data, error } = await supabaseAdmin
      .from("email_outbox")
      .update({ status: "queued", attempt_count: 0, next_attempt_at: at, updated_at: new Date().toISOString() })
      .eq("id", row.id)
      .eq("status", "processing")
      .select("id")
      .maybeSingle();
    if (error || !data) {
      await supabaseAdmin.from("email_outbox").update({ status: "cancelled", next_attempt_at: null }).eq("id", row.id);
      await audit("admin_compose_scheduled", "failed", row.id, error?.message);
      return { ...refuse("Not saved. Please try again.", 502), newKey: true };
    }
    await audit("admin_compose_scheduled", "sent", row.id);
    return { ok: true, done: true, newKey: false, status: 200, message: `Saved. It goes out after ${formatIST(at)}. You can cancel it in the Outbox until then.` };
  }

  const read = await readFiles(files);
  if (read.problem !== undefined) return refuse(read.problem);

  const result = await sendEmail({
    from: sender.key,
    replyTo: sender.replyTo,
    to,
    cc: people.cc.length ? people.cc : undefined,
    bcc: people.bcc.length ? people.bcc : undefined,
    subject: test ? `[Test] ${subject}` : subject,
    react: element(input, subject),
    attachments: read.attachments.length ? read.attachments : undefined,
    category: "transactional",
    eventType: test ? "admin_compose_test" : "admin_compose",
    idempotencyKey: key,
    // The chosen sender stays the sender.
    allowFallbackSender: false,
  });

  await audit(
    test ? "admin_compose_test" : "admin_compose",
    !result.success ? "failed" : result.status === "simulated" || result.status === "skipped" ? "dry_run" : "sent",
    result.outboxId,
    result.success ? undefined : result.message,
  );

  const outcome = composeOutcome(result, people.to.length + people.cc.length + people.bcc.length > 1 ? `${everyone.split(",").length} addresses` : to[0], read.attachments.length > 0);
  // A test never clears the draft.
  return { ...outcome, done: test ? false : outcome.done, newKey: test ? false : outcome.newKey, status: outcome.ok || outcome.done ? 200 : 502 };
}

/** Takes back an email that still waits for its time. */
export async function cancelScheduled(id: string, actor: { userId: string; email: string | null; ip: string }): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from("email_outbox")
    .update({ status: "cancelled", next_attempt_at: null, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "queued")
    .eq("event_type", LATER_EVENT)
    .select("id, recipient")
    .maybeSingle();
  if (error || !data) return false;
  await writeAdminAudit({
    triggeredBy: `session:${actor.email || actor.userId}`,
    emailType: "admin_compose_cancelled",
    recipient: String(data.recipient),
    outboxId: id,
    status: "sent",
    ipAddress: actor.ip,
  });
  return true;
}
