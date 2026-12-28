import { NextResponse } from 'next/server';
import { clientIp, rateLimit } from '@/lib/ai/rate-limit';
import { isStaffRole } from '@/config/roles';
import { getEngagementByRef } from '@/lib/engagements/db';
import { recordFailure } from '@/lib/ops/failure';
import { loginForProject, readEnterToken } from '@/lib/projects/enter';
import { bodyOf } from '@/lib/projects/http';
import { projectPath } from '@/lib/projects/steps';
import { sameOrigin } from '@/lib/security/same-origin';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { exactIlike } from '@/lib/supabase/exact-ilike';
import { must } from '@/lib/supabase/read';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const HEADERS = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow' };

/** Does this address belong to somebody of our company? Then the link never signs him in. */
async function isOurs(email: string): Promise<boolean> {
  const same = exactIlike(email), [profiles, staff] = await Promise.all([
    must(supabaseAdmin.from('profiles').select('role').ilike('email', same).limit(5)),
    must(supabaseAdmin.from('staff_employees').select('id').eq('email_normalized', email).limit(1)),
  ]);
  return Boolean(staff?.length) || ((profiles ?? []) as { role: string }[]).some((p) => isStaffRole(p.role));
}

/** The press on "Open my project": a fresh one-time sign-in for the address that the email went to. Only a POST does this. */
export async function POST(req: Request) {
  const say = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status, headers: HEADERS });
  if (!sameOrigin(req)) return say(403, { ok: false, error: 'Not allowed.' });
  if (!(await rateLimit(`project-enter:${clientIp(req)}`, 20, 10 * 60_000))) return say(429, { ok: false, error: 'Too many tries. Please wait a few minutes.' });
  try {
    const entry = readEnterToken((await bodyOf(req) as { t?: unknown } | null)?.t), old = { ok: false, error: 'This link is too old. Please sign in with your email address. You get a code by email.' };
    if (!entry.ok) return say(410, { ...old, next: '/login' });
    const row = await getEngagementByRef(entry.projectId);
    if (!row) return say(410, { ...old, next: '/login' });
    const login = loginForProject(row.engagement_ref, entry.page), email = row.contact_email.trim().toLowerCase();
    if (!entry.isFor(email)) return say(410, { ...old, next: login });
    if (await isOurs(email)) return say(403, { ok: false, error: 'Please sign in as usual.', next: login });
    if (!(await rateLimit(`project-enter:${row.id}`, 10, 10 * 60_000))) return say(429, { ok: false, error: 'Too many tries. Please wait a few minutes.' });
    const { data, error } = await supabaseAdmin.auth.admin.generateLink({ type: 'magiclink', email });
    if (error || !data?.properties?.hashed_token) throw new Error(error?.message ?? 'no link');
    return say(200, { ok: true, token_hash: data.properties.hashed_token, type: 'magiclink', next: projectPath(row.engagement_ref, entry.page), go: `/auth/confirm?${new URLSearchParams({ token_hash: data.properties.hashed_token, type: 'magiclink', next: projectPath(row.engagement_ref, entry.page) })}` });
  } catch (error) {
    await recordFailure('link into a project', error);
    return say(503, { ok: false, error: 'This did not work just now. Please sign in with your email address.', next: '/login' });
  }
}
