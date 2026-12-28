import 'server-only';
import { z } from 'zod';
import { formatPaise } from '@/config/catalog';
import { COMPANY } from '@/config/company';
import { projectPrice } from '@/lib/engagements/project-record';
import { PLAIN_STEP } from '@/lib/engagements/types';
import { recordFailure } from '@/lib/ops/failure';
import { getQuotationById } from '@/lib/quotations/db';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { must } from '@/lib/supabase/read';
import { FILE_NAME, firstProblem } from './answers';
import { loadProject, move, openNext, snap, stateIn, todayKey, writeMeta, type Project } from './engine';
import { tellChat, tellClient } from './news';
import { dropOpenQuotations } from './quote';
import { STEP_KEYS, isFinished, stepOfKey, type StepKey } from './steps';

const text = (max: number) => z.string().trim().max(max);
const step = z.enum(STEP_KEYS as [StepKey, ...StepKey[]]);
const webLink = text(400).refine((v) => v === '' || /^https:\/\/\S+$/.test(v), 'A link must start with https://');
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();

export const founderActSchema = z.discriminatedUnion('do', [
  /** Without a step: the step that waits for us. */
  z.object({ do: z.literal('approve'), step: step.optional() }),
  z.object({ do: z.literal('askChange'), text: text(2000).min(2, 'Write what should change.'), step: step.optional() }),
  z.object({
    do: z.literal('progress'),
    percent: z.number().int().min(0).max(100).optional(),
    note: text(2000).optional(),
    rows: z.array(z.object({ title: text(200).min(1), details: text(1500).default(''), status: z.enum(['done', 'now', 'later']) })).max(60).optional(),
    link: webLink.optional(),
    /** Names of uploaded files. */
    pictures: z.array(z.string().regex(FILE_NAME)).max(20).optional(),
  }),
  z.object({ do: z.literal('ready'), link: webLink.optional(), note: text(2000).optional() }),
  z.object({ do: z.literal('plan'), rows: z.array(z.object({ title: text(200).min(1), details: text(1500).default(''), until: day.default(null) })).min(1).max(60) }),
  z.object({ do: z.literal('handover'), rows: z.array(z.object({ title: text(200).min(1), details: text(1500).default('') })).max(60), note: text(3000).default('') }),
  z.object({ do: z.literal('changePrice'), paise: z.number().int().min(100).max(100_000_000), reason: text(1000).min(3, 'Write the reason for the new price.') }),
  z.object({ do: z.literal('message'), text: text(3000).min(1) }),
  z.object({ do: z.literal('finish') }),
  z.object({ do: z.literal('reopen'), step }),
]);
export type FounderAct = z.input<typeof founderActSchema>;
export interface FounderAnswer { ok: boolean; text: string }

const yes = (text: string): FounderAnswer => ({ ok: true, text }), no = (text: string): FounderAnswer => ({ ok: false, text });
const now = () => new Date().toISOString();
type Act = z.output<typeof founderActSchema>;
type Of<D extends Act['do']> = Extract<Act, { do: D }>;

/**
 * One order of the founder for a project, from Admin or from WhatsApp. by: who gives it (an email address, or "founder on
 * WhatsApp"). The caller has checked that it is he: there is no session here. The same order twice does nothing more.
 */
export async function founderAct(ref: string, act: FounderAct, by: string): Promise<FounderAnswer> {
  const parsed = founderActSchema.safeParse(act);
  if (!parsed.success) return no(firstProblem(parsed.error));
  try {
    const p = await loadProject(ref);
    if (!p) return no('I could not find this project.');
    const a = parsed.data;
    switch (a.do) {
      case 'approve': {
        // The same OK twice must not approve the step after it: these two need their own word.
        const key = a.step ?? todayKey(p);
        if (!a.step && (key === 'development' || key === 'handover')) return no(key === 'development' ? 'We are building now. Say READY when the client can check it.' : 'The client closes the project himself. Say FINISH if you want to do it.');
        return await approve(p, key, by);
      }
      case 'askChange': return await askChange(p, a, by);
      case 'progress': return await progress(p, a, by);
      case 'ready': return await ready(p, a, by);
      case 'plan': return await plan(p, a, by);
      case 'handover': return await handover(p, a, by);
      case 'changePrice': return await changePrice(p, a, by);
      case 'message': return await message(p, a, by);
      case 'finish': return await finish(p, by);
      case 'reopen': return await reopen(p, a.step, by);
    }
  } catch (error) {
    await recordFailure(`project: founder ${act.do}`, error);
    return no(`That did not work: ${error instanceof Error ? error.message : 'please try again.'}`);
  }
}

const slip = () => no('The project has just changed. Please look at it and try again.');

async function approve(p: Project, key: StepKey, by: string): Promise<FounderAnswer> {
  const title = stepOfKey(key).title, state = stateIn(p, key);
  if (isFinished(state)) {
    await openNext(p.row.id, key);
    return yes(`“${title}” is done already.`);
  }
  if (key === 'checklist' || key === 'proposal') return no('This step goes on by itself: as soon as you send the quotation, and as soon as the client accepts it.');
  if (key === 'initial-invoice' || key === 'final-payment') return no('A payment is recorded in Admin with its reference. An online payment comes by itself.');
  if (key === 'delivery-acceptance') return no('Only the client can accept the result.');
  if (key === 'handover') return finish(p, by);
  if (key === 'development') return ready(p, { do: 'ready' }, by);
  if (key === 'sow') {
    if (state !== 'waiting' || !snap(p, 'sow').signedAt) return no('The client has not signed yet.');
    if (await move(p, { key, from: ['under_review', 'submitted'], to: 'approved', by, action: 'agreement_confirmed' })) {
      await openNext(p.row.id, key);
      const amount = rupees(projectPrice(p.row).depositFormatted);
      await tellClient(p.row, { step: 'initial-invoice', title: 'Your agreement is confirmed', key: `confirmed:${p.steps.sow.updated_at}`, text: `The next step is the advance payment of ${amount}. As soon as it is there, we start.` });
      await tellChat(p.row, 'milestone', 'initial-invoice', PLAIN_STEP['initial-invoice']);
      return yes(`The agreement is confirmed. The client can pay ${amount} now, and I have told him.`);
    }
    return slip();
  }
  // Onboarding: he has sent the form and forgotten the button, or we start without it.
  if (state === 'locked') return no('The advance payment is not there yet.');
  if (!(await move(p, { key: 'onboarding', from: ['available', 'in_progress', 'changes_requested', 'under_review'], to: 'approved', by, action: 'start' }))) return slip();
  await openNext(p.row.id, 'onboarding');
  await tellClient(p.row, { step: 'development', title: 'We start with your project', category: 'milestone', key: `started:${p.steps.onboarding.updated_at}`, text: 'We are building now. You see the progress in your project at any time, and we write to you when it is ready for you to check.' });
  return yes('The development is open, and I have told the client.');
}
const rupees = (formatted: string) => formatted.replace(/\.00$/, '');

async function askChange(p: Project, a: Of<'askChange'>, by: string): Promise<FounderAnswer> {
  const key = a.step ?? todayKey(p), title = stepOfKey(key).title;
  if (!['checklist', 'sow', 'onboarding'].includes(key)) return no('You can ask for a change of the requirements, the agreement and the onboarding. For everything else, write him a message.');
  if ((snap(p, key).ask as { text?: string } | null)?.text === a.text && stateIn(p, key) === 'change') return yes('He has this already.');
  if (!['open', 'waiting', 'change'].includes(stateIn(p, key))) return no(`“${title}” is not open.`);
  if (key === 'checklist') await dropOpenQuotations(p.row.id);
  const at = now();
  // A signature that we send back does not count any more: he signs the corrected agreement again.
  const snapshot = { ask: { by: 'us', text: a.text, at }, ...(key === 'sow' ? { signedAt: null, signerName: null, signatureDigest: null, signedAgreement: null } : {}) };
  if (!(await move(p, { key, from: ['available', 'in_progress', 'under_review', 'submitted', 'changes_requested'], to: 'changes_requested', snapshot, by, action: 'change_asked' }))) return slip();
  await tellClient(p.row, { step: key, title: `Please change something: ${title}`, key: `ask:${key}:${at}`, text: `${a.text}\n\nPlease open the step, change it and send it again.` });
  await tellChat(p.row, 'milestone', key, `${title}: ${a.text}`.slice(0, 300));
  return yes(`The client is asked to change “${title}”.`);
}

type Progress = { percent?: number; note?: string; rows?: unknown[]; link?: string; pictures?: string[]; updatedAt?: string };
async function progress(p: Project, a: Of<'progress'>, by: string): Promise<FounderAnswer> {
  const { do: _do, ...given } = a, change = Object.fromEntries(Object.entries(given).filter(([, v]) => v !== undefined));
  if (!Object.keys(change).length) return no('What is new? A percent, a note, a link or a picture.');
  if (stateIn(p, 'development') === 'locked') return no('The development is not open yet.');
  const before = (snap(p, 'development').progress ?? {}) as Progress;
  if (Object.entries(change).every(([k, v]) => JSON.stringify(before[k as keyof Progress]) === JSON.stringify(v))) return yes('This stands there already.');
  const at = now(), next: Progress = { ...before, ...change, updatedAt: at }, status = p.steps.development.status;
  if (!(await move(p, { key: 'development', from: [status], to: status, snapshot: { progress: next }, by, action: 'progress' }))) return slip();
  if (stateIn(p, 'development') === 'waiting') {
    const words = [next.percent !== undefined ? `${next.percent} percent are done.` : '', a.note ?? '', a.link ? 'There is a preview for you.' : '', a.pictures && a.pictures.length > (before.pictures?.length ?? 0) ? 'There are new pictures.' : ''].filter(Boolean).join(' ');
    // Every step shows in the workspace. An email only when there is something to read or to look at.
    const worth = Boolean(a.note || a.link || (a.pictures && a.pictures.length > (before.pictures?.length ?? 0)));
    await tellClient(p.row, { step: 'development', title: 'News about your project', category: 'milestone', key: `progress:${at}`, text: words || 'The list of the work is up to date.', email: worth });
    if (worth) await tellChat(p.row, 'milestone', 'development', words.slice(0, 300));
  }
  return yes(`Saved${next.percent !== undefined ? `: ${next.percent} percent` : ''}. The client sees it now.`);
}

async function ready(p: Project, a: Of<'ready'>, by: string): Promise<FounderAnswer> {
  const state = stateIn(p, 'development');
  if (state === 'locked') return no('The development is not open yet.');
  if (isFinished(state) && stateIn(p, 'delivery-acceptance') !== 'locked' && p.steps['delivery-acceptance'].status !== 'changes_requested') return yes('The client has it already.');
  const old = (snap(p, 'development').progress ?? {}) as Progress, link = a.link ?? old.link ?? '';
  const rows = (old.rows as { status?: string }[] | undefined)?.map((r) => ({ ...r, status: 'done' }));
  await move(p, { key: 'development', from: ['in_progress', 'available', 'under_review', 'changes_requested'], to: 'approved', snapshot: { progress: { ...old, ...(rows ? { rows } : {}), percent: 100, updatedAt: now() } }, by, action: 'ready' });
  const fresh = (await loadProject(p.row.id))!, at = now();
  const opened = await move(fresh, { key: 'delivery-acceptance', from: ['locked', 'changes_requested'], to: 'available', snapshot: { delivery: { link, note: a.note ?? '' }, ask: null }, by, action: 'ready' });
  await openNext(p.row.id, 'development');
  if (!opened) return yes('The client has it already.');
  await tellClient(p.row, { step: 'delivery-acceptance', title: 'Your project is ready for you', key: `ready:${at}`, text: `${a.note ? `${a.note}\n\n` : ''}Please look at the result. If everything is right, tick the points and accept it. If something is not right, write what we should change.` });
  await tellChat(p.row, 'milestone', 'delivery-acceptance', PLAIN_STEP['delivery-acceptance']);
  return yes(`The client can check the result now.${link ? '' : ' There is no link to look at yet. You can send one with the progress.'}`);
}

async function plan(p: Project, a: Of<'plan'>, by: string): Promise<FounderAnswer> {
  if (JSON.stringify(snap(p, 'onboarding').plan) === JSON.stringify(a.rows)) return yes('This plan stands there already.');
  const status = p.steps.onboarding.status, dev = (snap(p, 'development').progress ?? {}) as Progress;
  if (!(await move(p, { key: 'onboarding', from: [status], to: status, snapshot: { plan: a.rows }, by, action: 'plan' }))) return slip();
  if (Array.isArray(dev.rows)) {
    // The list of the development follows the plan, and what is done stays done.
    const old = dev.rows as { title: string; status: string }[], rows = a.rows.map((r) => ({ title: r.title, details: r.details, status: old.find((o) => o.title === r.title)?.status ?? 'later' }));
    await move(p, { key: 'development', from: [p.steps.development.status], to: p.steps.development.status, snapshot: { progress: { ...dev, rows, updatedAt: now() } }, by, action: 'plan' });
  }
  if (isFinished(stateIn(p, 'onboarding'))) await tellClient(p.row, { step: 'development', title: 'The plan of the work has changed', category: 'milestone', key: `plan:${now()}`, text: 'Please have a look at the new plan in your project.' });
  return yes('The plan is saved. The client sees it now.');
}

async function handover(p: Project, a: Of<'handover'>, by: string): Promise<FounderAnswer> {
  const status = p.steps.handover.status, value = { rows: a.rows, note: a.note };
  if (JSON.stringify(snap(p, 'handover').handover) === JSON.stringify(value)) return yes('This stands there already.');
  if (!(await move(p, { key: 'handover', from: [status], to: status, snapshot: { handover: value }, by, action: 'handover' }))) return slip();
  if (stateIn(p, 'handover') === 'open') await tellClient(p.row, { step: 'handover', title: 'News in your handover', key: `handover:${now()}`, text: a.note || 'We have added what belongs to you now. Please have a look.' });
  return yes(status === 'locked' ? 'Saved. The client sees it when everything is paid.' : 'Saved. The client sees it now.');
}

/** A new total for the same work: a new state of the quotation, which the client has to accept again. The client pays exactly this sum. */
async function changePrice(p: Project, a: Of<'changePrice'>, by: string): Promise<FounderAnswer> {
  if (snap(p, 'sow').signedAt || !['locked', 'open', 'change'].includes(stateIn(p, 'sow'))) return no('The agreement is signed. The price can only change before that.');
  const { data } = await supabaseAdmin.from('quotations').select('id').eq('engagement_id', p.row.id).in('status', ['draft', 'published', 'changes_requested', 'accepted', 'expired']).order('created_at', { ascending: false }).limit(1).maybeSingle();
  let q = data ? await getQuotationById(data.id) : null;
  if (!q) return no('This project has no quotation yet. Please make one in Admin first.');
  if (q.total_payable_paise === a.paise) return yes(`The price is ${formatPaise(a.paise)} already.`);
  if (q.tax_paise > 0) return no('This quotation has tax. Please change it in Admin → Quotations.');
  const { duplicateQuotation, getQuotationLineItems, publishQuotation, saveQuotationLineItems } = await import('@/lib/quotations/db');
  const lines = await getQuotationLineItems(q.id), paid = lines.filter((l) => l.is_selected && !l.included_at_no_additional_charge && l.quantity === 1), subtotal = lines.filter((l) => l.is_selected).reduce((n, l) => n + l.extended_amount_paise, 0);
  const main = [...paid].sort((x, y) => y.extended_amount_paise - x.extended_amount_paise)[0], unit = (main?.extended_amount_paise ?? 0) + (a.paise - subtotal);
  if (!main || unit <= 0) return no('This price does not fit the lines of the quotation. Please change it in Admin → Quotations.');
  const wasOut = q.status !== 'draft', founderId = ((await must(supabaseAdmin.from('profiles').select('id').eq('role', 'super_admin').order('created_at', { ascending: true }).limit(1).maybeSingle())) as { id: string } | null)?.id;
  if (!founderId) return no('I could not find your admin account. Please change the price in Admin → Quotations.');
  if (q.status === 'accepted' || q.status === 'expired') {
    const copy = await duplicateQuotation(q.id, founderId);
    await must(supabaseAdmin.from('quotations').update({ project_title: q.project_title }).eq('id', copy.id));
    await must(supabaseAdmin.from('quotations').update({ status: 'archived', updated_at: now() }).eq('id', q.id));
    // His acceptance was for the old price: step 2 is open again, and step 3 waits.
    await must(supabaseAdmin.from('engagement_stages').update({ status: 'locked', completed_at: null, updated_at: now() }).eq('engagement_id', p.row.id).in('stage_key', ['proposal', 'sow']));
    await writeMeta(p.row.id, (meta) => ({ ...meta, accepted_quotation_id: null, proposal_released: false }));
    q = (await getQuotationById(copy.id))!;
  }
  // One discount and one new line price would be two reasons for the same sum: the new price stands alone.
  await must(supabaseAdmin.from('quotations').update({ discount_paise: 0, discount_label: null, applied_coupon_code: null }).eq('id', q.id));
  const items = await getQuotationLineItems(q.id), at = items.findIndex((l) => l.title === main.title && l.is_selected);
  await saveQuotationLineItems(q.id, items.map((l, i) => (i === at ? { ...l, quoted_unit_price_paise: unit } : l)));
  await must(supabaseAdmin.from('service_orders').update({ total_paise: a.paise, first_paise: Math.ceil(a.paise / 2) }).eq('quotation_id', q.id).in('status', ['ask', 'held']));
  const proposal = (await loadProject(p.row.id))!;
  await move(proposal, { key: 'proposal', from: [proposal.steps.proposal.status], to: proposal.steps.proposal.status, snapshot: { ask: { by: 'us', text: a.reason, at: now() } }, by, action: 'price_changed' });
  if (!wasOut) return yes(`The price is ${formatPaise(a.paise)} now. The quotation is not out yet: it goes out as planned, or answer SEND.`);
  const quote = await publishQuotation(q.id, founderId), { sendQuotationEmail } = await import('@/lib/email/send-quotation-email');
  const sent = await sendQuotationEmail({ quotation: quote, customMessage: a.reason, selectedServicesCount: items.filter((l) => l.is_selected).length });
  await tellChat(p.row, 'milestone', 'proposal', `${PLAIN_STEP.proposal}: ${formatPaise(a.paise)}. ${a.reason}`.slice(0, 300));
  return yes(`The new price is ${formatPaise(a.paise)}. ${sent.success ? 'The client has the new quotation by email.' : 'The email did not go out. The client sees the price in his project.'}`);
}

async function message(p: Project, a: Of<'message'>, by: string): Promise<FounderAnswer> {
  const { postStaffReplyMessage } = await import('@/lib/client-portal/messages');
  // The same message twice within ten minutes is one message.
  const { data: twin } = await supabaseAdmin.from('client_notifications').select('id').eq('engagement_ref', p.row.engagement_ref).eq('message', a.text).gte('created_at', new Date(Date.now() - 600_000).toISOString()).limit(1).maybeSingle();
  if (twin) return yes('He has this message already.');
  await postStaffReplyMessage({ clientEmail: p.row.contact_email, staffEmail: by.includes('@') ? by : COMPANY.email, staffName: COMPANY.founder.name, staffRole: 'Founder', content: a.text });
  await tellClient(p.row, { step: todayKey(p), title: 'A message for you', category: 'message', key: `message:${now()}`, text: a.text });
  await tellChat(p.row, 'milestone', todayKey(p), a.text.slice(0, 500));
  return yes('The client has your message.');
}

async function finish(p: Project, by: string): Promise<FounderAnswer> {
  if (stateIn(p, 'handover') === 'locked') return no('The project is not at the handover yet. Everything before it has to be done and paid first.');
  if (isFinished(stateIn(p, 'handover'))) return yes('This project is complete already.');
  if (!(await move(p, { key: 'handover', from: ['available', 'in_progress', 'under_review', 'changes_requested'], to: 'completed', by, action: 'finished' }))) return slip();
  await openNext(p.row.id, 'handover');
  const { finished } = await import('./client-actions');
  await finished(p, 'You have closed it yourself.', false);
  return yes('The project is complete, and I have told the client.');
}

/** Opens a finished step again. The steps after it wait until it is done. Money and signatures stand. */
async function reopen(p: Project, key: StepKey, by: string): Promise<FounderAnswer> {
  const title = stepOfKey(key).title;
  if (['proposal', 'sow', 'initial-invoice', 'final-payment'].includes(key)) return no('A quotation, a signature or a payment that is done stays as it is. You can change the price before the signature.');
  if (key === 'checklist' && isFinished(stateIn(p, 'proposal'))) return no('The quotation is accepted already. Please write him a message.');
  if (!isFinished(stateIn(p, key))) return yes(`“${title}” is open already.`);
  const at = now(), later = STEP_KEYS.slice(STEP_KEYS.indexOf(key) + 1).filter((k) => !isFinished(stateIn(p, k)) || ['delivery-acceptance', 'handover'].includes(k));
  if (key === 'checklist') await dropOpenQuotations(p.row.id);
  if (!(await move(p, { key, from: [p.steps[key].status], to: key === 'development' ? 'in_progress' : 'available', snapshot: { ask: null, ...(key === 'delivery-acceptance' ? { accepted: null } : key === 'handover' ? { confirmedAt: null } : {}) }, by, action: 'reopened' }))) return slip();
  if (later.length) await must(supabaseAdmin.from('engagement_stages').update({ status: 'locked', completed_at: null, updated_at: at }).eq('engagement_id', p.row.id).in('stage_key', later));
  await must(supabaseAdmin.from('client_engagements').update({ current_stage: key, status: 'active', updated_at: at }).eq('id', p.row.id));
  await tellClient(p.row, { step: key, title: `Open again: ${title}`, category: key === 'development' ? 'milestone' : 'action_required', key: `reopen:${key}:${at}`, text: key === 'development' ? 'We are working on your project again. We write to you as soon as you can check it.' : `The step “${title}” of your project is open again. Please have a look.` });
  return yes(`“${title}” is open again.`);
}

/** The founder's answer to a request for a correction. */
export async function answerCorrection(id: string, state: 'done' | 'declined', answer: string, by: string): Promise<FounderAnswer> {
  try {
    const c = (await must(supabaseAdmin.from('client_identity_change_requests').update({ status: state === 'done' ? 'approved' : 'rejected', review_notes: answer.trim().slice(0, 2000) || null, reviewed_by: by, reviewed_at: now() }).eq('id', id).eq('status', 'pending').select('engagement_id, current_value, proposed_value').maybeSingle())) as { engagement_id: string; current_value: string | null; proposed_value: string } | null;
    if (!c) return yes('This request is answered already.');
    const p = await loadProject(c.engagement_id);
    if (p) await tellClient(p.row, { step: 'correction', title: state === 'done' ? 'Your correction is done' : 'About your correction', category: 'message', key: `correction-answer:${id}`, text: `${answer.trim() || (state === 'done' ? 'We have changed it.' : 'We could not change this.')}\n\nYour request: ${c.proposed_value}` });
    return yes('The client has your answer.');
  } catch (error) {
    await recordFailure('project: answer to a correction', error);
    return no('Your answer could not be saved. Please try again.');
  }
}
