import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as React from "react";
import { getStaffSession } from "@/lib/auth/session";
import { createDigitalAgreement, listDigitalAgreements } from "@/lib/agreements/db";
import { sendEmail } from "@/lib/email/send-email";
import OperationalNoticeEmail from "../../../../emails/operational-notice-email";
import { COMPANY } from "@/config/company";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  agreementType: z.string().min(2).max(80),
  recipientName: z.string().min(2).max(120),
  recipientEmail: z.string().email().max(254),
  recipientPhone: z.string().max(40).optional(),
  recipientOrg: z.string().max(160).optional(),
  recipientRole: z.string().max(120).optional(),
  effectiveDate: z.string().max(40).optional(),
  compensationOrFee: z.string().max(240).optional(),
  customTerms: z.string().max(8000).optional(),
  sourceLeadId: z.string().max(120).optional(),
  sendEmailNotification: z.boolean().optional(),
});

export async function GET() {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!["super_admin", "admin", "operations"].includes(session.role)) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  const agreements = await listDigitalAgreements(150);
  return NextResponse.json({ ok: true, agreements });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getStaffSession();
    if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    if (!["super_admin", "admin", "operations"].includes(session.role)) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid agreement input" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const created = await createDigitalAgreement({
      agreementType: d.agreementType,
      recipientName: d.recipientName,
      recipientEmail: d.recipientEmail,
      recipientPhone: d.recipientPhone,
      recipientOrg: d.recipientOrg,
      recipientRole: d.recipientRole,
      effectiveDate: d.effectiveDate,
      compensationOrFee: d.compensationOrFee,
      customTerms: d.customTerms,
      sourceLeadId: d.sourceLeadId,
      createdBy: session.email ?? undefined,
    });

    if (!created.ok) {
      return NextResponse.json({ error: created.error }, { status: 500 });
    }

    const rec = created.record;
    const signPath = `/agreement/${rec.secure_token}`;
    const fullUrl = `${COMPANY.websiteUrl.replace(/\/$/, "")}${signPath}`;

    if (d.sendEmailNotification !== false) {
      await sendEmail({
        to: rec.recipient_email,
        from: "noReply",
        replyTo: COMPANY.email,
        subject: `Digital Agreement Ready for Signature: ${rec.title} (${rec.reference_code})`,
        category: "transactional",
        eventType: "digital-agreement-dispatch",
        templateKey: "operational-notice-email",
        idempotencyKey: `agreement:${rec.id}:dispatch`,
        react: React.createElement(OperationalNoticeEmail, {
          title: `${rec.title} — Ready for Review`,
          preview: `Please review and digitally sign ${rec.reference_code} from ${COMPANY.legalName}.`,
          text: [
            `Hi ${rec.recipient_name},`,
            "",
            `${COMPANY.legalName} has prepared your digital agreement (${rec.title}, Reference: ${rec.reference_code}) for your review and electronic execution.`,
            "",
            `Role / Capacity: ${rec.recipient_role}`,
            `Effective Date: ${rec.effective_date}`,
            `Schedule: ${rec.compensation_or_fee}`,
            "",
            `Open and sign securely here: ${fullUrl}`,
          ].join("\n"),
          actionUrl: signPath,
          actionLabel: "Review & Sign Digital Agreement",
        }),
      }).catch((err) => console.error("[api/agreements] dispatch email error:", err));
    }

    return NextResponse.json({ ok: true, agreement: rec, signUrl: fullUrl }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create agreement." },
      { status: 500 }
    );
  }
}
