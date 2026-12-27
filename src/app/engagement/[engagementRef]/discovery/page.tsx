import React from 'react';
import { notFound } from 'next/navigation';
import { getStageByKey } from '@/lib/engagements/db';
import { openEngagement } from '@/lib/engagements/access';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import StageHeader from '../components/StageHeader';
import LockedStageCard from '../components/LockedStageCard';
import DiscoveryStageClient from './DiscoveryStageClient';

interface DiscoveryPageProps {
  params: Promise<{ engagementRef: string }>;
}

export default async function DiscoveryStagePage({ params }: DiscoveryPageProps) {
  const { engagementRef } = await params;
  const engagement = await openEngagement(engagementRef);
  if (!engagement) notFound();

  const isSuperAdmin = await isCurrentUserSuperAdmin();
  const stage = await getStageByKey(engagement.id, 'discovery');
  if (stage?.status === 'locked') {
    return (
      <div className="space-y-6">
        <StageHeader engagementRef={engagementRef} stageKey="discovery" status="locked" isSuperAdmin={isSuperAdmin} />
        <LockedStageCard engagementRef={engagementRef} stageKey="discovery" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <StageHeader
        engagementRef={engagementRef}
        stageKey="discovery"
        status={stage?.status || 'available'}
        isSuperAdmin={isSuperAdmin}
      />

      <DiscoveryStageClient
        engagementRef={engagementRef}
        companyName={engagement.company_name}
        contactName={engagement.contact_name}
        contactEmail={engagement.contact_email}
        initialStatus={stage?.status}
        initialData={stage?.snapshot}
      />
    </div>
  );
}
