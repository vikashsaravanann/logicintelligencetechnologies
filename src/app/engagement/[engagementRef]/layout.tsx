import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getEngagementByRef, getEngagementStages } from '@/lib/engagements/db';
import { ENGAGEMENT_STEP_COUNT, countCompletedSteps } from '@/lib/engagements/types';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import { getStaffSession } from '@/lib/auth/session';
import { getVerifiedClientUser } from '@/lib/auth/client-auth';
import { assertClientEngagementAccess } from '@/lib/auth/client-identity';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { EngagementPortalShell } from './components/EngagementPortalShell';

export const metadata = {
  title: 'Client Lifecycle Portal · Logic Intelligence Technologies',
  description: 'Confidential client lifecycle engagement portal for enterprise delivery and milestone governance.',
  robots: {
    index: false,
    follow: false,
  },
};

interface EngagementLayoutProps {
  children: React.ReactNode;
  params: Promise<{ engagementRef: string }>;
}

export default async function EngagementLayout({ children, params }: EngagementLayoutProps) {
  const { engagementRef } = await params;
  const engagement = await getEngagementByRef(engagementRef);

  if (!engagement) {
    notFound();
  }

  let isAuthorized = false;
  const staff = await getStaffSession();
  if (staff) {
    if (staff.role === 'super_admin') {
      isAuthorized = true;
    } else {
      const { data: assignment } = await supabaseAdmin
        .from('staff_client_assignments')
        .select('id, expires_at')
        .eq('staff_user_id', staff.userId)
        .eq('engagement_id', engagement.id)
        .eq('status', 'active')
        .maybeSingle();
      if (assignment && (!assignment.expires_at || new Date(assignment.expires_at).getTime() > Date.now())) {
        isAuthorized = true;
      }
    }
  } else {
    const client = await getVerifiedClientUser();
    if (client) {
      const hasAccess = await assertClientEngagementAccess(client.user.id, engagement.id);
      if (
        hasAccess ||
        (engagement.contact_email && engagement.contact_email.toLowerCase() === client.email)
      ) {
        isAuthorized = true;
      }
    } else {
      redirect(`/login?next=${encodeURIComponent(`/engagement/${engagementRef}`)}`);
    }
  }

  if (!isAuthorized) {
    notFound();
  }

  const stages = await getEngagementStages(engagement.id);
  const isSuperAdmin = await isCurrentUserSuperAdmin();

  const completedCount = countCompletedSteps(stages);
  const progressPercent = Math.round((completedCount / ENGAGEMENT_STEP_COUNT) * 100);

  return (
    <EngagementPortalShell
      engagementId={engagement.id || ''}
      engagementRef={engagement.engagement_ref || engagementRef}
      companyName={engagement.company_name || 'Client Engagement'}
      completedCount={completedCount}
      stepCount={ENGAGEMENT_STEP_COUNT}
      progressPercent={progressPercent}
      isSuperAdmin={isSuperAdmin}
      isClient={!staff}
    >
      {children}
    </EngagementPortalShell>
  );
}
