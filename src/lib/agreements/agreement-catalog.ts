/**
 * 100% Digital Interactive Web Agreement Registry (Zero Static Agreement PDFs)
 * Preserves 100% of clauses, tables, checklists, SLAs, security rules, and signatory
 * schedules from LIT-01 through LIT-07 masters, plus Service Agreement, NDA, MoU, and DPA.
 */


export type AgreementCategoryKey =
  | 'sow'
  | 'service_agreement'
  | 'commercial_proposal'
  | 'client_onboarding_guide'
  | 'technical_specification'
  | 'delivery_acceptance_report'
  | 'change_request'
  | 'maintenance_sla'
  | 'nda'
  | 'mou'
  | 'dpa'
  | 'custom';

export interface AgreementClauseTable {
  headers: string[];
  rows: string[][];
}

export interface AgreementClauseSection {
  id: string;
  number: string;
  title: string;
  body: string;
  bullets?: string[];
  table?: AgreementClauseTable;
  mandatoryAck?: boolean;
}

export interface DigitalAgreementTemplate {
  key: AgreementCategoryKey;
  code: string;
  referencePrefix: string;
  title: string;
  eyebrow: string;
  subtitle: string;
  requiresElectronicSignature: boolean;
  legalFrameworks: string[];
  defaultClauses: AgreementClauseSection[];
}
