import 'server-only';
import { getStaffSession } from '@/lib/auth/session';
import { getVerifiedClientUser } from '@/lib/auth/client-auth';
import { assertClientEngagementAccess } from '@/lib/auth/client-identity';
import type { ClientEngagement } from './types';

/** True for the client of this project and for the Super Admin. Staff do not see prices or contracts. */
export async function canReadContract(engagement: ClientEngagement): Promise<boolean> {
  const staff = await getStaffSession();
  if (staff) return staff.role === 'super_admin';
  const client = await getVerifiedClientUser();
  if (!client) return false;
  return Boolean(await assertClientEngagementAccess(client.user.id, engagement.id)) || engagement.contact_email?.toLowerCase() === client.email;
}
