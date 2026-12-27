import "server-only";
import * as React from "react";
import { render } from "@react-email/components";
import { COMPANY } from "@/config/company";
import {
  getSmtpTransporter,
  getSmtpFromAddress,
  isSmtpConfigured,
  resolveSender,
  hasSenderCredentials,
} from "./smtp";
import {
  parseRecipientList,
  sanitizeSubject,
  containsHeaderInjection,
  isValidEmail,
  normalizeEmail,
} from "./validation";
import { classifyEmailError } from "./errors";
import {
  isEmailDryRun,
  isPreviewEmailIsolation,
  isAllowedPreviewRecipient,
  SEND_MAIL_TIMEOUT_MS,
} from "./config";
import { defaultReplyTo } from "./recipients";
import { isSuppressed } from "./suppression";
import {
  claimOutbox,
  queueOutbox,
  markOutboxFailure,
  markOutboxSent,
  recordAttempt,
} from "./outbox";
import { keepFiles } from "./attachments";
import { finishEmail } from "./finish-email";
import { buildOneClickUnsubscribeUrl } from "./unsubscribe";
import { emailLog, maskEmail } from "./logger";
import type {
  AttachmentRef,
  EmailAttachment,
  EmailCategory,
  EmailDeliveryStatus,
  EmailResponse,
  SenderKey,
} from "./types";

export type { EmailResponse, EmailAttachment, AttachmentRef };

interface SendEmailOptions {
  to: string | string[];
  /** Hidden copies. Kept on the outbox row so retries include them. */
  bcc?: string | string[];
  subject: string;
  /** The template. Not needed together with `prebuilt`. */
  react?: React.ReactElement;
  replyTo?: string;
  from: keyof typeof COMPANY.emails | string;
  attachments?: EmailAttachment[];
  attachmentRefs?: AttachmentRef[];
  /** Other readers whom everybody sees. */
  cc?: string | string[];
  category?: EmailCategory;
  idempotencyKey?: string;
  eventType?: string;
  templateKey?: string;
  correlationId?: string;
  allowFallbackSender?: boolean;
  listUnsubscribeEmail?: string;
  /** Finished HTML and text for mails that are edited by hand in Admin. `react` is then not rendered. */
  prebuilt?: { html: string; text: string };
}

function getSenderKeyFromEmail(email: string): SenderKey {
  const normalized = email
    .toLowerCase()
    .replace(/.*</, "")
    .replace(/>.*/, "")
    .trim();
  if (normalized.includes("no-reply") || normalized.includes("noreply")) {
    return "noReply";
  }
  return "hello";
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${ms}ms`)),
      ms
    );
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function safeReplyTo(value: string | undefined): string | undefined {
  if (!value) return undefined;
  if (containsHeaderInjection(value)) return undefined;
  const cleaned = value.replace(/.*</, "").replace(/>.*/, "").trim();
  if (cleaned.includes("@")) {
    return isValidEmail(cleaned) ? normalizeEmail(cleaned) : undefined;
  }
  if (cleaned in COMPANY.emails) {
    return COMPANY.emails[cleaned as SenderKey];
  }
  return undefined;
}

/** Admin-facing error without secrets (passwords, tokens). */
function adminSafeEmailError(
  classified: ReturnType<typeof classifyEmailError>
): string {
  if (classified.category === "configuration") {
    if (
      /535|eauth|authentication|invalid login/i.test(
        classified.message + classified.code
      )
    ) {
      return "SMTP authentication failed (535). Verify SMTP_USER / SMTP_PASS (Zoho app password) in Vercel env.";
    }
    if (/smtp config missing|not configured/i.test(classified.message)) {
      return "SMTP not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS (and optional SMTP_PORT) in production env.";
    }
    return `Email configuration error: ${classified.message.slice(0, 160)}`;
  }
  if (classified.category === "validation") {
    return `Email validation error: ${classified.message.slice(0, 160)}`;
  }
  if (classified.category === "permanent") {
    return `Permanent delivery failure: ${classified.message.slice(0, 160)}`;
  }
  return `Email delivery failed (${classified.category}): ${classified.message.slice(0, 160)}`;
}

/**
 * Canonical transactional/marketing sender.
 * Never throws. Lead-producing callers must persist business records first.
 */
export async function sendEmail({
  to,
  cc,
  bcc,
  subject,
  react,
  replyTo,
  from,
  attachments,
  attachmentRefs,
  category = "transactional",
  idempotencyKey,
  eventType = "transactional",
  templateKey,
  correlationId,
  allowFallbackSender = true,
  listUnsubscribeEmail,
  prebuilt,
}: SendEmailOptions): Promise<EmailResponse> {
  const recipients = parseRecipientList(to);
  const ccRecipients = cc ? parseRecipientList(cc).filter((c) => !recipients.includes(c)) : [];
  const bccRecipients = bcc ? parseRecipientList(bcc).filter((b) => !recipients.includes(b) && !ccRecipients.includes(b)) : [];
  if (!recipients.length) {
    return {
      success: false,
      message: "No valid recipients",
      status: "failed",
      errorCategory: "validation",
      errorCode: "NO_RECIPIENTS",
    };
  }

  const safeSubject = sanitizeSubject(subject);
  const requested: SenderKey =
    typeof from === "string" && from.includes("@")
      ? getSenderKeyFromEmail(from)
      : (from as SenderKey);
  const resolvedReplyTo = safeReplyTo(replyTo) || defaultReplyTo();

  if (isPreviewEmailIsolation()) {
    const allowed = recipients.filter(isAllowedPreviewRecipient);
    if (!allowed.length) {
      emailLog("info", "preview_blocked", {
        subject: safeSubject,
        recipients: recipients.map(maskEmail),
      });
      return {
        success: true,
        message: "Preview isolation: delivery skipped",
        status: "skipped",
        skipped: true,
      };
    }
    recipients.splice(0, recipients.length, ...allowed);
  }

  if (category === "marketing") {
    const kept: string[] = [];
    for (const recipient of recipients) {
      if (await isSuppressed(recipient, "marketing")) {
        emailLog("info", "suppressed", {
          recipient: maskEmail(recipient),
          subject: safeSubject,
        });
        continue;
      }
      kept.push(recipient);
    }
    if (!kept.length) {
      return {
        success: true,
        message: "This address asked for no more emails",
        status: "suppressed",
        skipped: true,
      };
    }
    recipients.splice(0, recipients.length, ...kept);
  }

  if (
    !isSmtpConfigured(requested) &&
    !isSmtpConfigured("noReply") &&
    !isEmailDryRun()
  ) {
    emailLog("error", "smtp_unconfigured", { subject: safeSubject });
    return {
      success: false,
      message:
        "SMTP not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS in production env.",
      status: "failed",
      errorCategory: "configuration",
      errorCode: "SMTP_UNCONFIGURED",
    };
  }

  const primary = hasSenderCredentials(requested)
    ? requested
    : resolveSender(requested);
  const unsubRecipient = listUnsubscribeEmail || recipients[0];
  const listUnsub =
    category === "marketing" && unsubRecipient
      ? buildOneClickUnsubscribeUrl(unsubRecipient)
      : undefined;

  let html = "";
  let text = "";
  try {
    if (!prebuilt && !react) throw new Error("The email has no content");
    html = finishEmail(prebuilt?.html ?? (await render(react!)));
    text = prebuilt?.text ?? (await render(react!, { plainText: true }));
  } catch (renderErr) {
    const classified = classifyEmailError(renderErr);
    return {
      success: false,
      message: adminSafeEmailError(classified),
      status: "failed",
      errorCategory: classified.category,
      errorCode: classified.code,
    };
  }

  const outboxInput = {
    eventType,
    templateKey,
    category,
    recipient: recipients.join(","),
    sender: primary,
    replyTo: resolvedReplyTo,
    subject: safeSubject,
    html,
    text,
    idempotencyKey:
      idempotencyKey ||
      `send_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    correlationId,
    attachmentRefs,
    templateData: ccRecipients.length || bccRecipients.length ? { ...(ccRecipients.length ? { cc: ccRecipients } : {}), ...(bccRecipients.length ? { bcc: bccRecipients } : {}) } : undefined,
  };
  const { isQStashPublishConfigured } = await import("@/lib/qstash/client");
  if (isQStashPublishConfigured() && !attachments?.length) {
    const queued = await queueOutbox(outboxInput);
    if (!queued) {
      return {
        success: false,
        message: "Email could not be added to the delivery queue",
        status: "failed",
        errorCategory: "configuration",
        errorCode: "OUTBOX_UNAVAILABLE",
      };
    }
    return {
      success: true,
      message: queued.alreadySent ? "Already sent (idempotent)" : "Email queued for delivery",
      status: queued.alreadySent ? "sent" : "queued",
      outboxId: queued.id,
      skipped: queued.duplicate || undefined,
    };
  }
  const outbox = await claimOutbox(outboxInput);

  if (outbox?.duplicate && outbox.alreadySent) {
    return {
      success: true,
      message: "Already sent (idempotent)",
      status: "sent",
      outboxId: outbox.id,
      skipped: true,
    };
  }
  if (outbox?.duplicate && !outbox.alreadySent) {
    return {
      success: true,
      message: "Delivery already in progress",
      status: "queued",
      outboxId: outbox.id,
      skipped: true,
    };
  }

  if (isEmailDryRun()) {
    emailLog("info", "dry_run", {
      subject: safeSubject,
      recipients: recipients.map(maskEmail),
      from: primary,
    });
    const { markOutboxSimulated } = await import("./outbox");
    if (outbox?.id) await markOutboxSimulated(outbox.id, "dry-run");
    return {
      success: true,
      message: "Dry run: email simulated (not sent)",
      status: "simulated",
      outboxId: outbox?.id,
      skipped: true,
    };
  }

  const attempt = async (sender: SenderKey): Promise<{ messageId: string }> => {
    const transporter = getSmtpTransporter(sender);
    const fromAddress = getSmtpFromAddress(sender);
    const info = await withTimeout(
      transporter.sendMail({
        from: fromAddress,
        to: recipients,
        cc: ccRecipients.length ? ccRecipients : undefined,
        bcc: bccRecipients.length ? bccRecipients : undefined,
        subject: safeSubject,
        html,
        text,
        replyTo: resolvedReplyTo,
        attachments: attachments?.map((a) => ({
          filename: a.filename,
          content: a.content,
          path: a.path,
          contentType: a.contentType,
        })),
        headers: listUnsub
          ? {
              "List-Unsubscribe": `<${listUnsub}>`,
              "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
            }
          : undefined,
      }),
      SEND_MAIL_TIMEOUT_MS,
      "smtp.sendMail"
    );
    return { messageId: (info as { messageId?: string }).messageId ?? "" };
  };


  /** Before another try the PDF files are kept with the row. When that is not possible, there is no other try: it would arrive without its file. */
  const failed = async (id: string, count: number, why: ReturnType<typeof classifyEmailError>): Promise<EmailDeliveryStatus> => {
    const pdfs = (attachments ?? []).filter((a) => a.contentType === "application/pdf" || a.filename.toLowerCase().endsWith(".pdf"));
    const safe = !why.retryable || !pdfs.length || attachmentRefs?.length || (await keepFiles(id, pdfs));
    return markOutboxFailure(id, count, safe ? why : { ...why, retryable: false, message: `${why.message} (not tried again: the file could not be kept)` });
  };

  try {
    try {
      const result = await attempt(primary);
      await recordAttempt({
        outboxId: outbox?.id,
        attempt: 1,
        status: "sent",
        providerMessageId: result.messageId,
      });
      if (outbox?.id) await markOutboxSent(outbox.id, result.messageId);
      return {
        success: true,
        message: `Email sent: ${result.messageId}`,
        status: "sent",
        messageId: result.messageId,
        outboxId: outbox?.id,
      };
    } catch (primaryErr) {
      const classified = classifyEmailError(primaryErr);
      emailLog("error", "primary_send_failed", {
        sender: primary,
        err: classified.message,
        code: classified.code,
        retryable: classified.retryable,
        subject: safeSubject,
        recipients: recipients.map(maskEmail),
      });

      const fallbackSender: SenderKey = primary === "noReply" ? "hello" : "noReply";
      const canFallback =
        allowFallbackSender &&
        fallbackSender !== primary &&
        hasSenderCredentials(fallbackSender);

      if (canFallback) {
        try {
          const result = await attempt(fallbackSender);
          await recordAttempt({
            outboxId: outbox?.id,
            attempt: 2,
            status: "sent",
            providerMessageId: result.messageId,
          });
          if (outbox?.id)
            await markOutboxSent(outbox.id, result.messageId, true);
          emailLog("warn", "fallback_sender_used", {
            primary,
            subject: safeSubject,
          });
          return {
            success: true,
            message: `Email sent via fallback: ${result.messageId}`,
            status: "sent",
            messageId: result.messageId,
            outboxId: outbox?.id,
            fallbackUsed: true,
          };
        } catch (fallbackErr) {
          const fb = classifyEmailError(fallbackErr);
          const status: EmailDeliveryStatus = outbox?.id
            ? await failed(outbox.id, 2, fb)
            : fb.retryable
              ? "retrying"
              : "failed";
          await recordAttempt({
            outboxId: outbox?.id,
            attempt: 2,
            status: "failed",
            errorCode: fb.code,
            errorMessage: fb.message,
          });
          return {
            success: false,
            message: adminSafeEmailError(fb),
            status,
            outboxId: outbox?.id,
            errorCategory: fb.category,
            errorCode: fb.code,
          };
        }
      }

      const status: EmailDeliveryStatus = outbox?.id
        ? await failed(outbox.id, 1, classified)
        : classified.retryable
          ? "retrying"
          : "failed";
      await recordAttempt({
        outboxId: outbox?.id,
        attempt: 1,
        status: "failed",
        errorCode: classified.code,
        errorMessage: classified.message,
      });
      return {
        success: false,
        message: adminSafeEmailError(classified),
        status,
        outboxId: outbox?.id,
        errorCategory: classified.category,
        errorCode: classified.code,
      };
    }
  } catch (error: unknown) {
    const classified = classifyEmailError(error);
    emailLog("error", "delivery_failed", {
      type: error instanceof Error ? error.name : "UnknownEmailError",
      message: classified.message,
      code: classified.code,
      sender: primary,
      recipients: recipients.map(maskEmail),
      subject: safeSubject,
    });
    if (outbox?.id) await markOutboxFailure(outbox.id, 1, classified);
    return {
      success: false,
      message: adminSafeEmailError(classified),
      status: classified.retryable ? "retrying" : "failed",
      outboxId: outbox?.id,
      errorCategory: classified.category,
      errorCode: classified.code,
    };
  }
}
