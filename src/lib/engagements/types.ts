/**
 * The records of a client project in the database (client_engagements, engagement_stages). The nine steps, their names
 * and their addresses stand in src/lib/projects/steps.ts.
 */
import { STEP_KEYS, isFinished, stateOf, type StepKey } from '@/lib/projects/steps';

export type StageKey = StepKey;

export type StageStatus =
  | 'locked'
  | 'available'
  | 'in_progress'
  | 'submitted'
  | 'under_review'
  | 'changes_requested'
  | 'approved'
  | 'verified'
  | 'paid'
  | 'completed'
  | 'not_applicable';

export const isStageDone = (status: string): boolean => isFinished(stateOf(status));

/** The first steps of a project that starts from an accepted quotation: nobody asks for the requirements again. */
export const AFTER_ACCEPTANCE: Partial<Record<StageKey, StageStatus>> = { checklist: 'not_applicable', proposal: 'completed', sow: 'available' };

/** An accepted quotation ends the requirements, also when that step is still open in the database. */
export function withoutSettledScoping<T extends { stage_key: string; status: string }>(stages: ReadonlyArray<T>): T[] {
  const accepted = stages.some((s) => s.stage_key === 'proposal' && s.status === 'completed');
  return stages.map((s) => (accepted && s.stage_key === 'checklist' && !isStageDone(s.status) ? { ...s, status: 'not_applicable' } : s));
}
export const countCompletedSteps = (stages: ReadonlyArray<{ stage_key: string; status: string }>): number =>
  STEP_KEYS.filter((key) => stages.some((s) => s.stage_key === key && isStageDone(s.status))).length;

export interface ClientEngagement {
  id: string;
  engagement_ref: string;
  client_id: string | null;
  proposal_id: string | null;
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

export interface CreateEngagementInput {
  companyName: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string | null;
  projectTitle?: string;
  notes?: string | null;
  /** "sow": the price and the scope are accepted already (a quotation), so the project starts at the agreement. */
  startAt?: 'sow';
  /** A fixed id lets the database refuse a second project for the same thing. */
  id?: string;
  price?: { subtotal: number; discountAmount: number; gstApplicable: boolean };
  metadata?: Record<string, unknown>;
}

/** The names of the steps inside a sentence of an email or a chat. */
export const PLAIN_STEP: Record<StageKey, string> = {
  checklist: 'your requirements',
  proposal: 'the quotation',
  sow: 'the agreement',
  'initial-invoice': 'the advance payment',
  onboarding: 'the onboarding',
  development: 'the development',
  'delivery-acceptance': 'your check of the result',
  'final-payment': 'the final payment',
  handover: 'the handover',
};
