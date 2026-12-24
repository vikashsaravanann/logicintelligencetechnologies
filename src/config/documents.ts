/**
 * The LIT document registry. One entry per approved master template. The seven
 * masters were supplied by the founder (services/pdf-renderer/masters/) with a
 * SHA256SUMS.txt; the hashes below are those real master digests.
 *
 * masterStatus = MASTER_UPLOADED: a blank approved master PDF exists.
 * templateStatus = REQUIRES_HUMAN_ACTION: auto-filling a master from client
 * data for production issuance is NOT yet approved per type — a human approves
 * each type's fill template in the Document Center before issuance. No legal
 * text lives here; this is metadata only.
 */

export type MasterStatus = "MASTER_UPLOADED" | "MISSING";
export type TemplateStatus = "REQUIRES_HUMAN_ACTION" | "APPROVED";
export type DocClassification = "internal" | "client_confidential";

export interface DocumentType {
  key: string;
  /** Display name (no legal wording). */
  name: string;
  /** Server reference prefix, matches next_reference ^LIT-[A-Z]{2,5}$. */
  referencePrefix: string;
  /** The approved blank master file name under services/pdf-renderer/masters/. */
  masterFile: string;
  /** SHA-256 of the approved master (from masters/SHA256SUMS.txt). */
  masterSha256: string;
  masterStatus: MasterStatus;
  templateStatus: TemplateStatus;
  classification: DocClassification;
  /** Whether issuing this type records a signature (agreements do). */
  requiresSignature: boolean;
}

export const DOCUMENT_TYPES: Record<string, DocumentType> = {
  sow: {
    key: "sow",
    name: "Statement of Work / Service Agreement",
    referencePrefix: "LIT-SOW",
    masterFile: "LIT-01-SOW-Service-Agreement.pdf",
    masterSha256: "9f794d98ba02edbc42c2336540df399bbf91c47b38d09a5d75e20622f42e2979",
    masterStatus: "MASTER_UPLOADED",
    templateStatus: "REQUIRES_HUMAN_ACTION",
    classification: "client_confidential",
    requiresSignature: true,
  },
  proposal: {
    key: "proposal",
    name: "Proposal / Commercial Quotation",
    referencePrefix: "LIT-PROP",
    masterFile: "LIT-02-Proposal-Commercial-Quotation.pdf",
    masterSha256: "05dd888bfebd38f6c5ae7f74180d2d578c8911be7a78877f70f29520de43bdf0",
    masterStatus: "MASTER_UPLOADED",
    templateStatus: "REQUIRES_HUMAN_ACTION",
    classification: "client_confidential",
    requiresSignature: false,
  },
  onboarding_guide: {
    key: "onboarding_guide",
    name: "Client Onboarding Guide",
    referencePrefix: "LIT-ONB",
    masterFile: "LIT-03-Client-Onboarding-Guide.pdf",
    masterSha256: "293a6bbdf0751bb9ad74daa1306423afe2b4d3e93d7e1405f12a61d447458d2f",
    masterStatus: "MASTER_UPLOADED",
    templateStatus: "REQUIRES_HUMAN_ACTION",
    classification: "client_confidential",
    requiresSignature: false,
  },
  tech_spec: {
    key: "tech_spec",
    name: "Technical Specification",
    referencePrefix: "LIT-TECH",
    masterFile: "LIT-04-Technical-Specification.pdf",
    masterSha256: "3ce14eeec500898d200ffdf28fdc842a463e22e958b15b732bb17d6020d8fa59",
    masterStatus: "MASTER_UPLOADED",
    templateStatus: "REQUIRES_HUMAN_ACTION",
    classification: "client_confidential",
    requiresSignature: false,
  },
  delivery_acceptance: {
    key: "delivery_acceptance",
    name: "Delivery & Acceptance Report",
    referencePrefix: "LIT-DEL",
    masterFile: "LIT-05-Delivery-Acceptance-Report.pdf",
    masterSha256: "2d5ed62afab3cb3beed7d7d461aaeb944dbe0a25e12681ad83186d7c624e0cde",
    masterStatus: "MASTER_UPLOADED",
    templateStatus: "REQUIRES_HUMAN_ACTION",
    classification: "client_confidential",
    requiresSignature: false,
  },
  change_request: {
    key: "change_request",
    name: "Change Request",
    referencePrefix: "LIT-CR",
    masterFile: "LIT-06-Change-Request.pdf",
    masterSha256: "94056281454049968263d093bcad6eba06e4e572e9f2f0afdff59c7b11820af0",
    masterStatus: "MASTER_UPLOADED",
    templateStatus: "REQUIRES_HUMAN_ACTION",
    classification: "client_confidential",
    requiresSignature: false,
  },
  maintenance_support: {
    key: "maintenance_support",
    name: "Maintenance & Support Agreement",
    referencePrefix: "LIT-SUP",
    masterFile: "LIT-07-Maintenance-Support-Agreement.pdf",
    masterSha256: "d579c34cc25d12a64672b58eb5443c3161e79ab9e90ac6b13174be1e1415bbdf",
    masterStatus: "MASTER_UPLOADED",
    templateStatus: "REQUIRES_HUMAN_ACTION",
    classification: "client_confidential",
    requiresSignature: true,
  },
};

export const DOCUMENT_TYPE_KEYS = Object.keys(DOCUMENT_TYPES);

export function getDocumentType(key: string): DocumentType | null {
  return Object.prototype.hasOwnProperty.call(DOCUMENT_TYPES, key) ? DOCUMENT_TYPES[key] : null;
}
