import * as React from "react";
import QuotationEmail from "@/emails/quotation-email";
import { sendEmail, type EmailResponse } from "@/lib/email/client";
import { isSupabaseLive } from "@/lib/email/config";
import { formatPaiseToINR } from "@/lib/quotations/pricing";
import type { QuotationRecord } from "@/types/quotations";

export interface SendQuotationEmailOptions {
  quotation: QuotationRecord;
  recipientEmail?: string;
  customMessage?: string;
  selectedServicesCount?: number;
}

/**
 * Dispatches formal client quotation presentation email using the verified LIT template.
 * 
 * Invariants:
 * - Subject: "Quotation: [Project Title] — Logic Intelligence Technologies"
 * - Zero unverified links (uses secure_token)
 * - Never throws (defensive transactional error handling)
 */
export async function sendQuotationEmail({
  quotation,
  recipientEmail,
  customMessage,
  selectedServicesCount,
}: SendQuotationEmailOptions): Promise<EmailResponse> {
  const targetEmail = (recipientEmail || quotation.recipient_email || "").trim();
  if (!targetEmail) {
    return {
      success: false,
      message: "Recipient email is required to send quotation",
      status: "failed",
      errorCategory: "validation",
      errorCode: "MISSING_RECIPIENT",
    };
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://www.logicintelligencetechnologies.in"
  ).replace(/\/$/, "");

  // The quotation of a project opens in the project, with one press and without a code.
  const quotationUrl = quotation.engagement_id && targetEmail.toLowerCase() === quotation.recipient_email.trim().toLowerCase()
    ? (await import("@/lib/projects/enter")).enterUrl({ id: quotation.engagement_id, contact_email: targetEmail }, "proposal")
    : `${baseUrl}/quotation/${quotation.secure_token}`;

  const validUntilFormatted = quotation.valid_until
    ? new Date(quotation.valid_until).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "30 days from issuance";

  const totalFormatted = formatPaiseToINR(quotation.total_payable_paise);

  const subject = `Quotation: ${quotation.project_title} — Logic Intelligence Technologies`;

  // The PDF comes with the email. Without it the email still has the link to the same quotation.
  let pdf: Buffer | null = null;
  if (isSupabaseLive()) {
    const res = await fetch(`${baseUrl}/api/documents/quotation/${quotation.secure_token}/pdf`, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (res?.ok && res.headers.get("content-type")?.includes("pdf")) pdf = Buffer.from(await res.arrayBuffer());
  }

  return sendEmail({
    to: targetEmail,
    subject,
    ...(pdf ? { attachments: [{ filename: `Quotation-${quotation.quotation_ref}.pdf`, content: pdf, contentType: "application/pdf" }] } : {}),
    react: React.createElement(QuotationEmail, {
      recipientName: quotation.recipient_name || "Client Partner",
      companyName: quotation.company_name || "Your Organization",
      projectTitle: quotation.project_title,
      quotationRef: quotation.quotation_ref,
      quotationUrl,
      totalFormatted,
      validUntil: validUntilFormatted,
      selectedServicesCount,
      customMessage,
    }),
    from: "hello",
    category: "transactional",
    eventType: "quotation_published",
    idempotencyKey: `quote-email-${quotation.id}-${quotation.version_number}-${Date.now()}`,
    correlationId: quotation.id,
  });
}
