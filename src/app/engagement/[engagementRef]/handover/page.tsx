import { notFound } from 'next/navigation';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import StageHeader from '../components/StageHeader';
import LockedStageCard from '../components/LockedStageCard';
import { getEngagementStages } from '@/lib/engagements/db';
import { openEngagement } from '@/lib/engagements/access';
import { FINISHED_STATUSES, readPublished, WAITING_STATUSES } from '@/lib/engagements/project-record';
import HandoverStageClient from './HandoverStageClient';

export const dynamic = 'force-dynamic';

export default async function HandoverPage({ params }: { params: Promise<{ engagementRef: string }> }) {
  const { engagementRef } = await params;
  const engagement = await openEngagement(engagementRef);
  if (!engagement) notFound();
  const isSuperAdmin = await isCurrentUserSuperAdmin();
  const stages = await getEngagementStages(engagement.id);
  const stage = stages.find((s) => s.stage_key === 'handover');
  if (!stage || stage.status === 'locked') {
    return (
      <div className="space-y-6">
        <StageHeader engagementRef={engagementRef} stageKey="handover" status="locked" isSuperAdmin={isSuperAdmin} />
        <LockedStageCard engagementRef={engagementRef} stageKey="handover" />
      </div>
    );
  }
  const state = FINISHED_STATUSES.includes(stage.status) ? 'finished' : WAITING_STATUSES.includes(stage.status) ? 'waiting' : 'open';

  return (
    <div className="space-y-6">
      <StageHeader engagementRef={engagementRef} stageKey="handover" status={stage.status} isSuperAdmin={isSuperAdmin} />
      <HandoverStageClient engagementRef={engagementRef} companyName={engagement.company_name} contactName={engagement.contact_name} contactEmail={engagement.contact_email} content={readPublished(stage.snapshot)} state={state} />
    </div>
  );
}
