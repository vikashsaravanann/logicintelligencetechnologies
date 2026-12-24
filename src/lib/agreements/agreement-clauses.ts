import type { AgreementClauseSection } from "./agreement-catalog";
import type { DigitalAgreementRecord } from "./db";
import { getExtendedAgreement } from "./extended-catalog";

/** The clauses of an agreement: after signing exactly those that were signed, before that the current text. */
export function agreementClauses(record: DigitalAgreementRecord): AgreementClauseSection[] {
  if (record.status === "signed" && record.signed_clauses?.length) return record.signed_clauses;
  return (
    getExtendedAgreement(record.agreement_type)?.roleSpecificClauses({
      referenceCode: record.reference_code,
      recipientName: record.recipient_name,
      recipientEmail: record.recipient_email,
      recipientOrg: record.recipient_org,
      recipientRole: record.recipient_role,
      effectiveDate: record.effective_date,
      compensationOrFee: record.compensation_or_fee,
      customTerms: record.custom_terms,
    }) ?? []
  );
}
