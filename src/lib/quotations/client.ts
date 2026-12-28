/** What a client does with his quotation. The page /quotation/<token> and the step "Quotation" of a project use the same two functions. */
import 'server-only';
import { notifyFounder } from '@/lib/omnichannel/founder';
import type { QuotationRecord } from '@/types/quotations';
import { acceptQuotation, submitQuotationRevisionRequest } from './db';
import { formatPaiseToINR } from './pricing';

export interface Acceptance { name: string; email: string; designation?: string; company?: string; /** The total on his screen. */ totalPaise: number; ip: string | null; userAgent: string | null }

export async function acceptAsClient(quotation: QuotationRecord, who: Acceptance): Promise<{ ok: true; already: boolean } | { ok: false; error: string }> {
  const result = await acceptQuotation({
    quotationId: quotation.id, secureToken: quotation.secure_token ?? '', clientName: who.name.trim(), clientEmail: who.email.trim().toLowerCase(), clientDesignation: who.designation?.trim(), clientCompany: who.company?.trim() || quotation.company_name,
    expectedTotalPaise: Math.round(who.totalPaise), ipAddress: who.ip, userAgent: who.userAgent,
  });
  if (!result.success) return { ok: false, error: result.error || 'Your acceptance could not be saved. Please try again.' };
  const already = Boolean(result.alreadyAccepted);
  if (!already) await notifyFounder({ kind: 'quotation', event: 'accepted', reference: quotation.quotation_ref, customer: `${who.name.trim()}, ${quotation.company_name}`, total: formatPaiseToINR(quotation.total_payable_paise) }, `quotation-accepted:${quotation.id}`);
  // The project opens in the same step, also on a second call after a failed one. It never throws.
  const { openProjectForQuotation } = await import('@/lib/engagements/from-quotation');
  const project = await openProjectForQuotation(quotation.id);
  // The chat gets its link to the agreement only now, when the quotation points to its project.
  if (project.ok ? project.welcomed || (project.leftAlone && !already) : !already) {
    const { projectNews } = await import('@/lib/orders/service');
    await projectNews({ quotationId: quotation.id }, 'accepted', 0, '', 'agreement');
  }
  return { ok: true, already };
}

export async function askChangeAsClient(quotation: QuotationRecord, who: { name: string; email: string; notes: string }): Promise<{ ok: true; requestId?: string } | { ok: false; error: string }> {
  const name = who.name || quotation.recipient_name, notes = who.notes.trim();
  const result = await submitQuotationRevisionRequest(quotation.id, { name, email: who.email || quotation.recipient_email, notes });
  if (!result.success) return { ok: false, error: result.error || 'Your notes could not be saved. Please try again.' };
  await notifyFounder({ kind: 'quotation', event: 'changes', reference: quotation.quotation_ref, customer: `${name}, ${quotation.company_name}`, total: formatPaiseToINR(quotation.total_payable_paise), notes }, `quotation-changes:${result.requestId ?? quotation.id}`);
  if (quotation.engagement_id) {
    const { quotationChangeAsked } = await import('@/lib/projects/quote');
    await quotationChangeAsked(quotation.engagement_id, notes);
  }
  return { ok: true, requestId: result.requestId };
}
