/** Which picture the second party may add to an agreement: a company its logo, a person a photo. */
export type PartyImageKind = "logo" | "photo";

export interface PartyImageAgreement {
  agreement_type: string;
  agreement_category: string;
  recipient_org: string;
}

const NOT_A_COMPANY = /^(|individual|self|none|n\/?a|logic intelligence technologies.*)$/i;

export function partyImageKind(agreement: PartyImageAgreement): PartyImageKind | null {
  // The community's logo is part of this agreement already.
  if (/coimbatore startup community|csc circle/i.test(agreement.recipient_org)) return null;
  // Leaders and employees always sign as persons, whatever stands in the field for the organisation.
  if (agreement.agreement_category === "executive_leadership" || agreement.agreement_category === "staff_hr") return "photo";
  return NOT_A_COMPANY.test(agreement.recipient_org.trim()) ? "photo" : "logo";
}
