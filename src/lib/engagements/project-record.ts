import { z } from 'zod';
import type { ClientEngagement, EngagementStage, StageKey } from './types';
import { getFinancialsForEngagement, type FinancialBreakdown } from './financials';

/**
 * What the client portal may show about a project. Everything here comes from what the Super Admin entered for
 * this project. When something has not been entered yet, the portal says so and never fills the gap with a sample.
 */

/** Keys of a stage record that only LIT may set. A client's request can never change a price, a status or a proof. */
const LIT_ONLY_KEYS = new Set([
  'status', 'unlockNext', 'published', 'tickets', 'ticketId', 'rfcs', 'audit',
  'subtotal', 'gst', 'gstApplicable', 'discountAmount', 'approvedDiscountAmount', 'totalPayable', 'deposit', 'settlement',
  'amount', 'pricing', 'commercialItems', 'scopeItems', 'contract_subtotal', 'contract_value',
  'customProposal', 'proposal_data', 'proposalRef', 'validUntil', 'quotationShareToken',
  'bank_verified', 'reconciled_at', 'reconciled_by', 'verified_amount', 'transaction_ref',
  'last_action', 'last_audit_hash', 'last_updated_at', 'signatureDigest', 'signedAgreement',
]);

export function clientSafePayload(payload: unknown): Record<string, unknown> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return {};
  return Object.fromEntries(Object.entries(payload).filter(([key]) => !LIT_ONLY_KEYS.has(key)));
}

export interface ProposalDeliverable { id: string; title: string; description: string; format: string; acceptance: string }
export interface ProposalPhase { phase: string; title: string; desc: string; gate: string }

export interface ProjectProposal {
  reference: string;
  issuedOn: string | null;
  validUntil: string;
  executiveSummary: string;
  vision: string;
  challenges: string[];
  deliverables: ProposalDeliverable[];
  phases: ProposalPhase[];
}

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter((v) => v && typeof v === 'object') : []);

/** The proposal as released to the client, or null while LIT is still preparing it. */
export function releasedProposal(engagement: Pick<ClientEngagement, 'metadata'>): ProjectProposal | null {
  const meta = (engagement.metadata ?? {}) as Record<string, unknown>;
  const data = meta.proposal_data as Record<string, unknown> | undefined;
  if (!data || meta.proposal_released !== true) return null;
  return readProposal(data);
}

export function readProposal(data: Record<string, unknown>): ProjectProposal {
  return {
    reference: text(data.proposalRef),
    issuedOn: text(data.released_at) || text(data.last_prepared_at) || text(data.updatedAt) || null,
    validUntil: text(data.validUntil),
    executiveSummary: text(data.executiveSummary),
    vision: text(data.engagementVision),
    challenges: Array.isArray(data.challenges) ? data.challenges.map(text).filter(Boolean) : [],
    deliverables: list(data.deliverables).map((d, i) => ({
      id: text(d.id) || `D-${String(i + 1).padStart(2, '0')}`,
      title: text(d.title), description: text(d.description), format: text(d.format), acceptance: text(d.acceptance),
    })).filter((d) => d.title),
    phases: list(data.phases).map((p) => ({ phase: text(p.phase), title: text(p.title), desc: text(p.desc), gate: text(p.gate) })).filter((p) => p.title),
  };
}

/** Stages whose content LIT publishes for the client to review. */
export const PUBLISHED_STAGE_KEYS = ['technical-spec', 'development', 'delivery-acceptance', 'handover'] as const;
export type PublishedStageKey = (typeof PUBLISHED_STAGE_KEYS)[number];
export const isPublishedStage = (key: string): key is PublishedStageKey => (PUBLISHED_STAGE_KEYS as readonly string[]).includes(key);

export const PUBLISHED_STATUSES: Record<PublishedStageKey, readonly string[]> = {
  'technical-spec': ['Agreed', 'Proposed', 'To be decided'],
  development: ['Not started', 'In progress', 'Completed', 'On hold'],
  'delivery-acceptance': ['Delivered', 'Passed', 'Passed with remarks', 'Not delivered'],
  handover: ['Ready', 'Handed over', 'Not applicable'],
};

const webLink = z.string().trim().max(400).refine((v) => v === '' || /^https:\/\/[^\s]+$/.test(v), 'Links must start with https://');

export const publishedStageSchema = z.object({
  summary: z.string().trim().min(1, 'Write a short summary.').max(3000),
  link: webLink.default(''),
  rows: z.array(z.object({
    title: z.string().trim().min(1, 'Every line needs a title.').max(200),
    details: z.string().trim().max(1500).default(''),
    status: z.string().trim().max(40),
    reference: z.string().trim().max(300).default(''),
  })).min(1, 'Add at least one line.').max(60),
});
export type PublishedStageInput = z.infer<typeof publishedStageSchema>;
export type PublishedStage = PublishedStageInput & { publishedAt: string };

export function readPublished(snapshot: unknown): PublishedStage | null {
  const raw = (snapshot as { published?: unknown } | null)?.published as { publishedAt?: unknown } | undefined;
  const parsed = publishedStageSchema.safeParse(raw);
  return parsed.success ? { ...parsed.data, publishedAt: text(raw?.publishedAt) } : null;
}

/** A first draft for the admin, made only from this project's own proposal. */
export function draftForStage(key: PublishedStageKey, proposal: ProjectProposal | null): PublishedStageInput {
  const first = PUBLISHED_STATUSES[key][0];
  const deliverables = proposal?.deliverables ?? [];
  const rows = key === 'development'
    ? (proposal?.phases ?? []).map((p) => ({ title: [p.phase, p.title].filter(Boolean).join(': '), details: p.desc, status: first, reference: '' }))
    : key === 'delivery-acceptance'
      ? deliverables.map((d) => ({ title: `${d.id} ${d.title}`, details: d.acceptance, status: 'Not delivered', reference: '' }))
      : key === 'technical-spec'
        ? deliverables.map((d) => ({ title: `${d.id} ${d.title}`, details: d.description, status: 'Proposed', reference: '' }))
        : [];
  return { summary: '', link: '', rows };
}

export const documentRef = (kind: 'SOW' | 'PROP', engagementRef: string) => `LIT-${kind}-${engagementRef.replace(/^ENG-/i, '')}`;

export interface AgreementChapter { num: number; title: string; body: string }

/** The statement of work. The project facts come from the accepted proposal; the terms are LIT's standard terms. */
export function sowChapters(
  engagement: Pick<ClientEngagement, 'engagement_ref' | 'company_name' | 'contact_name' | 'contact_email' | 'project_title'>,
  proposal: ProjectProposal,
  price: FinancialBreakdown,
): AgreementChapter[] {
  const client = engagement.company_name;
  const chapters: [string, string][] = [
    ['This agreement', `This Statement of Work is an agreement between Logic Intelligence Technologies ("LIT") and ${client} (the "Client") for the project "${engagement.project_title}". It is based on proposal ${proposal.reference}, which the Client accepted. If the two differ, this Statement of Work applies.`],
    ['The parties', `LIT is a sole proprietorship in Coimbatore, Tamil Nadu, India, represented by its Founder and CEO, Vikash Saravanan. The Client is represented by ${engagement.contact_name} (${engagement.contact_email}). Each person who signs confirms that they are allowed to do so.`],
    ['The project', [proposal.executiveSummary, proposal.vision].filter(Boolean).join('\n\n')],
    ['Deliverables and acceptance criteria', proposal.deliverables.map((d) => `${d.id} ${d.title}. ${d.description}${d.format ? ` Delivered as: ${d.format}.` : ''}${d.acceptance ? ` Accepted when: ${d.acceptance}.` : ''}`.replace(/\.\./g, '.')).join('\n')],
    ['Schedule', proposal.phases.length ? `${proposal.phases.map((p) => `${p.phase}: ${p.title}. ${p.desc}`.trim()).join('\n')}\nThe schedule starts when the first payment is received and the Client has shared the material that is needed.` : 'LIT and the Client agree the dates in writing at the start of the project. The schedule starts when the first payment is received.'],
    ['What the Client provides', 'The Client names one contact person who can decide, shares texts, images and access within five business days of a request, and answers questions and reviews within three business days. Delays here move the schedule by the same time.'],
    ['How LIT works', 'LIT keeps the source code in a protected repository, tests the work before each delivery, and reports progress in the client portal.'],
    ['Review and acceptance', 'The Client has seven days to check a delivery against the acceptance criteria. LIT corrects reported deviations from the criteria without charge. If LIT hears nothing within seven days, the delivery counts as accepted.'],
    ['Price', `The agreed price is ${price.taxableSubtotalFormatted}${price.discountAmount > 0 ? ` after a discount of ${price.discountFormatted}` : ''}. ${price.gstAmount > 0 ? `GST of ${price.gstFormatted} is added, so the total is ${price.totalFormatted}.` : 'LIT is not registered under GST, so no GST is charged.'}`],
    ['Payment', `The Client pays in two parts: ${price.depositFormatted} (50%) after this agreement is signed and before the work starts, and ${price.settlementFormatted} (50%) after the delivery is accepted and before the handover. Payments are made online through Cashfree. LIT sends an invoice and a receipt for each payment.`],
    ['Changes', 'A change to the scope needs a written change request with its effect on price and schedule. It applies when both parties have agreed to it.'],
    ['Ownership', `When the final payment has been received, the rights in the custom code, designs and documents made for this project pass to ${client}. LIT keeps the rights in its own tools and in general components that existed before. Open-source parts keep their own licences.`],
    ['Confidentiality', 'Both parties keep confidential information of the other party secret during the project and for three years after it ends.'],
    ['Data protection', 'LIT uses personal data of the Client only for this project and protects it as the Digital Personal Data Protection Act, 2023 requires. Passwords are never shared in the portal; access is given through invitations that can be withdrawn.'],
    ['Services of other companies', 'Hosting, domains, payment fees and similar services of other companies are registered in the name of the Client and paid by the Client, unless the proposal says otherwise.'],
    ['Warranty', 'LIT corrects defects in the delivered work without charge for 30 days after the handover. The warranty does not cover changes made by others or failures of services that LIT does not run.'],
    ['Liability', 'Neither party is liable for indirect loss. The total liability of each party is limited to the amount the Client paid under this agreement. This does not limit liability that the law does not allow to be limited.'],
    ['Ending the agreement', 'Either party may end this agreement in writing if the other party breaks it and does not correct this within 14 days of a written notice. The Client pays for the work done until then.'],
    ['Law and disputes', 'The laws of India apply. The parties first try to settle a dispute by talking to each other. If that fails, it is decided by arbitration in Coimbatore, Tamil Nadu, in English, under the Arbitration and Conciliation Act, 1996.'],
    ['Electronic signature', 'Both parties accept electronic signatures under the Information Technology Act, 2000. The portal records the name, the time and a SHA-256 digest of the signature record.'],
  ];
  return chapters.filter(([, body]) => body.trim()).map(([title, body], i) => ({ num: i + 1, title, body }));
}

/** The text and the prices as they were when the client signed. Later edits never change a signed agreement. */
export interface SignedAgreement { chapters: AgreementChapter[]; total: string; deposit: string; settlement: string }
export function signedAgreement(snapshot: unknown): SignedAgreement | null {
  const value = (snapshot as { signedAgreement?: SignedAgreement } | null)?.signedAgreement;
  return value && Array.isArray(value.chapters) && value.chapters.length ? value : null;
}

/** Statuses in which the client has already sent the stage and waits for LIT. */
export const WAITING_STATUSES = ['submitted', 'under_review'];
export const FINISHED_STATUSES = ['completed', 'signed', 'verified', 'approved', 'accepted', 'paid'];

export function projectPrice(engagement: ClientEngagement, stages?: EngagementStage[]): FinancialBreakdown {
  return getFinancialsForEngagement(engagement, stages?.filter((s) => (s.stage_key as StageKey) === 'proposal'));
}
