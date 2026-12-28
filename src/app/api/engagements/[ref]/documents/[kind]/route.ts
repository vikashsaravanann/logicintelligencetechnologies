import { NextResponse, type NextRequest } from 'next/server';
import { clientIp, rateLimit } from '@/lib/ai/rate-limit';
import { openEngagement } from '@/lib/engagements/access';
import { documentRef, projectPrice, releasedProposal, signedAgreement, sowChapters } from '@/lib/engagements/project-record';
import { generateSowPdf } from '@/lib/pdf/proposal-pdf';
import { loadProject, snap } from '@/lib/projects/engine';
import { quotationOf } from '@/lib/projects/quote';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** The agreement of a project as a PDF ("sow"). Older links to its proposal lead to the PDF of the quotation. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ ref: string; kind: string }> }) {
  const { ref, kind } = await ctx.params, none = (error = 'Not found', status = 404) => NextResponse.json({ error }, { status });
  if (kind !== 'proposal' && kind !== 'sow') return none();
  if (!(await rateLimit(`project-pdf:${clientIp(req)}`, 30, 10 * 60_000))) return none('Too many requests. Please try again in a few minutes.', 429);
  const open = await openEngagement(ref);
  // Staff see no prices and no contracts.
  if (!open || open.viewer.kind === 'staff') return none();
  const { row } = open;
  if (kind === 'proposal') {
    const quotation = await quotationOf(row.id);
    return quotation?.secure_token ? NextResponse.redirect(new URL(`/api/documents/quotation/${quotation.secure_token}/pdf`, req.url)) : none();
  }
  const p = await loadProject(row.id), proposal = releasedProposal(row), stage = p?.steps.sow;
  if (!p || !proposal || !stage || stage.status === 'locked') return none('The agreement opens when the quotation is accepted.', 409);
  const s = snap(p, 'sow') as Record<string, string | undefined>, price = projectPrice(row);
  const signed = s.signerName && s.signedAt ? { name: s.signerName, title: s.signerTitle ?? '', at: s.signedAt, digest: s.signatureDigest ?? '' } : null, frozen = signed ? signedAgreement(stage.snapshot) : null, reference = documentRef('AGR', row.engagement_ref);
  const pdf = await generateSowPdf({ reference, projectTitle: row.project_title, client: { company: row.company_name, contact: row.contact_name, email: row.contact_email }, chapters: frozen?.chapters ?? sowChapters(row, proposal, price), total: frozen?.total ?? price.totalFormatted, signed });
  return new NextResponse(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${reference}.pdf"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}
