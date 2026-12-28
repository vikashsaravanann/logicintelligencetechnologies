/**
 * The forms of a project: what the client may send, and the choices that the pages show. Pure: the browser and the
 * server check with the same rules. A password or a key is refused in every text field.
 */
import { z } from 'zod';
import { BUILT, CODE, DOMAIN, HOST, NO_SECRET, looksSecret, type Built, type Code, type Domain, type Host } from '@/config/website-intake';

const text = (max: number, min = 0, missing = 'Please fill in this field.') =>
  z.string().trim().min(min, missing).max(max, `Please write at most ${max} letters.`).refine((t) => !looksSecret(t), NO_SECRET);
const keysOf = <T extends string>(o: Readonly<Record<T, string>>) => Object.keys(o) as [T, ...T[]];
const link = text(400).refine((t) => t === '' || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#]\S*)?$/i.test(t), 'Please write a web address, for example www.example.com.');
/** The name that the upload address gave to a file. */
export const FILE_NAME = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.(jpg|png|webp|pdf|zip|docx|mp4)$/;
const file = z.string().regex(FILE_NAME, 'Please choose the file again.');
const person = text(120, 2, 'Please write your name.');

// ── Step 1 ───────────────────────────────────────────────────────────────────

export const KINDS = { website: 'A website', shop: 'An online shop', webapp: 'A web application', mobile: 'A mobile app', software: 'Software for your business' } as const;
export type ProjectKind = keyof typeof KINDS;
/** The project type of our enquiry form and of the project planner. null: no project of its own (a chatbot, SEO, a question). */
export function kindOfEnquiry(type: string | null | undefined): ProjectKind | null {
  const t = (type ?? '').toLowerCase();
  if (/shop|store|e-?commerce/.test(t)) return 'shop';
  if (/website|web site|landing/.test(t)) return 'website';
  if (/mobile|android|\bios\b/.test(t)) return 'mobile';
  if (/web ?app|saas|portal|platform/.test(t) && !/health/.test(t)) return 'webapp';
  return /software|crm|billing|erp/.test(t) ? 'software' : null;
}

/** What our price list offers for each kind (slugs of src/config/catalog). None chosen: we calculate the price in person. */
export const SERVICES: Readonly<Record<ProjectKind, ReadonlyArray<{ slug: string; label: string }>>> = {
  website: [
    { slug: 'business-website', label: 'Website for a business' },
    { slug: 'hotel-website', label: 'Website for a hotel' },
    { slug: 'travel-agency-website', label: 'Website for a travel agency' },
    { slug: 'digital-launch-pack', label: 'Website with address and hosting set up' },
    { slug: 'business-pro-pack', label: 'Large website with admin area and booking' },
  ],
  shop: [{ slug: 'ecommerce-website', label: 'Online shop' }],
  webapp: [
    { slug: 'full-stack-development', label: 'Web application with login and admin area' },
    { slug: 'custom-saas-development', label: 'Software that you sell to many customers' },
  ],
  mobile: [{ slug: 'mobile-app-development', label: 'Android app' }],
  software: [
    { slug: 'software-development', label: 'Software for one part of your business' },
    { slug: 'crm-software', label: 'Customers and sales (CRM)' },
    { slug: 'billing-software', label: 'Bills and payments' },
    { slug: 'school-management-software', label: 'School management' },
    { slug: 'api-development', label: 'Connection between systems (API)' },
    { slug: 'ai-agents-automation', label: 'AI assistant' },
    { slug: 'game-development', label: 'Game' },
    { slug: 'enterprise-pack', label: 'Large platform for your company' },
  ],
};
/** Can be added to every kind. */
export const EXTRAS: ReadonlyArray<{ slug: string; label: string }> = [
  { slug: 'logo-branding', label: 'A logo' },
  { slug: 'web-deployment', label: 'Address, hosting and email set up by us' },
  { slug: 'ai-agents-automation', label: 'An AI assistant that answers your customers' },
];
export const HAVE = { logo: 'Logo', texts: 'Texts', pictures: 'Pictures', address: 'Web address', hosting: 'Hosting' } as const;

export const requirementsSchema = z.object({
  kind: z.enum(keysOf(KINDS)),
  /** One service of the kind, and extras. */
  services: z.array(z.string().regex(/^[a-z0-9-]{2,60}$/)).max(6).default([]),
  /** Is that what stands in the price list for this service enough? "more": we calculate in person. */
  enough: z.enum(['yes', 'more']).default('yes'),
  what: text(4000, 10, 'Please tell us in one or two sentences what you need.'),
  /** Pages, functions, points of the project planner. */
  points: z.array(text(300, 1)).max(60).default([]),
  website: link.default(''),
  examples: z.array(link).max(5).default([]),
  have: z.array(z.enum(keysOf(HAVE))).max(5).default([]),
  languages: text(200).default(''),
  timeline: text(200).default(''),
  notes: text(3000).default(''),
  files: z.array(file).max(10).default([]),
});
export type Requirements = z.infer<typeof requirementsSchema>;

// ── Step 5 ───────────────────────────────────────────────────────────────────

export const REACH = { whatsapp: 'WhatsApp', phone: 'Phone', email: 'Email' } as const;
export const TEXTS = { now: 'I send them now', later: 'I send them in the next days', you: 'Please write a first draft for me' } as const;

/** Access follows src/config/website-intake.ts: accessSteps(access) gives the short steps. He invites us, never a password. */
export const onboardingSchema = z.object({
  contact: z.object({ name: person, phone: text(30), email: z.string().trim().toLowerCase().email('Please write an email address.').max(254), reach: z.enum(keysOf(REACH)).default('whatsapp') }),
  texts: z.enum(keysOf(TEXTS)),
  /** A shared folder with texts and pictures, or short notes. */
  material: text(3000).default(''),
  files: z.array(file).max(20).default([]),
  access: z.object({
    /** false: there is no website and no hosting yet. */
    needed: z.boolean().default(false),
    url: link.default(''),
    built: z.enum(keysOf<Built>(BUILT)).optional(),
    host: z.enum(keysOf<Host>(HOST)).optional(),
    code: z.enum(keysOf<Code>(CODE)).optional(),
    domain: z.enum(keysOf<Domain>(DOMAIN)).optional(),
    invited: z.boolean().default(false),
    helper: z.object({ name: text(120), contact: text(160) }).optional(),
    note: text(1000).default(''),
  }),
  notes: text(3000).default(''),
});
export type Onboarding = z.infer<typeof onboardingSchema>;

// ── All other forms ──────────────────────────────────────────────────────────

export const acceptQuotationSchema = z.object({ name: person, designation: text(120).default(''), /** The total on the client's screen. */ totalPaise: z.number().int().positive() });
export const signSchema = z.object({ name: person, role: text(120, 2, 'Please write your role, for example owner.') });
export const deliverySchema = z.object({ name: person, /** The titles of the points that he has ticked. */ checked: z.array(z.string().trim().min(1).max(300)).max(80) });
export type Delivery = z.infer<typeof deliverySchema>;
export const handoverSchema = z.object({ /** He has taken our access back. */ accessRemoved: z.boolean().default(false) });
export type Handover = z.infer<typeof handoverSchema>;
export const messageSchema = z.object({ text: text(3000, 2, 'Please write a few words.') });
export type Message = z.infer<typeof messageSchema>;
export const correctionSchema = z.object({
  /** The address of the step, or empty. */
  step: z.string().regex(/^[a-z-]{0,30}$/).default(''),
  wrong: text(2000, 2, 'Please write what is wrong.'),
  right: text(2000, 2, 'Please write what is right.'),
  file: file.or(z.literal('')).default(''),
  name: person,
  email: z.string().trim().toLowerCase().email('Please write an email address.').max(254),
});
export type Correction = z.infer<typeof correctionSchema>;
export const ticketSchema = z.object({ subject: text(160, 3, 'Please write a short title.'), text: text(4000, 5, 'Please describe the problem.'), file: file.or(z.literal('')).default('') });
export type Ticket = z.infer<typeof ticketSchema>;

/** What the browser sends to POST /api/projects/[ref]/[step]. */
export type StepRequest =
  | ({ do: 'send' } & z.input<typeof requirementsSchema>)
  | ({ do: 'send' } & z.input<typeof onboardingSchema>)
  | ({ do: 'accept' } & z.input<typeof acceptQuotationSchema>)
  | ({ do: 'accept' } & z.input<typeof deliverySchema>)
  | ({ do: 'change' | 'message' } & Message)
  | ({ do: 'sign' } & z.input<typeof signSchema>)
  | { do: 'start' }
  | ({ do: 'confirm' } & z.input<typeof handoverSchema>);
export interface Answer { ok: boolean; error?: string; /** The step that is open now. */ next?: import('./steps').StepSlug }

/** The first sentence that helps, from a failed check. */
export const firstProblem = (error: z.ZodError): string => error.issues[0]?.message ?? 'Please check the form.';
