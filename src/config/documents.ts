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
    masterSha256: "07703c11991b83beb569f3749f3402583e62bb5860613af8f3ef98707ddae8c7",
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
    masterSha256: "520ee2877e91e306863c2331297f6978c46e91d3b72489f9b71497a61d29b6cd",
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
    masterSha256: "981e31dcc3a2d7295a4b0945384aa62b75a229dcad708490d22675f636a6e36b",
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
    masterSha256: "c8628f5589f255b4bf9cd9a2245b115f393d4865eacb99cd93453af950556b5c",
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
    masterSha256: "a823d13ac8b572100c48397b60f9aa4eb846753c1fe7c416af36dd85e3d8a151",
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
    masterSha256: "330f298ced61461d8bdca1cf9dfd410074d58090c91a6ed989fa6e4f0364933d",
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
    masterSha256: "0102f624c9ee7944e17c3c51fb33357c05e61bd5f0a53cb764c751a52fdac55d",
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
