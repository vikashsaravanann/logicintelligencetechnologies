import { supabaseAdmin } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as React from "react";
import { getStaffSession } from "@/lib/auth/session";
import { createDigitalAgreement, listDigitalAgreements, listDigitalAgreementsForStaff } from "@/lib/agreements/db";
import { agreementFile } from "@/lib/agreements/agreement-file";
import { recordFailure } from "@/lib/ops/failure";
import { sendEmail } from "@/lib/email/send-email";
import DigitalAgreementDispatchEmail from "../../../../emails/digital-agreement-dispatch-email";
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
  bccEmails: z.array(z.string().email().max(254)).max(5).optional(),
});

export async function GET() {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!["super_admin", "admin", "operations"].includes(session.role)) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  const agreements =
    session.role === "super_admin" ? await listDigitalAgreements(150) : await listDigitalAgreementsForStaff(session.userId, 150);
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
      bccEmails: d.bccEmails,
    });

    if (!created.ok) {
      return NextResponse.json({ error: created.error }, { status: 500 });
    }

    const rec = created.record;
    const signPath = `/agreement/${rec.secure_token}`;
    const fullUrl = `${COMPANY.websiteUrl.replace(/\/$/, "")}${signPath}`;

    let emailed = false;
    if (d.sendEmailNotification !== false) {
      const sent = await sendEmail({
        to: rec.recipient_email,
        bcc: rec.bcc_emails && rec.bcc_emails.length ? rec.bcc_emails : undefined,
        from: "noReply",
        replyTo: COMPANY.email,
        subject: `Digital Agreement Ready for Signature: ${rec.title} (${rec.reference_code})`,
        category: "transactional",
        eventType: "digital-agreement-dispatch",
        templateKey: "digital-agreement-dispatch-email",
        idempotencyKey: `agreement:${rec.id}:dispatch`,
        attachments: await agreementFile(rec).then((file) => [file], async (error) => { await recordFailure("agreement PDF", error); return undefined; }),
        react: React.createElement(DigitalAgreementDispatchEmail, {
          recipientName: rec.recipient_name,
          agreementTitle: rec.title,
          referenceCode: rec.reference_code,
          recipientRole: rec.recipient_role,
          recipientOrg: rec.recipient_org || COMPANY.legalName,
          effectiveDate: rec.effective_date,
          compensationOrFee: rec.compensation_or_fee,
          signUrl: fullUrl,
        }),
      }).catch(async (error) => { await recordFailure("agreement email", error); return { success: false }; });
      emailed = sent.success;
    }

    // An agreement made from a job application accepts it: the applicant sees this on the page of the role.
    if (d.sourceLeadId && z.string().uuid().safeParse(d.sourceLeadId).success) {
      const now = new Date().toISOString();
      const { error } = await supabaseAdmin.from("contact_leads").update({ pipeline_stage: "accepted", last_replied_at: now, last_contacted_at: now, updated_at: now }).eq("id", d.sourceLeadId).eq("source", "careers");
      if (error) await recordFailure("job application accepted", error);
    }

    return NextResponse.json({ ok: true, agreement: rec, signUrl: fullUrl, emailed }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create agreement." },
      { status: 500 }
    );
  }
}
