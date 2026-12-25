import { NextRequest, NextResponse } from 'next/server';
import { getEngagementByRef, getEngagementStages } from '@/lib/engagements/db';
import { canReadContract } from '@/lib/engagements/access';
import { documentRef, FINISHED_STATUSES, projectPrice, releasedProposal, signedAgreement, sowChapters, WAITING_STATUSES } from '@/lib/engagements/project-record';
import { proposalInput } from '@/lib/engagements/proposal-document';
import { generateProposalPdf, generateSowPdf } from '@/lib/pdf/proposal-pdf';
import { clientIp, rateLimit } from '@/lib/ai/rate-limit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** The proposal or the statement of work of one project as a PDF. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ ref: string; kind: string }> }) {
  const { ref, kind } = await ctx.params;
  if (kind !== 'proposal' && kind !== 'sow') return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (!(await rateLimit(`project-pdf:${clientIp(req)}`, 30, 10 * 60_000))) {
    return NextResponse.json({ error: 'Too many requests. Please try again in a few minutes.' }, { status: 429 });
  }
  const engagement = await getEngagementByRef(ref);
  if (!engagement || !(await canReadContract(engagement))) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const proposal = releasedProposal(engagement);
  if (!proposal) return NextResponse.json({ error: 'The proposal has not been released yet.' }, { status: 404 });

  const stages = await getEngagementStages(engagement.id);
  const price = projectPrice(engagement, stages);
  let pdf: Buffer;
  if (kind === 'proposal') {
    pdf = await generateProposalPdf(proposalInput(engagement, proposal, price, stages.find((s) => s.stage_key === 'acceptance')));
  } else {
    const stage = stages.find((s) => s.stage_key === 'sow');
    if (!stage || stage.status === 'locked') return NextResponse.json({ error: 'The agreement opens after you accept the proposal.' }, { status: 409 });
    const snap = (stage.snapshot ?? {}) as Record<string, string | undefined>;
    const signed = [...WAITING_STATUSES, ...FINISHED_STATUSES].includes(stage.status) && snap.signerName && snap.signedAt
      ? { name: snap.signerName, title: snap.signerTitle ?? '', at: snap.signedAt, digest: snap.signatureDigest ?? '' }
      : null;
    const frozen = signed ? signedAgreement(stage.snapshot) : null;
    pdf = await generateSowPdf({
      reference: documentRef('SOW', engagement.engagement_ref),
      projectTitle: engagement.project_title,
      client: { company: engagement.company_name, contact: engagement.contact_name, email: engagement.contact_email },
      chapters: frozen?.chapters ?? sowChapters(engagement, proposal, price),
      total: frozen?.total ?? price.totalFormatted,
      signed,
    });
  }
  const name = documentRef(kind === 'sow' ? 'SOW' : 'PROP', engagement.engagement_ref);
  return new NextResponse(new Uint8Array(pdf), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${name}.pdf"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}
