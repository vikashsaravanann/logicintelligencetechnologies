import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as React from "react";
import { getDigitalAgreementByToken, markDigitalAgreementSigned } from "@/lib/agreements/db";
import { getExtendedAgreement } from "@/lib/agreements/extended-catalog";
import { computeAgreementSha256Hex } from "@/lib/agreements/tamper-hash";
import { sendEmail } from "@/lib/email/send-email";
import { getLeadNotificationRecipients } from "@/lib/email/recipients";
import OperationalNoticeEmail from "@/emails/operational-notice-email";
import { COMPANY } from "@/config/company";
import { clientIp } from "@/lib/ai/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const signSchema = z.object({
  signedName: z.string().min(2).max(120),
  signedRole: z.string().min(2).max(120),
  signedOrg: z.string().min(1).max(160),
  consentCaptured: z.literal(true),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const existing = await getDigitalAgreementByToken(token);
    if (!existing) {
      return NextResponse.json({ error: "Agreement not found or expired." }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = signSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide your full legal name, role, and confirm electronic consent." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const def = getExtendedAgreement(existing.agreement_type);
    const clauses = def
      ? def.roleSpecificClauses({
          referenceCode: existing.reference_code,
          recipientName: existing.recipient_name,
          recipientEmail: existing.recipient_email,
          recipientOrg: existing.recipient_org,
          recipientRole: existing.recipient_role,
          effectiveDate: existing.effective_date,
          compensationOrFee: existing.compensation_or_fee,
          customTerms: existing.custom_terms,
        })
      : [];

    const signedAtUtc = new Date().toISOString();
    const sha256Hash = await computeAgreementSha256Hex({
      referenceCode: existing.reference_code,
      agreementType: existing.agreement_type,
      effectiveDate: existing.effective_date || signedAtUtc.slice(0, 10),
      recipientEmail: existing.recipient_email,
      clauses: clauses.map((c, idx) => ({
        id: c.id || `clause-${idx + 1}`,
        number: c.number,
        title: c.title,
        body: c.body,
      })),
    });

    const ip = clientIp(req);
    const ua = req.headers.get("user-agent") || "unknown";

    const updated = await markDigitalAgreementSigned({
      token,
      signedName: d.signedName,
      signedRole: d.signedRole,
      signedOrg: d.signedOrg,
      signedAtUtc,
      sha256Hash,
      ip,
      userAgent: ua,
    });

    if (!updated.ok) {
      return NextResponse.json({ error: updated.error }, { status: 500 });
    }

    const rec = updated.record;
    const signPath = `/agreement/${rec.secure_token}`;

    // Notify Founder / Admin immediately
    await sendEmail({
      to: getLeadNotificationRecipients(),
      from: "noReply",
      replyTo: rec.recipient_email,
      subject: `SIGNED: ${rec.title} — ${rec.signed_name} (${rec.reference_code})`,
      category: "transactional",
      eventType: "digital-agreement-signed-internal",
      templateKey: "operational-notice-email",
      idempotencyKey: `agreement:${rec.id}:signed:internal`,
      react: React.createElement(OperationalNoticeEmail, {
        title: `Digital Agreement Executed — ${rec.reference_code}`,
        preview: `${rec.signed_name} has digitally signed ${rec.title}.`,
        text: [
          `${rec.signed_name} (${rec.recipient_email}) has digitally signed ${rec.title}.`,
          "",
          `Reference: ${rec.reference_code}`,
          `Role / Org: ${rec.signed_role} — ${rec.signed_org}`,
          `Signed At (UTC): ${rec.signed_at_utc}`,
          `SHA-256 Digest: ${rec.sha256_hash}`,
          "",
          "You can review the signed agreement and contact the counterparty directly.",
        ].join("\n"),
        actionUrl: "/staff/agreements",
        actionLabel: "View in Agreements Studio",
      }),
    }).catch((err) => console.error("[api/agreements/sign] internal email error:", err));

    // Confirm to Signer
    await sendEmail({
      to: rec.recipient_email,
      from: "noReply",
      replyTo: COMPANY.email,
      subject: `Confirmation: Signed ${rec.title} (${rec.reference_code})`,
      category: "transactional",
      eventType: "digital-agreement-signed-confirmation",
      templateKey: "operational-notice-email",
      idempotencyKey: `agreement:${rec.id}:signed:external`,
      react: React.createElement(OperationalNoticeEmail, {
        title: `Execution Confirmed — ${rec.reference_code}`,
        preview: `Your electronic signature on ${rec.title} has been sealed with SHA-256.`,
        text: [
          `Hi ${rec.signed_name},`,
          "",
          `Your electronic signature on ${rec.title} (${rec.reference_code}) with ${COMPANY.legalName} is confirmed and sealed.`,
          "",
          `Signed At (UTC): ${rec.signed_at_utc}`,
          `SHA-256 Verification Hash: ${rec.sha256_hash}`,
          "",
          "You can revisit or print your executed copy anytime using the button below.",
        ].join("\n"),
        actionUrl: signPath,
        actionLabel: "View Executed Agreement",
      }),
    }).catch((err) => console.error("[api/agreements/sign] external email error:", err));

    return NextResponse.json({ ok: true, agreement: rec });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to sign agreement." },
      { status: 500 }
    );
  }
}
