import "server-only";
import { agreementClauses } from "./agreement-clauses";
import type { DigitalAgreementRecord } from "./db";
import { getExtendedAgreement } from "./extended-catalog";
import { generateAgreementPdf } from "@/lib/pdf/agreement-pdf";

/** The agreement as a PDF file, for the download and for the emails. */
export async function agreementFile(record: DigitalAgreementRecord): Promise<{ filename: string; content: Buffer; contentType: "application/pdf" }> {
  const def = getExtendedAgreement(record.agreement_type);
  const signed = record.status === "signed" && record.signed_name && record.signed_at_utc && record.sha256_hash;
  const content = await generateAgreementPdf({
    referenceCode: record.reference_code,
    title: record.title,
    subtitle: def?.subtitle,
    categoryLabel: def?.categoryLabel ?? record.agreement_category,
    effectiveDate: record.effective_date,
    compensationOrFee: record.compensation_or_fee,
    recipientName: record.recipient_name,
    recipientEmail: record.recipient_email,
    recipientOrg: record.recipient_org,
    recipientRole: record.recipient_role,
    issuedAt: record.created_at,
    clauses: agreementClauses(record),
    withCscLogo: /coimbatore startup community|csc circle/i.test(record.recipient_org),
    signed: signed
      ? { name: record.signed_name!, role: record.signed_role || record.recipient_role, org: record.signed_org || record.recipient_org, at: record.signed_at_utc!, hash: record.sha256_hash! }
      : null,
  });
  return { filename: `${record.reference_code}.pdf`, content, contentType: "application/pdf" };
}
