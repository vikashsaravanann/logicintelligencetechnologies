import 'server-only';
import { getVerifiedClientUser } from '@/lib/auth/client-auth';
import { resolveClientIdentity } from '@/lib/auth/client-identity';
import { getStaffSession } from '@/lib/auth/session';
import { openEngagement } from '@/lib/engagements/access';
import { projectPrice, releasedProposal, signedAgreement, sowChapters } from '@/lib/engagements/project-record';
import { withoutSettledScoping, type ClientEngagement, type EngagementStage } from '@/lib/engagements/types';
import { ensureStagePaymentRequest, findStagePaymentRequest, type PaymentStage } from '@/lib/payments/stage-requests';
import { getQuotationLineItems } from '@/lib/quotations/db';
import { TIMELINE_NOT_SET } from '@/lib/quotations/pricing';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { exactIlike } from '@/lib/supabase/exact-ilike';
import { must } from '@/lib/supabase/read';
import { KINDS, onboardingSchema, requirementsSchema, type Onboarding, type ProjectKind, type Requirements } from './answers';
import { loadProject, snap, stateIn, type Project } from './engine';
import { quotationOf } from './quote';
import { STEPS, isFinished, projectFilePath, stateOf, todayOf, type Step, type StepSlug, type StepState } from './steps';

export interface StepInfo extends Step {
  state: StepState;
  /** The word in the database. */
  status: string;
  /** What we asked him to change, or what he asked us to change. */
  note: string | null;
  updatedAt: string | null;
  doneAt: string | null;
}
export interface Pay { paise: number; /** null: paid, not open yet, or somebody else looks at the page. */ payPath: string | null; paidAt: string | null; invoicePath: string | null; receiptPath: string | null }
export interface PlanRow { title: string; details: string; until: string | null }
export interface ProgressRow { title: string; details: string; status: 'done' | 'now' | 'later' }
export interface ProjectView {
  id: string;
  ref: string;
  title: string;
  business: string;
  kind: ProjectKind | null;
  contact: { name: string; email: string; phone: string | null };
  /** Staff see no prices and no contract: quotation, agreement and payments are empty for them. */
  viewer: 'client' | 'admin' | 'staff';
  steps: StepInfo[];
  today: StepInfo;
  finished: boolean;
  requirements: Requirements | null;
  /** What the chat or the founder has told us already: fills in the form of step 1. */
  wish: Partial<Requirements>;
  quotation: {
    ref: string; status: string; acceptPath: string; pdfPath: string;
    totalPaise: number; discountPaise: number; taxPaise: number; firstPaise: number; secondPaise: number;
    validUntil: string | null; timeline: string | null;
    /** Why the price has changed. */
    note: string | null;
    accepted: { name: string; at: string } | null;
    lines: { title: string; scope: string; deliverables: string[]; paise: number }[];
  } | null;
  agreement: { sections: { title: string; text: string }[]; pdfPath: string; signed: { name: string; at: string } | null } | null;
  payments: { first: Pay | null; second: Pay | null; /** The ₹199 of a paid enquiry, taken off the first half. */ creditPaise: number };
  onboarding: Onboarding | null;
  plan: PlanRow[];
  progress: { percent: number; note: string; updatedAt: string | null; link: string; pictures: string[]; rows: ProgressRow[] };
  delivery: { link: string; note: string; /** The points of the quotation that he ticks. */ points: string[]; accepted: { name: string; at: string } | null } | null;
  handover: { note: string; rows: { title: string; details: string }[]; confirmedAt: string | null } | null;
  corrections: { id: string; step: string; wrong: string; right: string; state: 'sent' | 'done' | 'declined'; at: string; answer: string | null }[];
  tickets: { ref: string; subject: string; status: string; at: string }[];
}
export interface ProjectSummary {
  id: string; ref: string; title: string; business: string;
  contact: { name: string; email: string; phone: string | null };
  status: 'active' | 'completed' | 'paused' | 'cancelled';
  today: { slug: StepSlug; number: number; title: string; state: StepState };
  createdAt: string; updatedAt: string;
}

export type ViewerKind = ProjectView['viewer'];
interface Ask { by?: 'us' | 'client'; text?: string }
interface Work { title: string; scope: string; deliverables: string[]; paise: number }

/** What is included in the price: the lines of the quotation, or the plan that was paid in full on our website. Care plans start after the handover. */
export async function workOf(p: Project, quotationId: string | null): Promise<Work[]> {
  if (quotationId) {
    return (await getQuotationLineItems(quotationId)).filter((l) => l.is_selected).map((l) => ({ title: l.title, scope: l.scope_summary, deliverables: l.deliverables ?? [], paise: l.extended_amount_paise }));
  }
  const scope = (p.row.metadata as { scope?: { title: string; deliverables?: string[] }[] } | null)?.scope ?? [];
  return scope.map((s) => ({ title: s.title, scope: '', deliverables: s.deliverables ?? [], paise: 0 }));
}
/** The points that he ticks when he accepts the result. */
export const pointsOf = (work: ReadonlyArray<Work>): string[] => [...new Set(work.filter((l) => !/Essential Care|Growth Care|Priority Care/.test(l.title)).flatMap((l) => (l.deliverables.length ? l.deliverables : [l.title])))].slice(0, 80);

const HANDOVER: ReadonlyArray<{ title: string; details: string }> = [
  { title: 'Your web address', details: 'It is registered in your name. Only you can sell it or move it.' },
  { title: 'Your hosting', details: 'The account belongs to you. You can take our access back at any time.' },
  { title: 'Your code and your designs', details: 'With the final payment all rights belong to you.' },
  { title: 'Your documents', details: 'The agreement, the invoices and the receipts stay here in your workspace.' },
  { title: 'Our access', details: 'Please take it back when everything works. Remove our name at the places where you have invited us.' },
];

async function pay(p: Project, key: PaymentStage, viewer: ViewerKind): Promise<{ pay: Pay | null; credit: number }> {
  const price = projectPrice(p.row), state = stateIn(p, key), paid = isFinished(state);
  if (!price.isPriced) return { pay: null, credit: 0 };
  // The page of the client makes the payment page ready. Somebody who only looks changes nothing.
  const r = viewer === 'client' && state === 'open' ? await ensureStagePaymentRequest(p.row, key) : await findStagePaymentRequest(p.row.id, key);
  const document = (id: string | null) => (id ? `/api/documents/financial/${id}` : null), record = snap(p, key).paid as { paidAt?: string; paise?: number } | undefined;
  const half = Math.round((key === 'initial-invoice' ? price.depositAmount : price.settlementAmount) * 100);
  return {
    credit: Number(r?.discount_paise ?? 0),
    pay: {
      paise: record?.paise ?? (r ? Number(r.total_payable_paise) : half), payPath: r && viewer === 'client' && state === 'open' ? `/payment/${r.secure_token}` : null,
      paidAt: paid ? record?.paidAt ?? p.steps[key].completed_at : null, invoicePath: document(r?.invoice_id ?? null), receiptPath: document(r?.receipt_id ?? null),
    },
  };
}

async function build(p: Project, viewer: ViewerKind): Promise<ProjectView> {
  const { row } = p, money = viewer !== 'staff', meta = (row.metadata ?? {}) as { kind?: ProjectKind; wish?: Partial<Requirements> };
  const steps: StepInfo[] = STEPS.map((s) => {
    const stage = p.steps[s.key], state = stateIn(p, s.key), ask = snap(p, s.key).ask as Ask | null;
    const asked = (state === 'change' && ask?.by === 'us') || (state === 'waiting' && ask?.by === 'client');
    return { ...s, state, status: stage.status, note: asked ? ask?.text ?? null : null, updatedAt: stage.updated_at ?? null, doneAt: isFinished(state) ? stage.completed_at : null };
  });
  const [q, first, second, corrections, tickets] = await Promise.all([
    quotationOf(row.id),
    money ? pay(p, 'initial-invoice', viewer) : null,
    money ? pay(p, 'final-payment', viewer) : null,
    must(supabaseAdmin.from('client_identity_change_requests').select('id, step, current_value, proposed_value, status, review_notes, created_at').eq('engagement_id', row.id).order('created_at', { ascending: false }).limit(50)),
    must(supabaseAdmin.from('support_tickets').select('ticket_ref, subject, status, created_at').eq('engagement_id', row.id).order('created_at', { ascending: false }).limit(50)),
  ]);
  const work = await workOf(p, q?.id ?? null), proposal = releasedProposal(row), sow = snap(p, 'sow') as { signerName?: string; signedAt?: string }, price = projectPrice(row);
  const accepted = q?.status === 'accepted' ? ((await must(supabaseAdmin.from('quotation_acceptances').select('signer_name, created_at').eq('quotation_id', q.id).order('created_at', { ascending: false }).limit(1).maybeSingle())) as { signer_name: string; created_at: string } | null) : null;
  const plan = (snap(p, 'onboarding').plan ?? []) as PlanRow[], dev = (snap(p, 'development').progress ?? {}) as Partial<ProjectView['progress']>;
  const building = stateIn(p, 'development') !== 'locked', built = isFinished(stateIn(p, 'development'));
  const rows = dev.rows ?? plan.map((r, i): ProgressRow => ({ title: r.title, details: r.details, status: built ? 'done' : i === 0 && building ? 'now' : 'later' }));
  const handed = stateIn(p, 'delivery-acceptance') !== 'locked' ? snap(p, 'delivery-acceptance') as { delivery?: { link?: string; note?: string }; accepted?: { name: string; at: string } } : null;
  const over = snap(p, 'handover') as { handover?: { note?: string; rows?: { title: string; details: string }[] }; confirmedAt?: string };
  const requirements = requirementsSchema.safeParse(snap(p, 'checklist').requirements), onboarding = onboardingSchema.safeParse(snap(p, 'onboarding').onboarding);
  return {
    id: row.id, ref: row.engagement_ref, title: row.project_title, business: row.company_name, kind: meta.kind && meta.kind in KINDS ? meta.kind : null,
    contact: { name: row.contact_name, email: row.contact_email, phone: row.contact_phone }, viewer, steps, today: todayOf(steps), finished: steps.every((s) => isFinished(s.state)),
    requirements: requirements.success ? requirements.data : null, wish: meta.wish ?? {},
    quotation: q && money ? {
      ref: q.quotation_ref, status: q.status, acceptPath: viewer === 'client' ? `/quotation/${q.secure_token}` : '', pdfPath: `/api/documents/quotation/${q.secure_token}/pdf`,
      totalPaise: q.total_payable_paise, discountPaise: q.discount_paise, taxPaise: q.tax_paise, firstPaise: q.milestone_1_paise, secondPaise: q.milestone_2_paise,
      validUntil: q.valid_until ?? null, timeline: q.timeline_estimate && q.timeline_estimate !== TIMELINE_NOT_SET ? q.timeline_estimate : null,
      note: (snap(p, 'proposal').ask as Ask | null)?.by === 'us' ? (snap(p, 'proposal').ask as Ask).text ?? null : null,
      accepted: accepted ? { name: accepted.signer_name, at: accepted.created_at } : null, lines: work,
    } : null,
    agreement: money && proposal && stateIn(p, 'sow') !== 'locked' ? {
      sections: (signedAgreement(p.steps.sow.snapshot)?.chapters ?? sowChapters(row, proposal, price)).map((c) => ({ title: `${c.num}. ${c.title}`, text: c.body })),
      pdfPath: `/api/engagements/${encodeURIComponent(row.engagement_ref)}/documents/sow`, signed: sow.signedAt && sow.signerName ? { name: sow.signerName, at: sow.signedAt } : null,
    } : null,
    payments: { first: first?.pay ?? null, second: second?.pay ?? null, creditPaise: first?.credit ?? 0 },
    onboarding: onboarding.success ? onboarding.data : null, plan,
    progress: { percent: built ? 100 : dev.percent ?? 0, note: dev.note ?? '', updatedAt: dev.updatedAt ?? null, link: dev.link ?? '', pictures: (dev.pictures ?? []).map((name) => projectFilePath(row.engagement_ref, name)), rows },
    delivery: handed ? { link: handed.delivery?.link ?? '', note: handed.delivery?.note ?? '', points: pointsOf(work), accepted: handed.accepted ? { name: handed.accepted.name, at: handed.accepted.at } : null } : null,
    handover: stateIn(p, 'handover') !== 'locked' ? { note: over.handover?.note ?? '', rows: over.handover?.rows?.length ? over.handover.rows : [...HANDOVER], confirmedAt: over.confirmedAt ?? null } : null,
    corrections: ((corrections ?? []) as { id: string; step: string | null; current_value: string | null; proposed_value: string; status: string; review_notes: string | null; created_at: string }[]).map((c) => ({ id: c.id, step: c.step ?? '', wrong: c.current_value ?? '', right: c.proposed_value, state: c.status === 'approved' ? 'done' as const : c.status === 'rejected' ? 'declined' as const : 'sent' as const, at: c.created_at, answer: c.review_notes })),
    tickets: ((tickets ?? []) as { ticket_ref: string | null; subject: string; status: string; created_at: string }[]).map((t) => ({ ref: t.ticket_ref ?? '', subject: t.subject, status: t.status, at: t.created_at })),
  };
}

/** One project by its reference or id, only for somebody who may open it. null: not found or not his. */
export async function getProjectView(ref: string): Promise<ProjectView | null> {
  const open = await openEngagement(ref), p = open ? await loadProject(open.row.id) : null;
  return open && p ? build(p, open.viewer.kind) : null;
}
/** The view of the Super Admin without a session: for the founder's own WhatsApp, after his number was checked. */
export async function projectForFounder(ref: string): Promise<ProjectView | null> {
  const p = await loadProject(ref);
  return p ? build(p, 'admin') : null;
}

async function summaries(rows: ClientEngagement[]): Promise<ProjectSummary[]> {
  if (!rows.length) return [];
  const stages: EngagementStage[] = [];
  // Nine steps for each project, and the database gives at most a thousand rows at once.
  for (let i = 0; i < rows.length; i += 100) stages.push(...(((await must(supabaseAdmin.from('engagement_stages').select('engagement_id, stage_key, status').in('engagement_id', rows.slice(i, i + 100).map((r) => r.id)))) ?? []) as EngagementStage[]));
  return rows.map((r) => {
    const own = withoutSettledScoping(stages.filter((s) => s.engagement_id === r.id)), today = todayOf(STEPS.map((s) => ({ ...s, state: stateOf(own.find((x) => x.stage_key === s.key)?.status ?? 'locked', s.key) })));
    return { id: r.id, ref: r.engagement_ref, title: r.project_title, business: r.company_name, contact: { name: r.contact_name, email: r.contact_email, phone: r.contact_phone }, status: r.status, today: { slug: today.slug, number: today.number, title: today.title, state: today.state }, createdAt: r.created_at, updatedAt: r.updated_at };
  });
}
/** The projects of the client who is signed in, newest first. */
export async function listMyProjects(): Promise<ProjectSummary[]> {
  const client = await getVerifiedClientUser();
  if (!client) return [];
  const identity = await resolveClientIdentity(client.user.id), base = supabaseAdmin.from('client_engagements').select('*').order('created_at', { ascending: false }).limit(50);
  // The company's own accounts can open every project; here they see only what was made for their address.
  const ids = identity.role === 'client' ? identity.engagementIds : null;
  if (ids && !ids.length) return [];
  return summaries(((await must(ids ? base.in('id', ids) : base.ilike('contact_email', exactIlike(client.email)))) ?? []) as ClientEngagement[]);
}
/** Every project, only for the Super Admin. */
export async function listAllProjects(): Promise<ProjectSummary[]> {
  if ((await getStaffSession())?.role !== 'super_admin') return [];
  return summaries(((await must(supabaseAdmin.from('client_engagements').select('*').order('created_at', { ascending: false }).limit(1000))) ?? []) as ClientEngagement[]);
}
/** The same list without a session, for the founder's own WhatsApp after his number was checked. */
export async function projectsForFounder(): Promise<ProjectSummary[]> {
  return summaries(((await must(supabaseAdmin.from('client_engagements').select('*').eq('status', 'active').order('created_at', { ascending: false }).limit(200))) ?? []) as ClientEngagement[]);
}
