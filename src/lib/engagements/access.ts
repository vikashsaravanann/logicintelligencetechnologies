import 'server-only';
import { cache } from 'react';
import { getStaffSession } from '@/lib/auth/session';
import { getVerifiedClientUser } from '@/lib/auth/client-auth';
import { assertClientEngagementAccess } from '@/lib/auth/client-identity';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { must } from '@/lib/supabase/read';
import { getEngagementByRef } from './db';
import type { ClientEngagement } from './types';

export interface Viewer { kind: 'client' | 'admin' | 'staff'; userId: string; email: string }

/** The signed-in client, or null. Staff and the Super Admin are never a client here, whatever address they use. */
async function clientOf(engagement: ClientEngagement): Promise<Viewer | null> {
  const client = await getVerifiedClientUser();
  if (!client) return null;
  const his = engagement.contact_email?.trim().toLowerCase() === client.email || (await assertClientEngagementAccess(client.user.id, engagement.id));
  return his ? { kind: 'client', userId: client.user.id, email: client.email } : null;
}

/**
 * Who looks at this project: its client with a confirmed address, the Super Admin, or a staff member who is assigned to
 * it today. null: nobody who may see it. Every page and every address asks for itself, because Next.js can render a page
 * without running its layout again.
 */
export const viewerOf = cache(async (engagement: ClientEngagement): Promise<Viewer | null> => {
  const staff = await getStaffSession();
  if (!staff) return clientOf(engagement);
  if (staff.role === 'super_admin') return { kind: 'admin', userId: staff.userId, email: staff.email ?? '' };
  const mine = ((await must(supabaseAdmin.from('staff_client_assignments').select('id, expires_at').eq('staff_user_id', staff.userId).eq('engagement_id', engagement.id).eq('status', 'active').limit(5))) ?? []) as { expires_at: string | null }[];
  return mine.some((a) => !a.expires_at || Date.parse(a.expires_at) > Date.now()) ? { kind: 'staff', userId: staff.userId, email: staff.email ?? '' } : null;
});

/** The project and who looks at it, or null when there is no such project for this person. */
export const openEngagement = cache(async (ref: string): Promise<{ row: ClientEngagement; viewer: Viewer } | null> => {
  const row = await getEngagementByRef(ref), viewer = row ? await viewerOf(row) : null;
  return row && viewer ? { row, viewer } : null;
});

/** True for the client of this project and for the Super Admin. Staff do not see prices or contracts. */
export async function canReadContract(engagement: ClientEngagement): Promise<boolean> {
  const viewer = await viewerOf(engagement);
  return viewer?.kind === 'client' || viewer?.kind === 'admin';
}
