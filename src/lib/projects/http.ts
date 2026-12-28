import 'server-only';
import { NextResponse } from 'next/server';
import { clientIp, rateLimit } from '@/lib/ai/rate-limit';
import { getStaffSession } from '@/lib/auth/session';
import { getVerifiedClientUser } from '@/lib/auth/client-auth';
import { sameOrigin } from '@/lib/security/same-origin';
import type { Caller, Result } from './client-actions';

export const answer = ({ status, ...body }: Result): NextResponse => NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
export const refuse = (status: number, error: string): NextResponse => answer({ ok: false, status, error });

/** Before every write: from our own website, not too often, and signed in. null: go on. */
export async function gate(req: Request, bucket: string, max = 40): Promise<NextResponse | null> {
  if (!sameOrigin(req)) return refuse(403, 'Not allowed.');
  if (!(await rateLimit(`${bucket}:${clientIp(req)}`, max, 10 * 60_000))) return refuse(429, 'Too many tries. Please wait a few minutes.');
  return (await getStaffSession()) || (await getVerifiedClientUser()) ? null : refuse(401, 'Please sign in first.');
}
export const callerOf = (req: Request): Caller => ({ ip: clientIp(req) || null, userAgent: req.headers.get('user-agent')?.slice(0, 300) ?? null });
export const bodyOf = (req: Request): Promise<unknown> => req.json().catch(() => null);
