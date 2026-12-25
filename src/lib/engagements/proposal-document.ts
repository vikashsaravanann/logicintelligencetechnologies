import type { ProposalPdfInput, PriceLines } from '@/lib/pdf/proposal-pdf';
import { GST_REGISTERED, GST_STATUS_NOTE } from '@/config/tax';
import type { FinancialBreakdown } from './financials';
import { documentRef, FINISHED_STATUSES, WAITING_STATUSES, type ProjectProposal } from './project-record';
import type { ClientEngagement, EngagementStage } from './types';

export const PROPOSAL_TERMS = [
  'Acceptance: Accepting this proposal confirms the scope and the price. The Statement of Work that follows contains the full terms.',
  'Payments: Both payments are made online through Cashfree and confirmed automatically. The invoice and the receipt come by email.',
  'Warranty: Defects in the delivered work are corrected without charge for 30 days after the handover.',
  'Changes: Work outside this scope needs a written change request with its own price and schedule.',
];

export function priceLines(price: FinancialBreakdown): PriceLines | null {
  if (!price.isPriced) return null;
  const rows: [string, string][] = [['Subtotal', price.subtotalFormatted]];
  if (price.discountAmount > 0) rows.push(['Discount', `- ${price.discountFormatted}`]);
  rows.push(['GST', GST_REGISTERED && price.gstAmount > 0 ? price.gstFormatted : GST_STATUS_NOTE]);
  return {
    rows,
    total: price.totalFormatted,
    payments: [
      ['First payment (50%)', 'After the agreement is signed and before the work starts', price.depositFormatted],
      ['Second payment (50%)', 'After you accept the delivery and before the handover', price.settlementFormatted],
    ],
  };
}

export function proposalInput(engagement: ClientEngagement, proposal: ProjectProposal, price: FinancialBreakdown, acceptance?: EngagementStage): ProposalPdfInput {
  const snap = (acceptance?.snapshot ?? {}) as Record<string, string | undefined>;
  const accepted = acceptance && [...WAITING_STATUSES, ...FINISHED_STATUSES].includes(acceptance.status) && snap.last_action === 'accept_proposal' && snap.signerName && snap.acceptedTimestamp
    ? { name: snap.signerName, at: snap.acceptedTimestamp }
    : null;
  return {
    reference: proposal.reference || documentRef('PROP', engagement.engagement_ref),
    projectTitle: engagement.project_title,
    issuedOn: proposal.issuedOn,
    validUntil: proposal.validUntil,
    client: { company: engagement.company_name, contact: engagement.contact_name, email: engagement.contact_email },
    paragraphs: [proposal.executiveSummary, proposal.vision],
    challenges: proposal.challenges,
    deliverables: proposal.deliverables,
    phases: proposal.phases,
    price: priceLines(price),
    terms: PROPOSAL_TERMS,
    accepted,
  };
}
