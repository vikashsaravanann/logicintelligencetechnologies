import { NextResponse } from 'next/server';
import { openEngagement } from '@/lib/engagements/access';
import { projectFileUrl } from '@/lib/projects/files';
import { refuse } from '@/lib/projects/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Shows one file of a project to somebody who may open the project. The address behind it works for ten minutes. */
export async function GET(_req: Request, { params }: { params: Promise<{ ref: string; name: string }> }) {
  const { ref, name } = await params, open = await openEngagement(ref), url = open ? await projectFileUrl(open.row.id, name) : null;
  if (!url) return refuse(404, 'File not found.');
  return NextResponse.redirect(url, { status: 302, headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } });
}
