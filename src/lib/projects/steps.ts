/**
 * The nine steps of a project: the one list for the pages, the emails, Admin and the server.
 * Pure, so that the browser may read it too. The keys are the names in the database, nobody sees them.
 */
export type StepKey = 'checklist' | 'proposal' | 'sow' | 'initial-invoice' | 'onboarding' | 'development' | 'delivery-acceptance' | 'final-payment' | 'handover';
export type StepSlug = 'requirements' | 'quotation' | 'agreement' | 'advance-payment' | 'onboarding' | 'development' | 'delivery' | 'final-payment' | 'handover';

export interface Step {
  key: StepKey;
  slug: StepSlug;
  number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  title: string;
  sentence: string;
  /** What happens while it is our turn, and how long it takes. */
  waiting: string;
}

export const STEPS: ReadonlyArray<Step> = [
  {
    key: 'checklist', slug: 'requirements', number: 1, title: 'Requirements',
    sentence: 'Tell us what you need, in your own words.',
    waiting: 'We are preparing your quotation. You get it here and by email, usually in about ten minutes. For a larger project we calculate the price in person, and it takes up to one working day.',
  },
  {
    key: 'proposal', slug: 'quotation', number: 2, title: 'Quotation',
    sentence: 'Here is the price and everything that is included.',
    waiting: 'We are changing your quotation. You get the new one here and by email, usually within one working day.',
  },
  {
    key: 'sow', slug: 'agreement', number: 3, title: 'Agreement',
    sentence: 'Please read the agreement and sign it online.',
    waiting: 'Thank you for your signature. We confirm it, usually within one working day. Then the advance payment opens.',
  },
  {
    key: 'initial-invoice', slug: 'advance-payment', number: 4, title: 'Advance payment',
    sentence: 'You pay one half now. Then we start.',
    waiting: 'We are checking your payment. This usually takes one or two minutes.',
  },
  {
    key: 'onboarding', slug: 'onboarding', number: 5, title: 'Onboarding',
    sentence: 'Tell us who your contact person is, send your texts and pictures, and let us in.',
    waiting: 'We are making the plan of the work. You see it here in a moment.',
  },
  {
    key: 'development', slug: 'development', number: 6, title: 'Development',
    sentence: 'We are building your project. You see the progress here.',
    waiting: 'We are building your project. We write to you as soon as it is ready for you to check.',
  },
  {
    key: 'delivery-acceptance', slug: 'delivery', number: 7, title: 'Delivery and acceptance',
    sentence: 'Please check the result and tell us if everything is right.',
    waiting: 'We are changing what you asked for. We write to you as soon as you can check it again.',
  },
  {
    key: 'final-payment', slug: 'final-payment', number: 8, title: 'Final payment',
    sentence: 'You pay the second half. Then everything belongs to you.',
    waiting: 'We are checking your payment. This usually takes one or two minutes.',
  },
  {
    key: 'handover', slug: 'handover', number: 9, title: 'Handover and support',
    sentence: 'Everything belongs to you now, and we stay at your side.',
    waiting: 'We are preparing the handover.',
  },
];
export const STEP_KEYS: ReadonlyArray<StepKey> = STEPS.map((s) => s.key);

export function stepOfKey(key: StepKey): Step;
export function stepOfKey(key: string): Step | undefined;
export function stepOfKey(key: string): Step | undefined {
  return STEPS.find((s) => s.key === key);
}
export const stepOfSlug = (slug: string): Step | undefined => STEPS.find((s) => s.slug === slug);

/** open: the client's turn. waiting: our turn. change: we asked him to change something. */
export type StepState = 'open' | 'waiting' | 'done' | 'locked' | 'not_needed' | 'change';

const DONE: ReadonlySet<string> = new Set(['completed', 'signed', 'verified', 'paid', 'accepted', 'approved']);
const OURS: ReadonlySet<string> = new Set(['submitted', 'under_review', 'verification_pending', 'customer_claimed_paid']);

/** Give the key too: in development, and after a wish for a change in the delivery, it is our turn. */
export function stateOf(status: string, key?: StepKey): StepState {
  if (status === 'not_applicable') return 'not_needed';
  if (DONE.has(status)) return 'done';
  if (status === 'locked') return 'locked';
  if (key === 'development' || (key === 'delivery-acceptance' && status === 'changes_requested') || OURS.has(status)) return 'waiting';
  return status === 'changes_requested' ? 'change' : 'open';
}
export const isFinished = (state: StepState): boolean => state === 'done' || state === 'not_needed';

/** The step of today: the first one that is not finished, else the last one. */
export function todayOf<T extends { state: StepState }>(steps: ReadonlyArray<T>): T {
  return steps.find((s) => !isFinished(s.state)) ?? steps[steps.length - 1];
}

/** The addresses of a project on our website. */
export const projectPath = (ref: string, page?: StepSlug | 'correction' | 'support'): string => `/client/projects/${encodeURIComponent(ref)}${page ? `/${page}` : ''}`;
export const adminProjectPath = (id: string): string => `/admin/projects/${encodeURIComponent(id)}`;
/** A picture or a file of a project. This address checks who asks before it shows anything. */
export const projectFilePath = (ref: string, name: string): string => `/api/projects/${encodeURIComponent(ref)}/files/${encodeURIComponent(name)}`;
