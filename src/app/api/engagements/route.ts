import { NextResponse, type NextRequest } from 'next/server';
import { requireCapabilityApi } from '@/lib/auth/session';
import { listAllEngagements } from '@/lib/engagements/db';

export const dynamic = 'force-dynamic';

/** The projects that a staff member can be assigned to (Admin → Workspaces). A new project opens with openProject. */
export async function GET(req: NextRequest) {
  const auth = await requireCapabilityApi(req, 'clients.read');
  if (!auth.ok) return NextResponse.json({ success: false, error: 'Admin access required.' }, { status: 403 });
  return NextResponse.json({ success: true, engagements: await listAllEngagements() });
}
