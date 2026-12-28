import 'server-only';
import crypto from 'node:crypto';
import { z } from 'zod';
import { createEngagement, getEngagementByRef } from '@/lib/engagements/db';
import { recordFailure } from '@/lib/ops/failure';
import { siteUrl } from '@/lib/payments/checkout';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { exactIlike } from '@/lib/supabase/exact-ilike';
import { must } from '@/lib/supabase/read';
import { KINDS, requirementsSchema, type ProjectKind, type Requirements } from './answers';
import { loadProject, stateIn, writeMeta, type Chat } from './engine';
import { tellClient, tellFounder } from './news';
import { projectPath } from './steps';

export interface OpenProjectInput {
  name: string;
  business?: string | null;
  email: string;
  phone?: string | null;
  title?: string | null;
  kind: ProjectKind;
  source: 'form' | 'whatsapp' | 'admin' | 'founder';
  /** What he has told us already: the form of step 1 is filled in with it. */
  wish?: Partial<Requirements>;
  /** The chat that gets all news of this project. */
  chat?: Chat;
  /** true: another email already leads him into the project (a paid enquiry). */
  quiet?: boolean;
}
/** already: he has an open project of this kind. Then no second mail goes out. */
export type OpenedProject = { ok: true; id: string; ref: string; url: string; already: boolean } | { ok: false; error: string };

/** Only what the form of step 1 would accept, field by field: a chat may send half of it, or too much. */
export function cleanWish(wish: Partial<Requirements> | undefined): Partial<Requirements> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(wish ?? {})) {
    const rule = (requirementsSchema.shape as Record<string, z.ZodType>)[key];
    const short = Array.isArray(value) ? value.map((v) => (typeof v === 'string' ? v.slice(0, 300) : v)).slice(0, key === 'points' ? 60 : 6) : value;
    const parsed = rule && value !== undefined && value !== null ? (key === 'what' ? z.string().trim().min(1).max(4000) : rule).safeParse(short) : null;
    if (parsed?.success) out[key] = parsed.data;
  }
  return out as Partial<Requirements>;
}

/** The id comes from the address, the kind and how many finished projects of this kind he has. So two calls at once can only make one. */
const idFor = (email: string, kind: string, finished: number) => {
  const h = crypto.createHash('sha256').update(`lit-project:${email}:${kind}:${finished}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
interface Found { id: string; engagement_ref: string; status: string; metadata: { kind?: string } | null }

export async function openProject(input: OpenProjectInput): Promise<OpenedProject> {
  try {
    const email = z.string().trim().toLowerCase().email().max(254).safeParse(input.email), name = input.name?.trim().slice(0, 120);
    if (!email.success || !name) return { ok: false, error: 'A project needs a name and an email address.' };
    if (!(input.kind in KINDS)) return { ok: false, error: 'Please choose what the project is.' };
    const wish = cleanWish(input.wish), business = input.business?.trim().slice(0, 160) || name;
    const done = (row: { id: string; engagement_ref: string }, already: boolean): OpenedProject => ({ ok: true, id: row.id, ref: row.engagement_ref, url: `${siteUrl()}${projectPath(row.engagement_ref)}`, already });

    const mine = (((await must(supabaseAdmin.from('client_engagements').select('id, engagement_ref, status, metadata').ilike('contact_email', exactIlike(email.data)).order('created_at', { ascending: false }).limit(100))) ?? []) as Found[]).filter((e) => e.metadata?.kind === input.kind);
    const running = mine.find((e) => e.status === 'active' || e.status === 'paused');
    if (running) {
      await addWish(running.id, wish, input.chat);
      return done(running, true);
    }
    const id = idFor(email.data, input.kind, mine.length);
    const made = await createEngagement({
      id, companyName: business, contactName: name, contactEmail: email.data, contactPhone: input.phone, projectTitle: input.title?.trim().slice(0, 160) || `${KINDS[input.kind].replace(/^An? /, '').replace(/^./, (c) => c.toUpperCase())} for ${business}`,
      metadata: { created_via: input.source, kind: input.kind, wish: { ...wish, kind: input.kind }, ...(input.chat ? { chat: input.chat } : {}) },
    });
    if (!made.success) {
      const there = made.duplicate ? await getEngagementByRef(id) : null;
      return there ? done(there, true) : { ok: false, error: made.error };
    }
    const row = made.engagement;
    if (!input.quiet) {
      await tellClient(row, {
        step: 'checklist', title: 'Your project is open', key: 'opened',
        text: `Hello ${name.split(' ')[0]},\n\nyour project "${row.project_title}" is open. ${Object.keys(wish).length ? 'What you have told us is filled in already. Please look at it once and complete it.' : 'Please tell us first what you need, in your own words.'} It takes about three minutes. Then you get the quotation with the price.`,
      });
      // The founder has opened it himself, or the chat has told him already.
      if (input.source === 'form') await tellFounder(row, `🆕 New project: ${business}`, [wish.what ?? KINDS[input.kind], 'Step 1 of 9: he completes his requirements. Then the quotation comes by itself.'], 'opened');
    }
    return done(row, false);
  } catch (error) {
    await recordFailure('open a project', error);
    return { ok: false, error: 'The project could not be opened. Please try again.' };
  }
}

/** Something new from the chat for a project that is open already: only while he has not sent his requirements. */
async function addWish(id: string, wish: Partial<Requirements>, chat?: Chat): Promise<void> {
  const p = await loadProject(id), open = p && ['open', 'change'].includes(stateIn(p, 'checklist'));
  if (!open && !chat) return;
  await writeMeta(id, (meta) => {
    const before = (meta.wish ?? {}) as Partial<Requirements>, points = [...new Set([...(before.points ?? []), ...(wish.points ?? [])])].slice(0, 60);
    return { ...meta, ...(open ? { wish: { ...before, ...wish, ...(points.length ? { points } : {}) } } : {}), ...(chat && !meta.chat ? { chat } : {}) };
  });
}
