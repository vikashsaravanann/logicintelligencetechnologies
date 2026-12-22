import { limitByIp } from "@/lib/security/rate-limit-response";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as React from "react";
import { getDigitalAgreementByToken, markDigitalAgreementSigned } from "@/lib/agreements/db";
import { getExtendedAgreement } from "@/lib/agreements/extended-catalog";
import { computeAgreementSha256Hex } from "@/lib/agreements/tamper-hash";
import { sendEmail } from "@/lib/email/send-email";
import { getLeadNotificationRecipients } from "@/lib/email/recipients";
import DigitalAgreementSignedEmail from "@/emails/digital-agreement-signed-email";
import StaffWorkspaceInvitationEmail from "@/emails/staff-workspace-invitation-email";
import { COMPANY } from "@/config/company";
import { clientIp } from "@/lib/ai/rate-limit";
import { autoProvisionStaffWorkspaceForAgreement } from "@/lib/workspaces/role-provisioning";
import { createServerClient } from "@/lib/supabase/server";
import { clauseKey, missingClauseAcceptances, signerGate } from "@/lib/agreements/signing-gate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const signSchema = z.object({
  signedName: z.string().min(2).max(120),
  signedRole: z.string().min(2).max(120),
  signedOrg: z.string().min(1).max(160),
  consentCaptured: z.literal(true),
  acceptedClauseIds: z.array(z.string().max(80)).max(200),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const limited = await limitByIp(req, "agreement-sign", 10);
  if (limited) return limited;

  try {
    const { token } = await context.params;
    const existing = await getDigitalAgreementByToken(token);
    if (!existing) {
      return NextResponse.json({ error: "Agreement not found or expired." }, { status: 404 });
    }

    if (existing.status === "signed") {
      return NextResponse.json({ error: "This agreement has already been signed." }, { status: 409 });
    }

    // Only the recipient, signed in with the email the agreement was sent to, may sign.
    const supabase = await createServerClient();
    const { data: auth } = await supabase.auth.getUser();
    const gate = signerGate(auth.user?.email ?? null, existing.recipient_email);
    if (gate === "sign_in") {
      return NextResponse.json({ error: `Please sign in with ${existing.recipient_email} to sign this agreement.` }, { status: 401 });
    }
    if (gate === "wrong_account") {
      return NextResponse.json({ error: `This agreement was sent to ${existing.recipient_email}. Sign out and sign in with that email to sign it.` }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = signSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide your full legal name, role, accept each clause and confirm electronic consent." },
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

    const missing = missingClauseAcceptances(clauses.map((c, idx) => clauseKey(c, idx)), d.acceptedClauseIds);
    if (clauses.length === 0 || missing.length > 0) {
      return NextResponse.json(
        { error: `Please accept every clause before signing (${missing.length} not accepted yet).`, missingClauseIds: missing },
        { status: 400 },
      );
    }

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
      clauses,
      ip,
      userAgent: ua,
    });

    if (!updated.ok) {
      return NextResponse.json({ error: updated.error }, { status: 500 });
    }

    const rec = updated.record;
    const signPath = `/agreement/${rec.secure_token}`;

    // Auto-provision Staff Workspace for internal/executive/staff/contractor agreements
    const provisionResult = await autoProvisionStaffWorkspaceForAgreement(rec);

    const siteBase = COMPANY.websiteUrl.replace(/\/$/, "");
    const signedViewUrl = `${siteBase}${signPath}`;
    const adminAgreementsUrl = `${siteBase}/admin/agreements`;

    // Notify Founder / Admin immediately
    await sendEmail({
      to: getLeadNotificationRecipients(),
      from: "noReply",
      replyTo: rec.recipient_email,
      subject: `SIGNED: ${rec.title} — ${rec.signed_name} (${rec.reference_code})`,
      category: "transactional",
      eventType: "digital-agreement-signed-internal",
      templateKey: "digital-agreement-signed-email",
      idempotencyKey: `agreement:${rec.id}:signed:internal`,
      react: React.createElement(DigitalAgreementSignedEmail, {
        mode: "internal",
        agreementTitle: rec.title,
        referenceCode: rec.reference_code,
        signedName: rec.signed_name || rec.recipient_name,
        signedRole: rec.signed_role || rec.recipient_role,
        signedOrg: rec.signed_org || rec.recipient_org || COMPANY.legalName,
        recipientEmail: rec.recipient_email,
        signedAtUtc: rec.signed_at_utc || signedAtUtc,
        sha256Hash: rec.sha256_hash || sha256Hash,
        workspaceStatus: provisionResult.provisioned
          ? `Provisioned (${provisionResult.department} · ${provisionResult.systemRole})`
          : provisionResult.skippedReason || "Not applicable",
        actionUrl: adminAgreementsUrl,
      }),
    }).catch((err) => console.error("[api/agreements/sign] internal email error:", err));

    // Confirm to Signer
    await sendEmail({
      to: rec.recipient_email,
      bcc: rec.bcc_emails && rec.bcc_emails.length ? rec.bcc_emails : undefined,
      from: "noReply",
      replyTo: COMPANY.email,
      subject: `Confirmation: Signed ${rec.title} (${rec.reference_code})`,
      category: "transactional",
      eventType: "digital-agreement-signed-confirmation",
      templateKey: "digital-agreement-signed-email",
      idempotencyKey: `agreement:${rec.id}:signed:external`,
      react: React.createElement(DigitalAgreementSignedEmail, {
        mode: "signer",
        agreementTitle: rec.title,
        referenceCode: rec.reference_code,
        signedName: rec.signed_name || rec.recipient_name,
        signedRole: rec.signed_role || rec.recipient_role,
        signedOrg: rec.signed_org || rec.recipient_org || COMPANY.legalName,
        signedAtUtc: rec.signed_at_utc || signedAtUtc,
        sha256Hash: rec.sha256_hash || sha256Hash,
        actionUrl: signedViewUrl,
      }),
    }).catch((err) => console.error("[api/agreements/sign] external email error:", err));

    // Send Staff Workspace Welcome & Login Email when provisioned
    if (provisionResult.provisioned) {
      await sendEmail({
        to: rec.recipient_email,
        from: "noReply",
        replyTo: COMPANY.email,
        subject: `Your Staff Workspace is Ready — ${COMPANY.displayName}`,
        category: "transactional",
        eventType: "staff-workspace-auto-provisioned",
        templateKey: "staff-workspace-invitation",
        idempotencyKey: `agreement:${rec.id}:staff-workspace-ready`,
        react: React.createElement(StaffWorkspaceInvitationEmail, {
          recipientName: rec.signed_name || rec.recipient_name,
          recipientEmail: rec.recipient_email,
          jobTitle: rec.signed_role || rec.recipient_role,
          department: provisionResult.department || "Operations & Engineering",
          systemRole: provisionResult.systemRole || "developer",
          workspaceUrl: `${siteBase}/login?next=/staff/dashboard`,
          verificationUrl:
            provisionResult.loginSetupLink || `${siteBase}/login?next=/staff/dashboard`,
          workspaceUuid: provisionResult.workspaceId || rec.id,
        }),
      }).catch((err) => console.error("[api/agreements/sign] staff welcome email error:", err));
    }

    // Keep a record in the founder's Google Drive (if connected); job agreements go to Careers.
    const { archiveAgreement } = await import("@/lib/google/drive");
    await archiveAgreement(rec, provisionResult.provisioned ? "Careers" : "Agreements").catch(() => false);

    return NextResponse.json({
      ok: true,
      agreement: rec,
      staffWorkspaceProvisioned: provisionResult.provisioned,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to sign agreement." },
      { status: 500 }
    );
  }
}
