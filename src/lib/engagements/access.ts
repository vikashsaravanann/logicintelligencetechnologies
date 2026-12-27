import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { getStaffSession } from '@/lib/auth/session';
import { getVerifiedClientUser } from '@/lib/auth/client-auth';
import { assertClientEngagementAccess } from '@/lib/auth/client-identity';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { getEngagementByRef } from './db';
import type { ClientEngagement } from './types';

/** True for the client of this project and for the Super Admin. Staff do not see prices or contracts. */
export async function canReadContract(engagement: ClientEngagement): Promise<boolean> {
  const staff = await getStaffSession();
  if (staff) return staff.role === 'super_admin';
  const client = await getVerifiedClientUser();
  if (!client) return false;
  return Boolean(await assertClientEngagementAccess(client.user.id, engagement.id)) || engagement.contact_email?.toLowerCase() === client.email;
}

/**
 * The project of a portal page, only for someone who may open it: the Super Admin, assigned staff, or the client
 * of this project with a confirmed address. Every page asks for itself, because Next.js can render a page
 * without running its layout again. A visitor who is not signed in is sent to the login page.
 */
export const openEngagement = cache(async (engagementRef: string): Promise<ClientEngagement | null> => {
  const engagement = await getEngagementByRef(engagementRef);
  if (!engagement) return null;

  const staff = await getStaffSession();
  if (staff) {
    if (staff.role === 'super_admin') return engagement;
    const { data: assignment } = await supabaseAdmin
      .from('staff_client_assignments')
      .select('id, expires_at')
      .eq('staff_user_id', staff.userId)
      .eq('engagement_id', engagement.id)
      .eq('status', 'active')
      .maybeSingle();
    const current = assignment && (!assignment.expires_at || new Date(assignment.expires_at).getTime() > Date.now());
    return current ? engagement : null;
  }

  const client = await getVerifiedClientUser();
  if (!client) redirect(`/login?next=${encodeURIComponent(`/engagement/${engagementRef}`)}`);
  const mayOpen =
    (await assertClientEngagementAccess(client.user.id, engagement.id)) ||
    engagement.contact_email?.toLowerCase() === client.email;
  return mayOpen ? engagement : null;
});
