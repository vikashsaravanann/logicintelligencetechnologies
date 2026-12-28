import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { COMPANY } from '@/config/company';
import { getEngagementByRef } from '@/lib/engagements/db';
import { loginForProject, readEnterToken, type Entry } from '@/lib/projects/enter';
import { EnterButton } from './EnterButton';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Open my project | Logic Intelligence Technologies', robots: { index: false, follow: false }, referrer: 'no-referrer' };

/** Without the key for these links nobody can check one: then the normal sign-in is the way. */
function read(t: unknown): Entry {
  try {
    return readEnterToken(t);
  } catch {
    return { ok: false, reason: 'wrong' };
  }
}

/** Opened from the button in a project email. Looking at this page signs nobody in: mail programs open every link by themselves. */
export default async function EnterPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { t } = await searchParams, entry = read(t), row = entry.ok ? await getEngagementByRef(entry.projectId) : null;
  const valid = entry.ok && row && entry.isFor(row.contact_email);
  return (
    <main className="flex min-h-[100svh] items-center justify-center bg-[#F5F9FD] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-6 text-center shadow-sm sm:p-8">
        <Image src={COMPANY.logoIconPath} alt={COMPANY.displayName} width={64} height={64} className="mx-auto rounded-full" priority />
        <h1 className="mt-5 text-2xl font-bold text-[var(--lit-navy,#0B2545)]">{valid ? `Welcome, ${row.contact_name.split(' ')[0]}` : 'Please sign in'}</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
          {valid ? row.project_title : 'This link is too old or not complete. Sign in with your email address, and you get a code by email.'}
        </p>
        {valid ? (
          <EnterButton token={String(t)} login={loginForProject(row.engagement_ref, entry.page)} />
        ) : (
          <Link href={entry.ok && row ? loginForProject(row.engagement_ref, entry.page) : '/login?next=/client/projects'} className="lit-btn lit-btn-primary mt-6 min-h-12 w-full justify-center">Sign in</Link>
        )}
      </div>
    </main>
  );
}
