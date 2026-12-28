import { sendCorrection } from '@/lib/projects/client-actions';
import { answer, bodyOf, gate } from '@/lib/projects/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request, { params }: { params: Promise<{ ref: string }> }) {
  const stop = await gate(req, 'project-correction', 12);
  return stop ?? answer(await sendCorrection((await params).ref, await bodyOf(req)));
}
