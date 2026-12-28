import { clientAct } from '@/lib/projects/client-actions';
import { answer, bodyOf, callerOf, gate } from '@/lib/projects/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** One action of the client on one step of his project: { do: "send" | "accept" | "change" | "sign" | "start" | "confirm" | "message", ... }. */
export async function POST(req: Request, { params }: { params: Promise<{ ref: string; step: string }> }) {
  const stop = await gate(req, 'project-step');
  if (stop) return stop;
  const { ref, step } = await params;
  return answer(await clientAct(ref, step, await bodyOf(req), callerOf(req)));
}
