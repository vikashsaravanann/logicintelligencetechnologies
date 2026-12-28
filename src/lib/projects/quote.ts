/** Step 1 to step 2: the quotation of a project, from the price list or from the founder's own hands. */
import 'server-only';
import { formatPaise } from '@/config/catalog';
import { recordFailure } from '@/lib/ops/failure';
import { AUTO_LIMIT_PAISE } from '@/lib/orders/rules';
import { getQuotationById } from '@/lib/quotations/db';
import { TIMELINE_NOT_SET } from '@/lib/quotations/pricing';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { exactIlike } from '@/lib/supabase/exact-ilike';
import { must } from '@/lib/supabase/read';
import type { QuotationRecord } from '@/types/quotations';
import { KINDS, requirementsSchema, type Requirements } from './answers';
import { chatOf, loadProject, move, openNext, snap, stateIn, type Project } from './engine';
import { tellClient, tellFounder } from './news';
import { servicesFor } from './price';

/** The words of the client, short, for the founder who decides about the price. */
export const wishLines = (r: Requirements): string[] => [
  `${KINDS[r.kind]}: ${r.what.slice(0, 400)}`,
  r.points.length ? `Points: ${r.points.slice(0, 12).join('; ').slice(0, 600)}` : '',
  r.timeline ? `Wished time: ${r.timeline}` : '',
  r.notes ? `Notes: ${r.notes.slice(0, 300)}` : '',
].filter(Boolean);

/**
 * Makes the quotation from our price list. Up to the limit it goes out after ten minutes, above it the founder is asked;
 * both messages to him come from holdProjectQuotation. When nothing in the list fits, he makes the quotation himself.
 */
export async function quoteFromRequirements(p: Project, r: Requirements): Promise<'held' | 'asked' | 'by hand'> {
  const { row } = p, byHand = async (why: string) => {
    await tellFounder(row, `✍️ ${row.company_name} needs a quotation from you`, [why, ...wishLines(r), 'Please make it in Admin → Quotations for this project. It opens step 2 by itself.'], `by-hand:${p.steps.checklist.updated_at}`);
    return 'by hand' as const;
  };
  const services = servicesFor(r);
  if (!services) return byHand(r.enough === 'more' ? 'He needs more than our price list has.' : 'Nothing in our price list fits.');
  try {
    await dropOpenQuotations(row.id);
    const [{ createQuotationDraft }, { quotationLinesFor }, { holdProjectQuotation }] = await Promise.all([import('@/lib/quotations/db'), import('@/lib/omnichannel/deal'), import('@/lib/orders/service')]);
    // A care plan is offered after the handover, so its lines are not part of this price.
    const lines = quotationLinesFor(services).filter((l) => l.service_code.startsWith('SVC-')), chat = chatOf(row);
    const quote = await createQuotationDraft({
      engagement_id: row.id, client_id: row.client_id, company_name: row.company_name, recipient_name: row.contact_name, recipient_email: row.contact_email, recipient_phone: row.contact_phone,
      project_title: row.project_title, project_brief: r.what, timeline_estimate: TIMELINE_NOT_SET, currency: 'INR', internal_notes: `Made from the requirements of ${row.engagement_ref} with our price list.`, line_items: lines,
    });
    const order = await holdProjectQuotation({
      id: quote.id, ref: quote.quotation_ref, name: row.contact_name, company: row.company_name, email: row.contact_email, phone: row.contact_phone, paise: quote.total_payable_paise, title: row.project_title.slice(0, 160),
      why: [...wishLines(r), 'Price from our public list:', ...lines.map((l) => `- ${l.title}: ${formatPaise(l.quoted_unit_price_paise)}${l.unit === 'month' ? ' a month' : ''}`)].join('\n'),
      channel: chat?.channel ?? 'email', chatId: chat?.chatId ?? null, leadId: chat ? await sheetRow(chat.channel, chat.chatId) : null,
    });
    if (!order) throw new Error('The quotation could not be put in line.');
    return quote.total_payable_paise > AUTO_LIMIT_PAISE ? 'asked' : 'held';
  } catch (error) {
    await recordFailure('quotation from the requirements', error);
    // Nothing that was made half way goes out next to the quotation of the founder.
    await dropOpenQuotations(row.id).catch(() => undefined);
    return byHand('The quotation could not be made by itself.');
  }
}
async function sheetRow(channel: string, chatId: string): Promise<string | null> {
  const { data } = await supabaseAdmin.from('outreach_leads').select('id').eq('id', `chat-${channel}-${chatId}`.toLowerCase().slice(0, 160)).maybeSingle();
  return data?.id ?? null;
}

/** Only one quotation of a project counts. Earlier ones that nobody has accepted are put away, and none of them goes out later. */
export async function dropOpenQuotations(projectId: string, except?: string): Promise<void> {
  let query = supabaseAdmin.from('quotations').update({ status: 'archived', updated_at: new Date().toISOString() }).eq('engagement_id', projectId).in('status', ['draft', 'published', 'changes_requested', 'expired']);
  if (except) query = query.neq('id', except);
  const dropped = ((await must(query.select('id'))) ?? []) as { id: string }[];
  if (dropped.length) await must(supabaseAdmin.from('service_orders').update({ status: 'stopped' }).in('quotation_id', dropped.map((q) => q.id)).in('status', ['ask', 'held', 'sent']));
}

/** What the client may see: published, or later. The newest one counts. */
export async function quotationOf(projectId: string): Promise<QuotationRecord | null> {
  const row = await must(supabaseAdmin.from('quotations').select('id').eq('engagement_id', projectId).in('status', ['published', 'changes_requested', 'accepted', 'expired']).order('created_at', { ascending: false }).limit(1).maybeSingle());
  return row ? getQuotationById(row.id) : null;
}

/** A quotation that the founder made in Admin without choosing the project: exactly one project of this address waits for it. */
async function waitingProject(q: QuotationRecord): Promise<string | null> {
  const mine = ((await must(supabaseAdmin.from('client_engagements').select('id').ilike('contact_email', exactIlike(q.recipient_email.trim().toLowerCase())).eq('status', 'active').limit(20))) ?? []) as { id: string }[];
  if (!mine.length) return null;
  const waiting = ((await must(supabaseAdmin.from('engagement_stages').select('engagement_id, stage_key, status').in('engagement_id', mine.map((e) => e.id)).in('stage_key', ['checklist', 'proposal']).eq('status', 'under_review'))) ?? []) as { engagement_id: string }[];
  const ids = [...new Set(waiting.map((s) => s.engagement_id))];
  if (ids.length !== 1) return null;
  const linked = await must(supabaseAdmin.from('quotations').update({ engagement_id: ids[0] }).eq('id', q.id).is('engagement_id', null).select('id'));
  return linked?.length ? ids[0] : null;
}

/**
 * Runs after every quotation that is published, from wherever: step 1 is done and step 2 is open. Never throws, the
 * quotation is out in any case. The email with the price goes out separately, so here is only the workspace notice.
 */
export async function quotationPublished(quotationId: string): Promise<void> {
  try {
    const q = await getQuotationById(quotationId), id = q ? q.engagement_id ?? (await waitingProject(q)) : null;
    if (!q || !id || q.status !== 'published') return;
    let p = await loadProject(id);
    // After the signature the price stands.
    if (!p || !['locked', 'open', 'change'].includes(stateIn(p, 'sow')) || snap(p, 'sow').signedAt) return;
    await dropOpenQuotations(id, q.id);
    const asked = requirementsSchema.safeParse(snap(p, 'checklist').requirements).success;
    await move(p, { key: 'checklist', from: ['locked', 'available', 'in_progress', 'under_review', 'changes_requested'], to: asked ? 'approved' : 'not_applicable', by: 'system', action: 'quotation_published' });
    p = (await loadProject(id))!;
    const before = snap(p, 'proposal'), opened = await move(p, { key: 'proposal', from: ['locked', 'available', 'under_review', 'changes_requested'], to: 'available', snapshot: { quotationId: q.id, version: q.version_number, ...(before.ask && (before.ask as { by?: string }).by === 'client' ? { ask: null } : {}) }, by: 'system', action: 'quotation_published' });
    await openNext(id, 'checklist');
    if (!opened || (before.quotationId === q.id && before.version === q.version_number)) return;
    const reason = (before.ask as { by?: string; text?: string } | null)?.by === 'us' ? ` ${(before.ask as { text: string }).text}` : '';
    await tellClient(p.row, { step: 'proposal', title: 'Your quotation is ready', text: `The price for "${p.row.project_title}" is ${formatPaise(q.total_payable_paise)}.${reason} Please read it. You can accept it, or ask for a change.`, key: `quotation:${q.id}:${q.version_number}`, email: false });
  } catch (error) {
    await recordFailure('quotation of a project', error);
  }
}

/** The client wishes a change of the quotation: step 2 is our turn. The founder has his message from the quotation itself. */
export async function quotationChangeAsked(projectId: string, text: string): Promise<void> {
  try {
    const p = await loadProject(projectId);
    if (!p || !(await move(p, { key: 'proposal', from: ['available', 'in_progress'], to: 'under_review', snapshot: { ask: { by: 'client', text, at: new Date().toISOString() } }, by: 'client', action: 'change_asked' }))) return;
    await tellClient(p.row, { step: 'proposal', title: 'We have your wish for a change', text: 'Thank you. We change your quotation and send it to you again, usually within one working day.', category: 'message', key: `quotation-change:${p.steps.proposal.updated_at}` });
  } catch (error) {
    await recordFailure('change of a quotation', error);
  }
}
