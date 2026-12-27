/**
 * LIT client engagement lifecycle.
 *
 * The database tracks 13 fine-grained stages (keys below; constrained in
 * engagement_stages). Clients see them as 9 steps (ENGAGEMENT_STEPS): stages
 * that a client experiences as one action are grouped, and a step is complete
 * when every stage in it is complete. Payments are collected online through
 * the online payment service and verified automatically.
 */

export type StageKey =
  | 'checklist'
  | 'discovery'
  | 'proposal'
  | 'acceptance'
  | 'sow'
  | 'initial-invoice'
  | 'onboarding'
  | 'technical-spec'
  | 'development'
  | 'delivery-acceptance'
  | 'final-payment'
  | 'handover'
  | 'support';

export type StageStatus =
  | 'locked'
  | 'available'
  | 'in_progress'
  | 'submitted'
  | 'under_review'
  | 'changes_requested'
  | 'approved'
  | 'issued'
  | 'awaiting_signature'
  | 'signed'
  | 'payment_requested'
  | 'customer_claimed_paid'
  | 'verification_pending'
  | 'partially_verified'
  | 'verified'
  | 'paid'
  | 'accepted'
  | 'completed'
  | 'not_applicable'
  | 'blocked'
  | 'expired'
  | 'revoked';

export interface StageDefinition {
  ordinal: number;
  key: StageKey;
  title: string;
  shortTitle: string;
  description: string;
  clientActionLabel: string;
  adminActionLabel: string;
  prerequisiteKey: StageKey | null;
  prerequisiteDesc: string | null;
  documentMasterRef: string | null;
  badgeText: string;
}

export const CANONICAL_13_STAGES: Record<StageKey, StageDefinition> = {
  checklist: {
    ordinal: 1,
    key: 'checklist',
    title: '50-Point Enterprise Deployment Checklist',
    shortTitle: '50-Point Checklist',
    description: 'Choose the points that matter for your project from our 50-point checklist.',
    clientActionLabel: 'Review & Select Points',
    adminActionLabel: 'Audit Submission & Generate Receipt',
    prerequisiteKey: null,
    prerequisiteDesc: null,
    documentMasterRef: 'LIT-00 Digital Enterprise Readiness Checklist',
    badgeText: 'Step 1 · Scope Baseline',
  },
  discovery: {
    ordinal: 2,
    key: 'discovery',
    title: 'Discovery & Requirements Review',
    shortTitle: 'Discovery & Scoping',
    description: 'Technical architecture questionnaire, integration review, and scoping minutes.',
    clientActionLabel: 'Provide Technical Answers',
    adminActionLabel: 'Review & Publish Discovery Minutes',
    prerequisiteKey: 'checklist',
    prerequisiteDesc: 'Requires submission of Step 1 50-Point Enterprise Checklist.',
    documentMasterRef: null,
    badgeText: 'Step 1 · Technical Review',
  },
  proposal: {
    ordinal: 3,
    key: 'proposal',
    title: 'Proposal / Commercial Quotation',
    shortTitle: 'Commercial Proposal',
    description: 'Review formal technical scope, pricing breakdown, deliverables, and milestone schedule.',
    clientActionLabel: 'Review Proposal PDF & Scope',
    adminActionLabel: 'Approve & Dispatch Quotation',
    prerequisiteKey: 'discovery',
    prerequisiteDesc: 'Requires reviewed and approved technical discovery baseline.',
    documentMasterRef: 'LIT-02 Digital Commercial Proposal',
    badgeText: 'Step 2 · Commercial Terms',
  },
  acceptance: {
    ordinal: 4,
    key: 'acceptance',
    title: 'Proposal Formal Acceptance',
    shortTitle: 'Proposal Acceptance',
    description: 'Formal digital acceptance receipt of approved commercial quotation and terms.',
    clientActionLabel: 'Accept Proposal Version',
    adminActionLabel: 'Verify Acceptance Timestamp & Signer',
    prerequisiteKey: 'proposal',
    prerequisiteDesc: 'Requires official commercial proposal version dispatched by Founder.',
    documentMasterRef: null,
    badgeText: 'Step 2 · Client Assent',
  },
  sow: {
    ordinal: 5,
    key: 'sow',
    title: 'SOW / Service Agreement',
    shortTitle: 'SOW Agreement',
    description: 'Legally binding Master Services Agreement with IP assignment, warranty, and confidentiality.',
    clientActionLabel: 'Review & Execute Agreement',
    adminActionLabel: 'Countersign & Issue Executed SOW',
    prerequisiteKey: 'acceptance',
    prerequisiteDesc: 'Requires accepted commercial proposal version.',
    documentMasterRef: 'LIT-01 Digital SOW & Service Agreement',
    badgeText: 'Step 3 · Binding Contract',
  },
  'initial-invoice': {
    ordinal: 6,
    key: 'initial-invoice',
    title: 'Advance Payment',
    shortTitle: 'Advance Payment (50%)',
    description: 'Pay the 50% advance by online payment. Payment is confirmed automatically, and your invoice and receipt are emailed.',
    clientActionLabel: 'Pay Advance Online',
    adminActionLabel: 'Review Payment & Tax Documents',
    prerequisiteKey: 'sow',
    prerequisiteDesc: 'Requires executed SOW / Service Agreement signed by both parties.',
    documentMasterRef: null,
    badgeText: 'Step 4 · Initial Payment',
  },
  onboarding: {
    ordinal: 7,
    key: 'onboarding',
    title: 'Onboarding Guide & Secure Intake',
    shortTitle: 'Client Onboarding',
    description: 'Welcome orientation, credential-free technical access delegation, and kickoff intake.',
    clientActionLabel: 'Complete Intake Form',
    adminActionLabel: 'Verify Technical Access & Schedule Kickoff',
    prerequisiteKey: 'initial-invoice',
    prerequisiteDesc: 'Unlocks once the advance payment is confirmed.',
    documentMasterRef: 'LIT-03 Digital Onboarding Guide',
    badgeText: 'Step 5 · Kickoff & Access',
  },
  'technical-spec': {
    ordinal: 8,
    key: 'technical-spec',
    title: 'Technical Specification Blueprint',
    shortTitle: 'Technical Specification',
    description: 'Detailed systems architecture, API contracts, database schema, and hosting blueprint.',
    clientActionLabel: 'Review Architecture Blueprint',
    adminActionLabel: 'Publish Engineering Specification Baseline',
    prerequisiteKey: 'onboarding',
    prerequisiteDesc: 'Requires completed client intake questionnaire.',
    documentMasterRef: 'LIT-04 Digital Technical Specification',
    badgeText: 'Step 5 · System Design',
  },
  development: {
    ordinal: 9,
    key: 'development',
    title: 'Development & Sprint Milestones',
    shortTitle: 'Sprint Milestones',
    description: 'Live sprint progress, staging preview builds, test suite evidence, and change requests.',
    clientActionLabel: 'Track Progress & Request Changes',
    adminActionLabel: 'Deploy Staging & Update Milestone Evidence',
    prerequisiteKey: 'technical-spec',
    prerequisiteDesc: 'Requires signed-off technical specification baseline.',
    documentMasterRef: 'LIT-06 Digital Change Request',
    badgeText: 'Step 6 · Engineering & QA',
  },
  'delivery-acceptance': {
    ordinal: 10,
    key: 'delivery-acceptance',
    title: 'Delivery & Acceptance Report',
    shortTitle: 'Delivery Acceptance',
    description: 'Final delivery verification report, test proofs, security audit, and formal client sign-off.',
    clientActionLabel: 'Review Delivery & Sign Sign-off',
    adminActionLabel: 'Publish Delivery Report & Evidence',
    prerequisiteKey: 'development',
    prerequisiteDesc: 'Requires completion and QA pass of all engineering milestones.',
    documentMasterRef: 'LIT-05 Digital Delivery Acceptance',
    badgeText: 'Step 7 · Acceptance Sign-off',
  },
  'final-payment': {
    ordinal: 11,
    key: 'final-payment',
    title: 'Final Payment',
    shortTitle: 'Final Payment (50%)',
    description: 'Pay the remaining 50% by online payment after you accept the delivery. Your invoice and receipt are emailed.',
    clientActionLabel: 'Pay Final Amount Online',
    adminActionLabel: 'Review Payment & Tax Documents',
    prerequisiteKey: 'delivery-acceptance',
    prerequisiteDesc: 'Requires signed Delivery & Acceptance Report.',
    documentMasterRef: null,
    badgeText: 'Step 8 · Final Settlement',
  },
  handover: {
    ordinal: 12,
    key: 'handover',
    title: 'Handover & IP / Access Transfer',
    shortTitle: 'Handover & IP Transfer',
    description: 'Source repository ownership delegation, production DNS handover, and runbooks.',
    clientActionLabel: 'Confirm Repository & Account Transfer',
    adminActionLabel: 'Execute Ownership Transfer & Transfer Manifest',
    prerequisiteKey: 'final-payment',
    prerequisiteDesc: 'Unlocks once the final payment is confirmed.',
    documentMasterRef: null,
    badgeText: 'Step 8 · Ownership Transfer',
  },
  support: {
    ordinal: 13,
    key: 'support',
    title: 'Maintenance & Support SLA',
    shortTitle: 'Support & SLA',
    description: 'Post-launch SLA coverage, uptime monitoring, priority ticketing, and scheduled upgrades.',
    clientActionLabel: 'Submit Support Ticket / Review SLA',
    adminActionLabel: 'Manage SLA Tickets & Monitoring Alerts',
    prerequisiteKey: 'handover',
    prerequisiteDesc: 'Requires completed handover manifest.',
    documentMasterRef: 'LIT-07 Digital Maintenance Agreement',
    badgeText: 'Step 9 · Post-Launch SLA',
  },
};

export const ORDERED_STAGE_KEYS: StageKey[] = [
  'checklist',
  'discovery',
  'proposal',
  'acceptance',
  'sow',
  'initial-invoice',
  'onboarding',
  'technical-spec',
  'development',
  'delivery-acceptance',
  'final-payment',
  'handover',
  'support',
];

/** Statuses that mean a stage is finished. */
export const DONE_STAGE_STATUSES: readonly StageStatus[] = [
  'completed',
  'signed',
  'verified',
  'paid',
  'accepted',
  'approved',
  'not_applicable',
];

export interface EngagementStep {
  step: number;
  title: string;
  summary: string;
  stageKeys: StageKey[];
}

/** The 9 steps a client sees. Every stage key belongs to exactly one step. */
export const ENGAGEMENT_STEPS: EngagementStep[] = [
  { step: 1, title: 'Requirements', summary: 'Your checklist and discovery answers.', stageKeys: ['checklist', 'discovery'] },
  { step: 2, title: 'Quotation & Acceptance', summary: 'Review the itemised quote and accept it.', stageKeys: ['proposal', 'acceptance'] },
  { step: 3, title: 'Agreement', summary: 'E-sign the agreement (SHA-256 sealed).', stageKeys: ['sow'] },
  { step: 4, title: 'Advance Payment', summary: 'Pay the advance online; invoice arrives instantly.', stageKeys: ['initial-invoice'] },
  { step: 5, title: 'Onboarding & Technical Plan', summary: 'Secure intake, then the technical blueprint.', stageKeys: ['onboarding', 'technical-spec'] },
  { step: 6, title: 'Development', summary: 'Sprint progress, previews and change requests.', stageKeys: ['development'] },
  { step: 7, title: 'Delivery & Acceptance', summary: 'Review the delivery and sign off.', stageKeys: ['delivery-acceptance'] },
  { step: 8, title: 'Final Payment & Handover', summary: 'Pay the balance; code and accounts are handed over.', stageKeys: ['final-payment', 'handover'] },
  { step: 9, title: 'Support & Maintenance', summary: 'Your maintenance plan and support.', stageKeys: ['support'] },
];

export const ENGAGEMENT_STEP_COUNT = ENGAGEMENT_STEPS.length;

export function stepForStage(key: StageKey): EngagementStep {
  return ENGAGEMENT_STEPS.find((s) => s.stageKeys.includes(key)) ?? ENGAGEMENT_STEPS[0];
}

export function isStageDone(status: StageStatus | string): boolean {
  return (DONE_STAGE_STATUSES as readonly string[]).includes(status);
}

/** The first five stages of a project that starts from an accepted quotation: the checklist is never asked. */
export const AFTER_ACCEPTANCE: Partial<Record<StageKey, StageStatus>> = {
  checklist: 'not_applicable',
  discovery: 'not_applicable',
  proposal: 'completed',
  acceptance: 'completed',
  sow: 'available',
};

/**
 * An accepted quotation ends the scoping: a project that has one is never asked for the checklist or the discovery
 * answers again. Accepting marks those two steps in the database, but leaves the checklist open there.
 */
export function withoutSettledScoping<T extends { stage_key: StageKey | string; status: StageStatus | string }>(stages: ReadonlyArray<T>): T[] {
  const accepted = stages.some((s) => s.stage_key === 'acceptance' && isStageDone(s.status));
  return stages.map((s) => (accepted && (s.stage_key === 'checklist' || s.stage_key === 'discovery') && !isStageDone(s.status) ? { ...s, status: 'not_applicable' } : s));
}

/** How many of the 9 client steps are fully complete. */
export function countCompletedSteps(stages: Array<{ stage_key: StageKey | string; status: StageStatus | string }>): number {
  const done = new Set(stages.filter((s) => isStageDone(s.status)).map((s) => s.stage_key));
  return ENGAGEMENT_STEPS.filter((step) => step.stageKeys.every((k) => done.has(k))).length;
}

export const CANONICAL_STAGE_UUIDS: Record<StageKey, string> = {
  'checklist': '3478510e-1296-4d90-8aa2-039940f29ab3',
  'discovery': 'b4087f8a-1ba9-4035-be3c-451d2ef49780',
  'proposal': 'a6ea78bd-8c6d-4603-a7b1-a3f8ca80f8ef',
  'acceptance': 'b6034b0c-c834-44dc-8223-b3b9786cc044',
  'sow': 'b251aff0-4b3c-4816-b966-8277f218c623',
  'initial-invoice': 'a0c1842a-2c50-4e18-8d09-a8032db873ae',
  'onboarding': 'ffa69d8b-fda1-4305-bb23-c2ce82a66583',
  'technical-spec': 'a606b737-3821-449a-b6f4-31b48b541f61',
  'development': 'e14789c8-24f7-4c4f-b536-31e6a451f2f1',
  'delivery-acceptance': '194ac4ad-9236-44a2-8071-da58336db913',
  'final-payment': 'd060dd57-6d7b-488d-87c1-c30ee336ba7b',
  'handover': 'a69315b6-2beb-4d5d-bc52-5d16e63aaa90',
  'support': '74b1e0dd-3dab-4357-bdf6-3d97ca193ca9',
};

export interface ClientEngagement {
  id: string;
  engagement_ref: string;
  client_id: string | null;
  proposal_id: string | null;
  checklist_invitation_id: string | null;
  company_name: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string | null;
  project_title: string;
  status: 'active' | 'completed' | 'paused' | 'cancelled';
  current_stage: StageKey;
  notes: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface EngagementStage {
  id: string;
  engagement_id: string;
  stage_key: StageKey;
  ordinal: number;
  title: string;
  summary: string | null;
  status: StageStatus;
  assigned_owner: string | null;
  notes: string | null;
  prerequisite_stage_key: string | null;
  prerequisite_description: string | null;
  document_master_ref: string | null;
  snapshot: Record<string, unknown>;
  unlocked_at: string | null;
  completed_at: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EngagementStageEvent {
  id: string;
  engagement_id: string;
  stage_key: StageKey;
  action: string;
  from_status: string | null;
  to_status: string | null;
  actor_role: string;
  actor_id: string | null;
  reason: string | null;
  idempotency_key: string | null;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface EngagementDocumentLink {
  id: string;
  engagement_id: string;
  stage_key: StageKey;
  document_title: string;
  master_id: string | null;
  version_label: string;
  file_url: string;
  file_size_bytes: number | null;
  sha256_hash: string | null;
  is_client_visible: boolean;
  requires_signature: boolean;
  signature_status: 'none' | 'pending' | 'signed' | 'rejected';
  signed_at: string | null;
  signed_by: string | null;
  created_at: string;
}

export interface ClientIdentityChangeRequest {
  id: string;
  engagement_id: string | null;
  client_id?: string | null;
  target_field:
    | 'company_name'
    | 'registered_address'
    | 'gstin'
    | 'pan'
    | 'contact_name'
    | 'contact_email'
    | 'contact_phone'
    | 'billing_address';
  current_value: string | null;
  proposed_value: string;
  change_reason: string;
  requested_by: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  rejection_reason?: string | null;
  supporting_doc_url?: string | null;
  created_at: string;
}

export interface CreateEngagementInput {
  companyName: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string | null;
  projectTitle?: string;
  budgetRange?: string | null;
  notes?: string | null;
  sendEmailImmediately?: boolean;
  customMessage?: string | null;
  /** "sow": the price and the scope are accepted already (a quotation), so the project starts at the agreement. */
  startAt?: 'sow';
  /** A fixed id lets the database refuse a second project for the same thing. */
  id?: string;
  price?: { subtotal: number; discountAmount: number; gstApplicable: boolean };
  metadata?: Record<string, unknown>;
  /** false: the caller sends its own single welcome. */
  announce?: boolean;
}

/** The names of the steps in emails and chats, in simple words. */
export const PLAIN_STEP: Record<StageKey, string> = {
  checklist: 'your requirements',
  discovery: 'questions about your project',
  proposal: 'the proposal',
  acceptance: 'your OK to the proposal',
  sow: 'the agreement',
  'initial-invoice': 'the first payment',
  onboarding: 'the start of the work',
  'technical-spec': 'the plan of the work',
  development: 'the development',
  'delivery-acceptance': 'your check of the result',
  'final-payment': 'the second payment',
  handover: 'the handover',
  support: 'support',
};
