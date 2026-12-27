import { notFound } from 'next/navigation';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import StageHeader from '../components/StageHeader';
import LockedStageCard from '../components/LockedStageCard';
import { getEngagementStages } from '@/lib/engagements/db';
import { openEngagement } from '@/lib/engagements/access';
import { isStageDone } from '@/lib/engagements/types';
import { readPublished } from '@/lib/engagements/project-record';
import DevelopmentStageClient, { type ChangeRequest } from './DevelopmentStageClient';

export const dynamic = 'force-dynamic';

export default async function DevelopmentPage({ params }: { params: Promise<{ engagementRef: string }> }) {
  const { engagementRef } = await params;
  const engagement = await openEngagement(engagementRef);
  if (!engagement) notFound();
  const isSuperAdmin = await isCurrentUserSuperAdmin();
  const stages = await getEngagementStages(engagement.id);
  const stage = stages.find((s) => s.stage_key === 'development');
  if (!stage || stage.status === 'locked') {
    return (
      <div className="space-y-6">
        <StageHeader engagementRef={engagementRef} stageKey="development" status="locked" isSuperAdmin={isSuperAdmin} />
        <LockedStageCard engagementRef={engagementRef} stageKey="development" />
      </div>
    );
  }
  const rfcs = (stage.snapshot as { rfcs?: ChangeRequest[] } | null)?.rfcs;

  return (
    <div className="space-y-6">
      <StageHeader engagementRef={engagementRef} stageKey="development" status={stage.status} isSuperAdmin={isSuperAdmin} />
      <DevelopmentStageClient engagementRef={engagementRef} contactName={engagement.contact_name} contactEmail={engagement.contact_email} content={readPublished(stage.snapshot)} requests={Array.isArray(rfcs) ? rfcs : []} finished={isStageDone(stage.status)} />
    </div>
  );
}
