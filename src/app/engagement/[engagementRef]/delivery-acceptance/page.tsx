import { notFound } from 'next/navigation';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import StageHeader from '../components/StageHeader';
import LockedStageCard from '../components/LockedStageCard';
import { getEngagementStages } from '@/lib/engagements/db';
import { openEngagement } from '@/lib/engagements/access';
import { FINISHED_STATUSES, readPublished, WAITING_STATUSES } from '@/lib/engagements/project-record';
import DeliveryAcceptanceStageClient from './DeliveryAcceptanceStageClient';

export const dynamic = 'force-dynamic';

export default async function DeliveryAcceptancePage({ params }: { params: Promise<{ engagementRef: string }> }) {
  const { engagementRef } = await params;
  const engagement = await openEngagement(engagementRef);
  if (!engagement) notFound();
  const isSuperAdmin = await isCurrentUserSuperAdmin();
  const stages = await getEngagementStages(engagement.id);
  const stage = stages.find((s) => s.stage_key === 'delivery-acceptance');
  if (!stage || stage.status === 'locked') {
    return (
      <div className="space-y-6">
        <StageHeader engagementRef={engagementRef} stageKey="delivery-acceptance" status="locked" isSuperAdmin={isSuperAdmin} />
        <LockedStageCard engagementRef={engagementRef} stageKey="delivery-acceptance" />
      </div>
    );
  }
  const snap = (stage.snapshot ?? {}) as Record<string, string | undefined>;
  const state = FINISHED_STATUSES.includes(stage.status) ? 'finished' : WAITING_STATUSES.includes(stage.status) ? 'waiting' : 'open';

  return (
    <div className="space-y-6">
      <StageHeader engagementRef={engagementRef} stageKey="delivery-acceptance" status={stage.status} isSuperAdmin={isSuperAdmin} />
      <DeliveryAcceptanceStageClient
        engagementRef={engagementRef}
        companyName={engagement.company_name}
        contactName={engagement.contact_name}
        contactEmail={engagement.contact_email}
        content={readPublished(stage.snapshot)}
        state={state}
        decision={snap.acceptanceDecision}
      />
    </div>
  );
}
