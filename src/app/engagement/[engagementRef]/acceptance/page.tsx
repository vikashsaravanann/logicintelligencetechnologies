import { notFound } from 'next/navigation';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import StageHeader from '../components/StageHeader';
import LockedStageCard from '../components/LockedStageCard';
import { getEngagementByRef, getEngagementStages } from '@/lib/engagements/db';
import { FINISHED_STATUSES, projectPrice, releasedProposal, WAITING_STATUSES } from '@/lib/engagements/project-record';
import { priceLines } from '@/lib/engagements/proposal-document';
import { canReadContract } from '@/lib/engagements/access';
import AcceptanceStageClient from './AcceptanceStageClient';

export const dynamic = 'force-dynamic';

export default async function AcceptancePage({ params }: { params: Promise<{ engagementRef: string }> }) {
  const { engagementRef } = await params;
  const engagement = await getEngagementByRef(engagementRef);
  if (!engagement) notFound();
  const isSuperAdmin = await isCurrentUserSuperAdmin();
  const stages = await getEngagementStages(engagement.id);
  const stage = stages.find((s) => s.stage_key === 'acceptance');
  if (!stage || stage.status === 'locked') {
    return (
      <div className="space-y-6">
        <StageHeader engagementRef={engagementRef} stageKey="acceptance" status="locked" isSuperAdmin={isSuperAdmin} />
        <LockedStageCard engagementRef={engagementRef} stageKey="acceptance" />
      </div>
    );
  }
  const proposal = (await canReadContract(engagement)) ? releasedProposal(engagement) : null;
  const snap = (stage.snapshot ?? {}) as Record<string, string | undefined>;
  const state = FINISHED_STATUSES.includes(stage.status) ? 'finished'
    : stage.status === 'changes_requested' ? 'declined'
      : WAITING_STATUSES.includes(stage.status) ? 'waiting' : 'open';

  return (
    <div className="space-y-6">
      <StageHeader engagementRef={engagementRef} stageKey="acceptance" status={stage.status} isSuperAdmin={isSuperAdmin} />
      <AcceptanceStageClient
        engagementRef={engagementRef}
        companyName={engagement.company_name}
        contactName={engagement.contact_name}
        contactEmail={engagement.contact_email}
        proposal={proposal}
        price={proposal ? priceLines(projectPrice(engagement, stages)) : null}
        state={state}
        acceptedBy={snap.signerName}
      />
    </div>
  );
}
