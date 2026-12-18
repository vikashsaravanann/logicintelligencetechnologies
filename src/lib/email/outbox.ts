import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseLive } from "./config";
import { EMAIL_MAX_ATTEMPTS, edgeRetryJitterMs, isExhausted, nextAttemptAt } from "./retry";
import { emailLog, maskEmail } from "./logger";
import { encryptSecret, isByokConfigured } from "@/lib/logic/crypto";
import type { AttachmentRef, EmailCategory, EmailDeliveryStatus, EmailErrorCategory } from "./types";
import { renderOperationalNoticeEmail } from "./render-operational-notice";

export type OutboxInsert = {
  eventType: string;
  templateKey?: string;
  category: EmailCategory;
  recipient: string;
  sender: string;
  replyTo?: string;
  subject: string;
  html?: string;
  text?: string;
  idempotencyKey: string;
  correlationId?: string;
  attachmentRefs?: AttachmentRef[];
  templateData?: Record<string, unknown>;
};

export type OutboxRow = {
  id: string;
  status: EmailDeliveryStatus;
  attempt_count: number;
  idempotency_key: string;
  recipient: string;
  sender: string;
  reply_to: string | null;
  subject: string;
  html: string | null;
  text: string | null;
  category: EmailCategory;
  event_type: string;
  provider_message_id: string | null;
  attachment_refs?: AttachmentRef[] | null;
  template_data?: Record<string, unknown> | null;
};


export type EnqueueEmailParams = {
  recipient: string;
  subject: string;
  templateId?: string;
  category?: EmailCategory;
  sender?: string;
  replyTo?: string;
  html?: string;
  text?: string;
  idempotencyKey?: string;
  correlationId?: string;
  metadata?: Record<string, any>;
};

export async function enqueueEmail(
  params: EnqueueEmailParams
): Promise<{ id: string; duplicate: boolean; alreadySent: boolean } | null> {
  const category: EmailCategory = params.category || "transactional";
  const idempotencyKey =
    params.idempotencyKey ||
    `enqueue_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const sender = params.sender || "no-reply@logicintelligencetechnologies.in";
  const content = params.html
    ? { html: params.html, text: params.text }
    : await renderOperationalNoticeEmail({
        title: params.subject,
        text: params.text || (params.metadata
          ? `${params.subject}\n\n${JSON.stringify(params.metadata, null, 2)}`
          : params.subject),
        design: "notification",
      });

  return await queueOutbox({
    eventType: params.templateId || "general_notification",
    templateKey: params.templateId,
    category,
    recipient: params.recipient,
    sender,
    replyTo: params.replyTo,
    subject: params.subject,
    ...content,
    idempotencyKey,
    correlationId: params.correlationId,
  });
}

async function insertOutbox(
  input: OutboxInsert,
  initialStatus: "processing" | "queued"
): Promise<{ id: string; duplicate: boolean; alreadySent: boolean } | null> {
  if (!isSupabaseLive()) return null;
  try {
    const insertPayload: Record<string, unknown> = {
      event_type: input.eventType,
      template_key: input.templateKey || null,
      category: input.category,
      recipient: input.recipient,
      sender: input.sender,
      reply_to: input.replyTo || null,
      subject: input.subject,
      html: input.html || null,
      text: input.text || null,
      idempotency_key: input.idempotencyKey,
      correlation_id: input.correlationId || null,
      status: initialStatus,
      attempt_count: initialStatus === "processing" ? 1 : 0,
      next_attempt_at: new Date().toISOString(),
    };
    if (input.attachmentRefs && input.attachmentRefs.length > 0) {
      insertPayload.attachment_refs = input.attachmentRefs;
    }
    if (input.templateData && Object.keys(input.templateData).length > 0) {
      insertPayload.template_data = input.templateData;
    }
    if (isByokConfigured()) {
      try {
        insertPayload.payload_ciphertext = encryptSecret(
          JSON.stringify({ recipient: input.recipient, subject: input.subject }),
          "lit:outbox:v1"
        );
        insertPayload.purge_after = new Date(Date.now() + 30 * 86400_000).toISOString();
      } catch {
        /* fallback if encryption key unavailable */
      }
    }

    let { data, error } = await supabaseAdmin
      .from("email_outbox")
      .insert(insertPayload)
      .select("id, status")
      .single();

    if (error && (error.code === "42703" || error.code === "PGRST204")) {
      delete insertPayload.payload_ciphertext;
      delete insertPayload.purge_after;
      ({ data, error } = await supabaseAdmin
        .from("email_outbox")
        .insert(insertPayload)
        .select("id, status")
        .single());
    }


    if (!error && data) {
      return { id: data.id as string, duplicate: false, alreadySent: false };
    }

    if (error && (error.code === "23505" || /duplicate/i.test(error.message || ""))) {
      const existing = await supabaseAdmin
        .from("email_outbox")
        .select("id, status")
        .eq("idempotency_key", input.idempotencyKey)
        .maybeSingle();
      const status = (existing.data?.status || "") as EmailDeliveryStatus;
      return {
        id: (existing.data?.id as string) || "",
        duplicate: true,
        alreadySent: status === "sent",
      };
    }

    emailLog("warn", "outbox_insert_failed", {
      message: error?.message?.slice(0, 180),
      recipient: maskEmail(input.recipient),
    });
    return null;
  } catch (err) {
    emailLog("warn", "outbox_unavailable", {
      message: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

export async function claimOutbox(input: OutboxInsert) {
  return insertOutbox(input, "processing");
}

export async function queueOutbox(input: OutboxInsert) {
  const result = await insertOutbox(input, "queued");
  if (result && !result.duplicate && !result.alreadySent) {
    void import("@/lib/qstash/client")
      .then(async ({ isQStashPublishConfigured, publishJsonJob }) => {
        if (!isQStashPublishConfigured()) return;
        await publishJsonJob("/api/jobs/email-outbox", { outboxId: result.id }, {
          deduplicationId: `email-outbox-${result.id}`,
        });
      })
      .catch(() => {
        emailLog("warn", "qstash_email_dispatch_failed", { outbox_id: result.id });
      });
  }
  return result;
}

export async function markOutboxSent(
  id: string,
  providerMessageId?: string,
  fallbackUsed = false
): Promise<void> {
  if (!isSupabaseLive() || !id) return;
  await supabaseAdmin
    .from("email_outbox")
    .update({
      status: "sent",
      provider_message_id: providerMessageId || null,
      sent_at: new Date().toISOString(),
      last_error: null,
      last_error_category: null,
      fallback_used: fallbackUsed,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
}

export async function markOutboxSimulated(
  id: string,
  providerMessageId?: string
): Promise<void> {
  if (!isSupabaseLive() || !id) return;
  await supabaseAdmin
    .from("email_outbox")
    .update({
      status: "simulated",
      provider_message_id: providerMessageId || "simulated-dry-run",
      sent_at: null,
      last_error: "Dry run simulated — no external transmission",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
}

export async function markOutboxFailure(
  id: string,
  attempt: number,
  classified: { category: EmailErrorCategory; retryable: boolean; message: string }
): Promise<EmailDeliveryStatus> {
  if (!isSupabaseLive() || !id) return classified.retryable ? "retrying" : "failed";
  const retry = classified.retryable && !isExhausted(attempt);
  const status: EmailDeliveryStatus = retry
    ? "retrying"
    : classified.retryable
      ? "dead_letter"
      : "failed";
  await supabaseAdmin
    .from("email_outbox")
    .update({
      status,
      attempt_count: attempt,
      last_error: classified.message.slice(0, 400),
      last_error_category: classified.category,
      next_attempt_at: retry ? nextAttemptAt(attempt, Date.now(), edgeRetryJitterMs()).toISOString() : null,
      failed_at: retry ? null : new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  return status;
}

export async function recordAttempt(params: {
  outboxId?: string;
  attempt: number;
  status: string;
  providerMessageId?: string;
  errorCode?: string;
  errorMessage?: string;
}): Promise<void> {
  if (!isSupabaseLive() || !params.outboxId) return;
  try {
    await supabaseAdmin.from("email_attempts").insert({
      email_event_id: params.outboxId,
      attempt_number: params.attempt,
      provider: "zoho-smtp",
      status: params.status,
      provider_message_id: params.providerMessageId || null,
      error_code: params.errorCode || null,
      error_message: params.errorMessage ? params.errorMessage.slice(0, 400) : null,
    });
  } catch {
    /* non-fatal */
  }
}

export async function loadDueOutbox(limit = 10): Promise<OutboxRow[]> {
  if (!isSupabaseLive()) return [];
  const { data, error } = await supabaseAdmin
    .from("email_outbox")
    .select(
      "id, status, attempt_count, idempotency_key, recipient, sender, reply_to, subject, html, text, category, event_type, provider_message_id, attachment_refs, template_data"
    )
    .in("status", ["pending", "queued", "retrying"])
    .lte("next_attempt_at", new Date().toISOString())
    .order("next_attempt_at", { ascending: true })
    .limit(limit);
  if (error || !data) return [];
  return data as OutboxRow[];
}

export async function claimDueRow(id: string, expectedStatus: string): Promise<boolean> {
  if (!isSupabaseLive()) return false;
  const { data, error } = await supabaseAdmin
    .from("email_outbox")
    .update({ status: "processing", updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", expectedStatus)
    .select("id")
    .maybeSingle();
  return !error && Boolean(data);
}

export async function enqueueTransactionalEmail(params: {
  eventType: string;
  recipient: string;
  sender?: string;
  replyTo?: string;
  subject: string;
  idempotencyKey: string;
  templateKey?: string;
  category?: EmailCategory;
  templateData?: Record<string, unknown>;
  attachmentRefs?: AttachmentRef[];
  html?: string;
  text?: string;
  correlationId?: string;
}): Promise<{ id: string; duplicate: boolean; alreadySent: boolean }> {
  const category: EmailCategory = params.category || "transactional";
  const sender = params.sender || "no-reply@logicintelligencetechnologies.in";

  let html = params.html;
  let text = params.text;

  if (!html) {
    const rendered = await renderOperationalNoticeEmail({
      title: params.subject,
      text: params.text || (params.templateData
        ? `${params.subject}\n\n${JSON.stringify(params.templateData, null, 2)}`
        : params.subject),
      design: "notification",
    });
    html = rendered.html;
    text = text || rendered.text;
  }

  const res = await queueOutbox({
    eventType: params.eventType,
    templateKey: params.templateKey,
    category,
    recipient: params.recipient,
    sender,
    replyTo: params.replyTo,
    subject: params.subject,
    html,
    text,
    idempotencyKey: params.idempotencyKey,
    correlationId: params.correlationId,
    attachmentRefs: params.attachmentRefs,
    templateData: params.templateData,
  });

  if (!res) {
    throw new Error(`Failed to enqueue email for ${params.recipient}`);
  }

  return res;
}

export const OUTBOX_RECOVERY_BATCH = 25;

/** Claim up to N retryable queued rows cleanly to avoid thundering-herd second outages after recovery. */
export async function claimOutboxRecoveryBatch(limit = OUTBOX_RECOVERY_BATCH): Promise<OutboxRow[]> {
  if (!isSupabaseLive()) return [];
  const safeLimit = Math.max(1, Math.min(limit, OUTBOX_RECOVERY_BATCH));
  try {
    const { data, error } = await supabaseAdmin
      .from("email_outbox")
      .select("id, status, attempt_count, idempotency_key, recipient, sender, reply_to, subject, html, text, category, event_type, provider_message_id, attachment_refs, template_data")
      .in("status", ["queued", "retrying"])
      .lte("next_attempt_at", new Date().toISOString())
      .order("created_at", { ascending: true })
      .limit(safeLimit);
    if (error || !data) return [];
    return data as OutboxRow[];
  } catch {
    return [];
  }
}

export async function getOutboxQueueMetrics(): Promise<{
  pendingCount: number;
  oldestPendingAgeSec: number;
}> {
  if (!isSupabaseLive()) return { pendingCount: 0, oldestPendingAgeSec: 0 };
  try {
    const [{ count }, { data: oldest }] = await Promise.all([
      supabaseAdmin
        .from("email_outbox")
        .select("id", { count: "exact", head: true })
        .in("status", ["queued", "retrying", "processing"]),
      supabaseAdmin
        .from("email_outbox")
        .select("created_at")
        .in("status", ["queued", "retrying", "processing"])
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle(),
    ]);
    const oldestMs = oldest?.created_at ? new Date(String(oldest.created_at)).getTime() : 0;
    const oldestPendingAgeSec = oldestMs > 0 ? Math.max(0, Math.floor((Date.now() - oldestMs) / 1000)) : 0;
    return { pendingCount: count ?? 0, oldestPendingAgeSec };
  } catch {
    return { pendingCount: 0, oldestPendingAgeSec: 0 };
  }
}

export async function purgeExpiredOutboxRows(): Promise<number> {
  if (!isSupabaseLive()) return 0;
  try {
    const cutoff = new Date(Date.now() - 30 * 86400_000).toISOString();
    const { data } = await supabaseAdmin
      .from("email_outbox")
      .delete()
      .eq("status", "sent")
      .lt("created_at", cutoff)
      .select("id");
    return data?.length ?? 0;
  } catch {
    return 0;
  }
}

export { EMAIL_MAX_ATTEMPTS };
