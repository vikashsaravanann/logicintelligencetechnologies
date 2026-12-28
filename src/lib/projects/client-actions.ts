/**
 * What the client does in his project. Only the client himself: the Super Admin and staff may look at the pages, but they
 * never accept, sign or pay in his name. Each action may come twice (a double click, a second tab): it counts once.
 */
import 'server-only';
import crypto from 'node:crypto';
import { rateLimit } from '@/lib/ai/rate-limit';
import { openEngagement, type Viewer } from '@/lib/engagements/access';
import { confirmSignedAgreement } from '@/lib/engagements/from-quotation';
import { projectPrice, releasedProposal, sowChapters } from '@/lib/engagements/project-record';
import { COMPANY } from '@/config/company';
import { HOST, looksSecret } from '@/config/website-intake';
import { recordFailure } from '@/lib/ops/failure';
import { getQuotationById, getQuotationLineItems } from '@/lib/quotations/db';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { must } from '@/lib/supabase/read';
import { newTicketRef } from '@/lib/support/ticket-ref';
import { REACH, TEXTS, acceptQuotationSchema, correctionSchema, deliverySchema, firstProblem, handoverSchema, messageSchema, onboardingSchema, requirementsSchema, signSchema, ticketSchema, type Answer, type Onboarding } from './answers';
import { loadProject, move, openNext, snap, stateIn, todayKey, writeMeta, type Project } from './engine';
import { tellChat, tellClient, tellFounder, tellStaff } from './news';
import { planFrom } from './price';
import { quotationOf, quoteFromRequirements } from './quote';
import { isFinished, stepOfKey, stepOfSlug, type StepKey } from './steps';
import { pointsOf, workOf } from './view';

export type { Answer } from './answers';
export interface Caller { ip: string | null; userAgent: string | null }
/** status: the number for the browser (200, 400, 401, 403, 404, 409). */
export type Result = Answer & { status: number };

const no = (status: number, error: string): Result => ({ ok: false, status, error });
const TWICE = 'This step has moved on already. Please look at the page again.';
async function done(id: string): Promise<Result> {
  const p = await loadProject(id);
  return { ok: true, status: 200, next: stepOfKey(p ? todayKey(p) : 'checklist').slug };
}
const now = () => new Date().toISOString();

type Opened = { p: Project; viewer: Viewer } | { stop: Result };
async function asClient(ref: string): Promise<Opened> {
  const open = await openEngagement(ref);
  // The same answer for a project that is not there and for one of somebody else.
  if (!open) return { stop: no(404, 'We could not find this project in your account. Please sign in with the address that we write to.') };
  if (open.viewer.kind !== 'client') return { stop: no(403, 'You look at this project as our team. Only the client can do this.') };
  if (!(await rateLimit(`project-act:${open.viewer.userId}`, 40, 10 * 60_000))) return { stop: no(429, 'Too many tries. Please wait a few minutes.') };
  const p = await loadProject(open.row.id);
  return p ? { p, viewer: open.viewer } : { stop: no(404, 'Project not found.') };
}

type Action = (p: Project, body: unknown, viewer: Viewer, caller: Caller) => Promise<Result>;

// ── Step 1 ───────────────────────────────────────────────────────────────────

const sendRequirements: Action = async (p, body) => {
  if (isFinished(stateIn(p, 'checklist')) || stateIn(p, 'checklist') === 'waiting') return done(p.row.id);
  const r = requirementsSchema.safeParse(body);
  if (!r.success) return no(400, firstProblem(r.error));
  if (!(await move(p, { key: 'checklist', from: ['available', 'in_progress', 'changes_requested'], to: 'under_review', snapshot: { requirements: r.data, ask: null }, by: 'client', action: 'requirements_sent' }))) return done(p.row.id);
  const fresh = (await loadProject(p.row.id))!, at = fresh.steps.checklist.updated_at;
  await writeMeta(p.row.id, (meta) => (meta.kind === r.data.kind ? null : { ...meta, kind: r.data.kind }));
  // The founder hears it together with the price: from the quotation in line, or because he has to make it himself.
  const way = await quoteFromRequirements(fresh, r.data);
  await tellClient(p.row, { step: 'checklist', title: 'We have your requirements', category: 'milestone', key: `requirements:${at}`, text: `Thank you. ${way === 'held' ? 'We are preparing your quotation. You get it here and by email in about ten minutes.' : 'We calculate the price in person. You get the quotation here and by email, usually within one working day.'}` });
  await tellStaff(p.row, 'checklist', 'The client has sent his requirements', `requirements:${at}`);
  return done(p.row.id);
};

// ── Step 2 ───────────────────────────────────────────────────────────────────

const acceptQuotation: Action = async (p, body, viewer, caller) => {
  if (isFinished(stateIn(p, 'proposal'))) return done(p.row.id);
  const a = acceptQuotationSchema.safeParse(body);
  if (!a.success) return no(400, firstProblem(a.error));
  const q = await quotationOf(p.row.id);
  if (!q || (stateIn(p, 'proposal') !== 'open' && q.status !== 'accepted')) return no(409, TWICE);
  if (q.valid_until && Date.parse(q.valid_until) < Date.now() && q.status !== 'accepted') return no(409, 'This quotation is too old. Please press “Ask for a change”, and we send you a new one.');
  const { acceptAsClient } = await import('@/lib/quotations/client');
  const r = await acceptAsClient(q, { name: a.data.name, email: viewer.email, designation: a.data.designation, totalPaise: a.data.totalPaise, ip: caller.ip, userAgent: caller.userAgent });
  return r.ok ? done(p.row.id) : no(409, r.error);
};
const askQuotationChange: Action = async (p, body, viewer) => {
  if (stateIn(p, 'proposal') === 'waiting') return done(p.row.id);
  const m = messageSchema.safeParse(body);
  if (!m.success) return no(400, firstProblem(m.error));
  const q = await quotationOf(p.row.id);
  if (!q || stateIn(p, 'proposal') !== 'open') return no(409, TWICE);
  const { askChangeAsClient } = await import('@/lib/quotations/client');
  const r = await askChangeAsClient(q, { name: p.row.contact_name, email: viewer.email, notes: m.data.text });
  return r.ok ? done(p.row.id) : no(409, r.error);
};

// ── Step 3 ───────────────────────────────────────────────────────────────────

const signAgreement: Action = async (p, body, viewer, caller) => {
  if (snap(p, 'sow').signedAt && ['done', 'waiting'].includes(stateIn(p, 'sow'))) {
    // An earlier run may have been cut off after the signature.
    await confirmSignedAgreement(p.row.id);
    return done(p.row.id);
  }
  const s = signSchema.safeParse(body);
  if (!s.success) return no(400, firstProblem(s.error));
  const proposal = releasedProposal(p.row), price = projectPrice(p.row);
  if (!proposal || !price.isPriced || !['open', 'change'].includes(stateIn(p, 'sow'))) return no(409, 'The agreement is not ready yet. Please accept the quotation first.');
  // The text and the prices as they are at this moment. The time and the fingerprint come from our server.
  const record = { signerName: s.data.name, signerTitle: s.data.role, signerEmail: viewer.email, signedAt: now(), ip: caller.ip, userAgent: caller.userAgent, signedAgreement: { chapters: sowChapters(p.row, proposal, price), total: price.totalFormatted, deposit: price.depositFormatted, settlement: price.settlementFormatted } };
  const signatureDigest = crypto.createHash('sha256').update(JSON.stringify(record)).digest('hex');
  if (!(await move(p, { key: 'sow', from: ['available', 'in_progress', 'changes_requested'], to: 'under_review', snapshot: { ...record, signatureDigest, ask: null }, by: viewer.email, action: 'agreement_signed' }))) return done(p.row.id);
  const confirmed = await confirmSignedAgreement(p.row.id);
  await tellClient(p.row, confirmed
    ? { step: 'initial-invoice', title: 'The agreement is signed', key: `signed:${record.signedAt}`, text: `Thank you. The next step is the advance payment of ${price.depositFormatted.replace(/\.00$/, '')}. As soon as it is there, we start.` }
    : { step: 'sow', title: 'We have your signature', category: 'milestone', key: `signed:${record.signedAt}`, text: 'Thank you. We confirm it, usually within one working day. Then the advance payment opens, and we write to you.' });
  await tellChat(p.row, 'signed', confirmed ? 'initial-invoice' : 'sow');
  await tellFounder(p.row, `✍️ ${p.row.company_name} has signed the agreement`, [`${s.data.name}, ${s.data.role}`, `Total: ${price.totalFormatted.replace(/\.00$/, '')}`, confirmed ? 'The advance payment is open. You do not have to do anything.' : 'Please confirm the signature. Then the advance payment opens.'], `signed:${record.signedAt}`);
  return done(p.row.id);
};

// ── Step 5 ───────────────────────────────────────────────────────────────────

const accessLine = (a: Onboarding['access']): string => {
  if (!a.needed) return 'Access: not needed, there is no website yet.';
  const helper = a.helper?.name || a.helper?.contact ? ` Call the person who looks after it: ${a.helper.name} ${a.helper.contact}.` : '';
  return `Access: ${a.url || 'website'}${a.host ? `, ${HOST[a.host]}` : ''}, ${a.invited ? 'he has invited us, please look into the mailbox' : 'no invitation yet'}.${helper}`;
};
const sendOnboarding: Action = async (p, body) => {
  if (!['open', 'change'].includes(stateIn(p, 'onboarding'))) return isFinished(stateIn(p, 'onboarding')) ? done(p.row.id) : no(409, 'This step opens after the advance payment.');
  const o = onboardingSchema.safeParse(body);
  if (!o.success) return no(400, firstProblem(o.error));
  const before = snap(p, 'onboarding'), first = !before.onboarding, q = (p.row.metadata as { accepted_quotation_id?: string }).accepted_quotation_id;
  const quotation = q ? await getQuotationById(q) : null, scope = quotation ? [] : await workOf(p, null);
  const lines = quotation ? await getQuotationLineItems(quotation.id) : scope.map((s) => ({ title: s.title, scope_summary: s.scope, deliverables: s.deliverables, is_selected: true, unit: 'project', service_code: 'SVC' }));
  // A plan that the founder has written himself stays.
  const plan = (before.plan as unknown[] | undefined)?.length ? before.plan : planFrom(lines, quotation?.timeline_estimate, new Date());
  if (!(await move(p, { key: 'onboarding', from: ['available', 'in_progress', 'changes_requested'], to: 'in_progress', snapshot: { onboarding: o.data, plan, ask: null }, by: 'client', action: 'onboarding_sent' }))) return done(p.row.id);
  if (first) {
    const c = o.data.contact;
    await tellFounder(p.row, `📋 ${p.row.company_name} has sent the onboarding`, [`Contact: ${c.name}, ${c.phone || c.email}, best by ${REACH[c.reach]}`, `Texts: ${TEXTS[o.data.texts]}`, o.data.files.length ? `${o.data.files.length} files are in the project.` : '', accessLine(o.data.access), 'He sees the plan now and presses “Yes, start”. You can change the plan in Admin.'], 'onboarding');
    await tellStaff(p.row, 'onboarding', 'The client has sent the onboarding', 'onboarding');
  }
  return done(p.row.id);
};
const startWork: Action = async (p) => {
  const state = stateIn(p, 'onboarding');
  if (state === 'locked') return no(409, 'This step opens after the advance payment.');
  if (!isFinished(state) && !snap(p, 'onboarding').onboarding) return no(409, 'Please send the form first.');
  const moved = await move(p, { key: 'onboarding', from: ['available', 'in_progress', 'changes_requested'], to: 'approved', by: 'client', action: 'start' });
  await openNext(p.row.id, 'onboarding');
  if (moved) {
    await tellClient(p.row, { step: 'development', title: 'We start with your project', category: 'milestone', key: `started:${p.steps.onboarding.updated_at}`, text: 'Thank you. We are building now. You see the progress in your project at any time, and we write to you when it is ready for you to check.' });
    await tellFounder(p.row, `🚀 ${p.row.company_name} said: yes, start`, ['The development is open. Write the progress in Admin or here.'], `started:${p.steps.onboarding.updated_at}`);
    await tellStaff(p.row, 'development', 'The project starts', 'started');
  }
  return done(p.row.id);
};

// ── Step 7 and 9 ─────────────────────────────────────────────────────────────

const acceptDelivery: Action = async (p, body, viewer, caller) => {
  if (isFinished(stateIn(p, 'delivery-acceptance'))) {
    await openNext(p.row.id, 'delivery-acceptance');
    return done(p.row.id);
  }
  const d = deliverySchema.safeParse(body);
  if (!d.success) return no(400, firstProblem(d.error));
  if (stateIn(p, 'delivery-acceptance') !== 'open') return no(409, TWICE);
  const quotation = (p.row.metadata as { accepted_quotation_id?: string }).accepted_quotation_id ?? null, points = pointsOf(await workOf(p, quotation));
  if (points.some((point) => !d.data.checked.includes(point))) return no(400, 'Please tick every point. If something is not right, press “Please change something” and write what.');
  const accepted = { name: d.data.name, email: viewer.email, at: now(), points, ip: caller.ip, userAgent: caller.userAgent };
  const moved = await move(p, { key: 'delivery-acceptance', from: ['available', 'in_progress'], to: 'approved', snapshot: { accepted: { ...accepted, digest: crypto.createHash('sha256').update(JSON.stringify(accepted)).digest('hex') }, ask: null }, by: viewer.email, action: 'delivery_accepted' });
  const next = await openNext(p.row.id, 'delivery-acceptance');
  if (moved) {
    const last = next === 'final-payment', amount = projectPrice(p.row).settlementFormatted.replace(/\.00$/, '');
    await tellClient(p.row, { step: next ?? 'handover', title: 'Thank you for accepting the result', key: `delivered:${accepted.at}`, text: last ? `The next step is the final payment of ${amount}. After that everything belongs to you, and the handover opens.` : 'The handover is open. It shows what belongs to you now.' });
    await tellFounder(p.row, `✅ ${p.row.company_name} has accepted the result`, [`Name: ${d.data.name}`, last ? `The final payment of ${amount} is open.` : 'Everything is paid already. The handover is open.'], `delivered:${accepted.at}`);
    await tellStaff(p.row, 'delivery-acceptance', 'The client has accepted the result', `delivered:${accepted.at}`);
  }
  return done(p.row.id);
};
const askDeliveryChange: Action = async (p, body) => {
  if (p.steps['delivery-acceptance'].status === 'changes_requested') {
    await backToWork(p);
    return done(p.row.id);
  }
  const m = messageSchema.safeParse(body);
  if (!m.success) return no(400, firstProblem(m.error));
  const at = now(), ask = { by: 'client', text: m.data.text, at }, wishes = [...((snap(p, 'delivery-acceptance').wishes as unknown[] | undefined) ?? []), ask].slice(-50);
  if (!(await move(p, { key: 'delivery-acceptance', from: ['available', 'in_progress'], to: 'changes_requested', snapshot: { ask, wishes }, by: 'client', action: 'change_asked' }))) return no(409, TWICE);
  await backToWork(p);
  await tellClient(p.row, { step: 'delivery-acceptance', title: 'We have your wish for a change', category: 'message', key: `delivery-change:${at}`, text: 'Thank you. We change it and write to you as soon as you can check it again.' });
  await tellFounder(p.row, `🔧 ${p.row.company_name} asks for a change`, [`“${m.data.text.slice(0, 900)}”`, 'The development is open again. Tell me when it is ready.'], `delivery-change:${at}`);
  await tellStaff(p.row, 'development', 'The client asks for a change', `delivery-change:${at}`);
  return done(p.row.id);
};
async function backToWork(p: Project): Promise<void> {
  const at = now();
  await must(supabaseAdmin.from('engagement_stages').update({ status: 'in_progress', completed_at: null, approved_at: null, updated_at: at }).eq('id', p.steps.development.id).eq('status', 'approved'));
  await must(supabaseAdmin.from('client_engagements').update({ current_stage: 'development', updated_at: at }).eq('id', p.row.id));
}
const confirmHandover: Action = async (p, body) => {
  if (stateIn(p, 'handover') === 'locked') return no(409, 'The handover opens after the final payment.');
  const h = handoverSchema.safeParse(body ?? {});
  if (!h.success) return no(400, firstProblem(h.error));
  const moved = await move(p, { key: 'handover', from: ['available', 'in_progress', 'changes_requested', 'under_review'], to: 'completed', snapshot: { confirmedAt: now(), accessRemoved: h.data.accessRemoved }, by: 'client', action: 'handover_confirmed' });
  await openNext(p.row.id, 'handover');
  if (moved) await finished(p, h.data.accessRemoved ? 'He has taken our access back.' : 'Please remind him to take our access back.');
  return done(p.row.id);
};
export async function finished(p: Project, line: string, founder = true): Promise<void> {
  // The review is asked for here and in the project itself, never earlier and never twice in the same letter.
  const review = COMPANY.googleReviewUrl ? ` If you are happy with the work, a few words on Google would help the next business find us: ${COMPANY.googleReviewUrl}` : '';
  await tellClient(p.row, { step: 'handover', title: 'Your project is complete', category: 'milestone', key: `finished:${p.steps.handover.updated_at}`, text: `Thank you for your trust. Your project stays here for you to read at any time. If you need help, press “Support” in your project. A care plan keeps your website safe and up to date.${review}` });
  if (founder) await tellFounder(p.row, `🏁 The project of ${p.row.company_name} is complete`, [line], `finished:${p.steps.handover.updated_at}`);
}

// ── Every step ───────────────────────────────────────────────────────────────

const sendMessage: Action = async (p, body, viewer) => {
  const m = messageSchema.safeParse(body);
  if (!m.success) return no(400, firstProblem(m.error));
  const { postClientMessage } = await import('@/lib/client-portal/messages');
  await postClientMessage(viewer.email, m.data.text, p.row.contact_name, p.row.id);
  return done(p.row.id);
};

const ACTIONS: Readonly<Partial<Record<StepKey, Readonly<Record<string, Action>>>>> = {
  checklist: { send: sendRequirements },
  proposal: { accept: acceptQuotation, change: askQuotationChange },
  sow: { sign: signAgreement },
  onboarding: { send: sendOnboarding, start: startWork },
  'delivery-acceptance': { accept: acceptDelivery, change: askDeliveryChange },
  handover: { confirm: confirmHandover },
};

/** Runs one action of the client on one step: the body is { do: ..., ... } (StepRequest in answers.ts). */
export async function clientAct(ref: string, slug: string, body: unknown, caller: Caller): Promise<Result> {
  const step = stepOfSlug(slug), what = typeof (body as { do?: unknown } | null)?.do === 'string' ? (body as { do: string }).do : '';
  const actions = step ? ACTIONS[step.key] : undefined, act = what === 'message' ? sendMessage : actions && Object.hasOwn(actions, what) ? actions[what] : null;
  if (!step || !act) return no(404, 'This is not possible here.');
  try {
    const open = await asClient(ref);
    return 'stop' in open ? open.stop : await act(open.p, body, open.viewer, caller);
  } catch (error) {
    await recordFailure(`project: ${slug} ${what}`, error);
    return no(500, 'This could not be saved just now. Please try again.');
  }
}

/** "Request a correction": what is wrong, what is right. The same request twice stands there once. */
export async function sendCorrection(ref: string, body: unknown): Promise<Result> {
  const c = correctionSchema.safeParse(body);
  if (!c.success) return no(400, firstProblem(c.error));
  try {
    const open = await asClient(ref);
    if ('stop' in open) return open.stop;
    const { row } = open.p, table = () => supabaseAdmin.from('client_identity_change_requests');
    const same = await must(table().select('id').eq('engagement_id', row.id).eq('status', 'pending').eq('current_value', c.data.wrong).eq('proposed_value', c.data.right).limit(1).maybeSingle());
    if (same) return done(row.id);
    const saved = (await must(table().insert({ engagement_id: row.id, client_id: row.client_id, target_field: 'project', step: stepOfSlug(c.data.step)?.slug ?? null, current_value: c.data.wrong, proposed_value: c.data.right, change_reason: `Sent by ${c.data.name}, ${c.data.email}`, file: c.data.file || null, requested_by: open.viewer.email, status: 'pending' }).select('id').single())) as { id: string };
    await tellClient(row, { step: 'correction', title: 'We have your request for a correction', category: 'message', key: `correction:${saved.id}`, text: `Thank you. We look at it and answer you, usually within one working day.\n\nWrong: ${c.data.wrong}\nRight: ${c.data.right}` });
    await tellFounder(row, `✏️ ${row.company_name} asks for a correction`, [stepOfSlug(c.data.step)?.title ?? '', `Wrong: ${c.data.wrong.slice(0, 500)}`, `Right: ${c.data.right.slice(0, 500)}`, c.data.file ? 'A file is attached.' : ''], `correction:${saved.id}`);
    return done(row.id);
  } catch (error) {
    await recordFailure('project: correction', error);
    return no(500, 'Your request could not be saved. Please try again.');
  }
}

export async function openTicket(ref: string, body: unknown): Promise<Result> {
  const t = ticketSchema.safeParse(body);
  if (!t.success) return no(400, firstProblem(t.error));
  if (looksSecret(t.data.text)) return no(400, 'Please do not send a password.');
  try {
    const open = await asClient(ref);
    if ('stop' in open) return open.stop;
    const { row } = open.p, table = () => supabaseAdmin.from('support_tickets');
    const same = await must(table().select('id').eq('engagement_id', row.id).eq('status', 'Open').eq('subject', t.data.subject).limit(1).maybeSingle());
    if (same) return done(row.id);
    const ticket = newTicketRef();
    await must(table().insert({ user_id: open.viewer.userId, client_id: row.client_id, engagement_id: row.id, ticket_ref: ticket, component: 'other', requester_name: row.contact_name, requester_email: open.viewer.email, subject: t.data.subject, message: `${t.data.text}${t.data.file ? `\n\nFile: ${t.data.file}` : ''}`, priority: 'Medium', source: 'web-form', status: 'Open', page_url: '/admin/inbox' }));
    await tellClient(row, { step: 'support', title: `Your ticket ${ticket}`, category: 'message', key: `ticket:${ticket}`, text: `We have your ticket “${t.data.subject}”. You get an answer within one working day.` });
    await tellFounder(row, `🛟 Ticket ${ticket} from ${row.company_name}`, [t.data.subject, `“${t.data.text.slice(0, 600)}”`], `ticket:${ticket}`);
    return done(row.id);
  } catch (error) {
    await recordFailure('project: ticket', error);
    return no(500, 'Your ticket could not be saved. Please try again.');
  }
}
