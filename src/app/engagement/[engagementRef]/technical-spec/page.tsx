import { notFound } from 'next/navigation';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import StageHeader from '../components/StageHeader';
import LockedStageCard from '../components/LockedStageCard';
import { getEngagementStages } from '@/lib/engagements/db';
import { openEngagement } from '@/lib/engagements/access';
import { FINISHED_STATUSES, readPublished, WAITING_STATUSES } from '@/lib/engagements/project-record';
import TechnicalSpecStageClient from './TechnicalSpecStageClient';

export const dynamic = 'force-dynamic';

export default async function TechnicalSpecPage({ params }: { params: Promise<{ engagementRef: string }> }) {
  const { engagementRef } = await params;
  const engagement = await openEngagement(engagementRef);
  if (!engagement) notFound();
  const isSuperAdmin = await isCurrentUserSuperAdmin();
  const stages = await getEngagementStages(engagement.id);
  const stage = stages.find((s) => s.stage_key === 'technical-spec');
  if (!stage || stage.status === 'locked') {
    return (
      <div className="space-y-6">
        <StageHeader engagementRef={engagementRef} stageKey="technical-spec" status="locked" isSuperAdmin={isSuperAdmin} />
        <LockedStageCard engagementRef={engagementRef} stageKey="technical-spec" />
      </div>
    );
  }
  const state = FINISHED_STATUSES.includes(stage.status) ? 'finished' : WAITING_STATUSES.includes(stage.status) ? 'waiting' : 'open';

  return (
    <div className="space-y-6">
      <StageHeader engagementRef={engagementRef} stageKey="technical-spec" status={stage.status} isSuperAdmin={isSuperAdmin} />
      <TechnicalSpecStageClient engagementRef={engagementRef} companyName={engagement.company_name} contactName={engagement.contact_name} content={readPublished(stage.snapshot)} state={state} />
    </div>
  );
}
