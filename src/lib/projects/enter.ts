/**
 * The button in every project email: one press, and the client is in his project without typing a code. The address
 * holds a token that we have signed. It names the project and the step, proves the email address with a fingerprint, and
 * ends after seven days. Opening the address signs nobody in, because mail scanners open every link.
 */
import crypto from 'node:crypto';
import { recordFailure } from '@/lib/ops/failure';
import { siteUrl } from '@/lib/payments/checkout';
import { STEPS, projectPath, stepOfKey, type StepKey, type StepSlug } from './steps';

/** Where a button can lead: a step, or one of the two pages beside the steps. */
export type Place = StepKey | 'correction' | 'support';
export type Page = StepSlug | 'correction' | 'support';
const PAGES: ReadonlyArray<Page> = [...STEPS.map((s) => s.slug), 'correction', 'support'];
export const pageOf = (place: Place): Page => (place === 'correction' || place === 'support' ? place : stepOfKey(place).slug);

const DAYS = 7;
/** A key of its own: nothing else is signed with it, and it opens nothing else. */
const secret = (): string => {
  const s = process.env.PROJECT_LINK_SECRET;
  if (!s || s.length < 32) throw new Error('PROJECT_LINK_SECRET is missing or shorter than 32 letters: the links into a project cannot be signed.');
  return s;
};
const hmac = (use: string, text: string) => crypto.createHmac('sha256', secret()).update(`project-${use}:${text}`).digest('base64url');
const personOf = (email: string) => hmac('person', email.trim().toLowerCase()).slice(0, 22);

export function enterToken(project: { id: string; contact_email: string }, place: Place, now = Date.now()): string {
  const body = Buffer.from(JSON.stringify([project.id, personOf(project.contact_email), PAGES.indexOf(pageOf(place)), now + DAYS * 86_400_000])).toString('base64url');
  return `${body}.${hmac('enter', body)}`;
}
/** The address for the button. Without the key the email still goes out, with the plain address: he then signs in with the code, and the founder hears about the missing key. */
export function enterUrl(project: { id: string; contact_email: string }, place: Place): string {
  try {
    return `${siteUrl()}/client/enter?t=${enterToken(project, place)}`;
  } catch (error) {
    void recordFailure('links into a project', error);
    return `${siteUrl()}${projectPath(project.id, pageOf(place))}`;
  }
}

export type Entry = { ok: true; projectId: string; page: Page; isFor: (email: string) => boolean } | { ok: false; reason: 'wrong' | 'old' };
export function readEnterToken(token: unknown, now = Date.now()): Entry {
  if (typeof token !== 'string' || token.length > 600) return { ok: false, reason: 'wrong' };
  const [body, sign, more] = token.split('.');
  if (!body || !sign || more !== undefined) return { ok: false, reason: 'wrong' };
  // Without the key this throws, and the caller sends him to the normal sign-in.
  const a = Buffer.from(sign), b = Buffer.from(hmac('enter', body));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { ok: false, reason: 'wrong' };
  try {
    const [projectId, person, number, until] = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as [string, string, number, number];
    const page = PAGES[number];
    if (!page || typeof projectId !== 'string') return { ok: false, reason: 'wrong' };
    return until > now ? { ok: true, projectId, page, isFor: (email) => personOf(email) === person } : { ok: false, reason: 'old' };
  } catch {
    return { ok: false, reason: 'wrong' };
  }
}
export const loginForProject = (ref: string, page: Page): string => `/login?next=${encodeURIComponent(projectPath(ref, page))}`;
