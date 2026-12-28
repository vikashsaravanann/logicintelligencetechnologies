/**
 * An accepted quotation opens its project: it starts at the agreement, priced from the quotation and from nothing else.
 * It can run any number of times. The project's id comes from the quotation, so the database refuses a second one.
 */
import crypto from 'node:crypto';
import { recordFailure } from '@/lib/ops/failure';
import { getQuotationById, getQuotationLineItems } from '@/lib/quotations/db';
import { TIMELINE_NOT_SET } from '@/lib/quotations/pricing';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { must } from '@/lib/supabase/read';
import type { QuotationLineItem, QuotationRecord } from '@/types/quotations';
import { AUTO_LIMIT_PAISE } from '@/lib/orders/rules';
import { loadProject, move, openNext, snap } from '@/lib/projects/engine';
import { tellClient } from '@/lib/projects/news';
import { createEngagement, getEngagementByRef } from './db';
import { calculateEngagementFinancials, getFinancialsForEngagement } from './financials';
import { AFTER_ACCEPTANCE, isStageDone, type ClientEngagement, type CreateEngagementInput, type StageKey } from './types';

export type QuotationProject =
  | { ok: true; engagementId: string; engagementRef: string; /** This run told the client. */ welcomed: boolean; /** The project had already gone further and was not touched. */ leftAlone: boolean }
  | { ok: false; error: string };

type Price = NonNullable<CreateEngagementInput['price']>;

export function engagementIdFor(quotationId: string): string {
  const h = crypto.createHash('sha256').update(`lit-quotation-project:${quotationId}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** The price of the project, or null when it would not come to exactly the total of the quotation. */
export function priceFromQuotation(q: Readonly<Pick<QuotationRecord, 'currency' | 'subtotal_paise' | 'discount_paise' | 'tax_paise' | 'total_payable_paise'>>): Price | null {
  const total = q.total_payable_paise;
  if (q.currency !== 'INR' || !Number.isInteger(total) || total <= 0) return null;
  const gstApplicable = q.tax_paise > 0;
  const tries: Price[] = [
    { subtotal: q.subtotal_paise / 100, discountAmount: q.discount_paise / 100, gstApplicable },
    { subtotal: (total - q.tax_paise) / 100, discountAmount: 0, gstApplicable },
  ];
  return tries.find((p) => Math.round(calculateEngagementFinancials(p.subtotal, p).totalAmount * 100) === total) ?? null;
}

export function proposalFromQuotation(q: Readonly<QuotationRecord>, lines: ReadonlyArray<QuotationLineItem>): Record<string, unknown> {
  const chosen = lines.filter((l) => l.is_selected);
  const timeline = q.timeline_estimate && q.timeline_estimate !== TIMELINE_NOT_SET ? q.timeline_estimate : '';
  return {
    proposalRef: q.quotation_ref,
    released_at: q.accepted_at,
    executiveSummary: q.project_brief?.trim() || q.project_title,
    deliverables: chosen.length
      ? chosen.map((l) => ({ title: l.title, description: [l.scope_summary, l.deliverables?.length ? `Includes: ${l.deliverables.join('; ')}.` : ''].filter(Boolean).join(' ') }))
      : [{ title: q.project_title, description: q.project_brief ?? '' }],
    phases: timeline ? [{ phase: 'Timeline', title: timeline, desc: '' }] : [],
  };
}

/** Puts a project that is there already (made by hand, or by a run that stopped half way) at the agreement. */
async function applyAcceptance(engagement: ClientEngagement, quotationId: string, price: Price, proposal: Record<string, unknown>): Promise<'applied' | 'already' | 'left'> {
  const stages = (await must(supabaseAdmin.from('engagement_stages').select('id, stage_key, status, snapshot').eq('engagement_id', engagement.id))) ?? [];
  const of = (key: StageKey) => stages.find((s) => s.stage_key === key);
  const sow = of('sow');
  const meta = (engagement.metadata ?? {}) as Record<string, unknown>;
  const signed = Boolean((sow?.snapshot as { signedAt?: string } | null)?.signedAt);
  if (!sow || !['locked', 'available'].includes(sow.status) || signed || of('initial-invoice')?.status !== 'locked') return 'left';
  if (meta.accepted_quotation_id === quotationId && sow.status === 'available') return 'already';

  const money = calculateEngagementFinancials(price.subtotal, price);
  const now = new Date().toISOString();
  // Only one of two runs at the same time gets past this: the other one finds the record changed.
  const claimed = await must(
    supabaseAdmin
      .from('client_engagements')
      .update({
        current_stage: 'sow',
        metadata: {
          ...meta,
          accepted_quotation_id: quotationId,
          proposal_data: proposal,
          proposal_released: true,
          contract_subtotal: money.subtotal,
          discount_amount: price.discountAmount,
          gst_applicable: price.gstApplicable,
        },
        updated_at: now,
      })
      .eq('id', engagement.id)
      .eq('updated_at', engagement.updated_at)
      .select('id'),
  );
  if (!claimed?.length) return 'already';

  for (const s of stages) {
    const status = AFTER_ACCEPTANCE[s.stage_key as StageKey];
    // Requirements that he has sent stay done; only a project without them shows "Not needed".
    if (!status || (s.stage_key === 'checklist' && isStageDone(s.status))) continue;
    await must(supabaseAdmin.from('engagement_stages').update({ status, unlocked_at: now, completed_at: status === 'completed' ? now : null, updated_at: now }).eq('id', s.id));
  }
  return 'applied';
}

async function open(quotationId: string): Promise<QuotationProject> {
  const quotation = await getQuotationById(quotationId);
  if (!quotation || quotation.status !== 'accepted') return { ok: false, error: 'This quotation is not accepted.' };
  const price = priceFromQuotation(quotation);
  if (!price) return { ok: false, error: 'The price of this quotation cannot be used for a project. Please check its total and currency.' };
  const proposal = proposalFromQuotation(quotation, await getQuotationLineItems(quotation.id));
  const id = quotation.engagement_id ?? engagementIdFor(quotation.id);
  const load = () => getEngagementByRef(id);

  let engagement = await load();
  let made = false;
  if (!engagement) {
    const contact = quotation.recipient_name?.trim() || quotation.company_name;
    const result = await createEngagement({
      id,
      startAt: 'sow',
      companyName: quotation.company_name?.trim() || contact,
      contactName: contact,
      contactEmail: quotation.recipient_email,
      contactPhone: quotation.recipient_phone,
      projectTitle: quotation.project_title,
      notes: `From the accepted quotation ${quotation.quotation_ref}.`,
      price,
      metadata: { created_via: 'accepted_quotation', accepted_quotation_id: quotation.id, proposal_data: proposal, proposal_released: true },
    });
    if (!result.success && !result.duplicate) return { ok: false, error: result.error ?? 'The project could not be created.' };
    made = result.success;
    engagement = await load();
  }
  if (!engagement) return { ok: false, error: 'The project could not be read. Please try again.' };

  const applied = await applyAcceptance(engagement, quotation.id, price, proposal);
  // Exactly one run tells the client: the one that links a new project, or the one that moves an old one on.
  let tell = applied === 'applied' && !made;
  if (!quotation.engagement_id) {
    const linked = await must(supabaseAdmin.from('quotations').update({ engagement_id: engagement.id }).eq('id', quotation.id).is('engagement_id', null).select('id'));
    tell = Boolean(linked?.length) && applied !== 'left';
  }
  if (tell) await tellClient(engagement, { step: 'sow', title: 'Thank you for accepting the quotation', text: 'The next step is the agreement. Please read it and sign it online. It takes a few minutes.', key: `accepted:${quotation.id}` });
  return { ok: true, engagementId: engagement.id, engagementRef: engagement.engagement_ref, welcomed: tell, leftAlone: applied === 'left' };
}

/** Never throws: the acceptance stands, the founder is told, and Admin offers the button to try again. */
export async function openProjectForQuotation(quotationId: string): Promise<QuotationProject> {
  let result: QuotationProject;
  try {
    result = await open(quotationId);
  } catch (error) {
    result = { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
  if (!result.ok) await recordFailure('project from an accepted quotation', `${quotationId}: ${result.error}`);
  return result;
}

/**
 * The standing rule of the founder: up to ₹50,000 everything after a yes goes on by itself. So a signed agreement for an
 * accepted quotation opens the first payment at once. Above the limit, or when the price is no longer the price of the
 * quotation, he confirms the signature himself in Admin. Never throws: the signature stands in any case.
 */
export async function confirmSignedAgreement(engagementRef: string): Promise<boolean> {
  try {
    const p = await loadProject(engagementRef);
    const quotationId = (p?.row.metadata as { accepted_quotation_id?: string } | null)?.accepted_quotation_id;
    const quotation = p && quotationId ? await getQuotationById(quotationId) : null;
    if (!p || !quotation || quotation.status !== 'accepted' || quotation.total_payable_paise > AUTO_LIMIT_PAISE) return false;
    if (Math.round(getFinancialsForEngagement(p.row).totalAmount * 100) !== quotation.total_payable_paise || !snap(p, 'sow').signedAt) return false;
    const moved = await move(p, { key: 'sow', from: ['under_review'], to: 'approved', by: 'rule: accepted quotation within the limit', action: 'agreement_confirmed' });
    // An earlier run may have stopped between the two steps.
    if (moved || p.steps.sow.status === 'approved') await openNext(p.row.id, 'sow');
    if (!moved) return false;
    return true;
  } catch (error) {
    await recordFailure('signed agreement', `${engagementRef}: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}

/** True while an accepted quotation still has no project at the agreement: Admin then shows the button. */
export async function projectMissing(quotation: Readonly<Pick<QuotationRecord, 'id' | 'status' | 'engagement_id'>>): Promise<boolean> {
  if (quotation.status !== 'accepted') return false;
  if (!quotation.engagement_id) return true;
  const stages = (await must(supabaseAdmin.from('engagement_stages').select('stage_key, status').eq('engagement_id', quotation.engagement_id).eq('stage_key', 'sow'))) ?? [];
  return stages[0]?.status === 'locked';
}
