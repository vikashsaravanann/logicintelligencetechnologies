import React from 'react';
import { notFound } from 'next/navigation';
import { getEngagementStages } from '@/lib/engagements/db';
import { openEngagement } from '@/lib/engagements/access';
import { ENGAGEMENT_STEP_COUNT, countCompletedSteps } from '@/lib/engagements/types';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import { getStaffSession } from '@/lib/auth/session';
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
  const engagement = await openEngagement(engagementRef);
  if (!engagement) {
    notFound();
  }
  const staff = await getStaffSession();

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
