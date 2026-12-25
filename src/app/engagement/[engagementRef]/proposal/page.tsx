import { notFound } from 'next/navigation';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import StageHeader from '../components/StageHeader';
import LockedStageCard from '../components/LockedStageCard';
import { getEngagementByRef, getEngagementStages } from '@/lib/engagements/db';
import { projectPrice, releasedProposal } from '@/lib/engagements/project-record';
import { priceLines } from '@/lib/engagements/proposal-document';
import { canReadContract } from '@/lib/engagements/access';
import ProposalStageClient from './ProposalStageClient';

export const dynamic = 'force-dynamic';

export default async function ProposalPage({ params }: { params: Promise<{ engagementRef: string }> }) {
  const { engagementRef } = await params;
  const engagement = await getEngagementByRef(engagementRef);
  if (!engagement) notFound();
  const isSuperAdmin = await isCurrentUserSuperAdmin();
  const stages = await getEngagementStages(engagement.id);
  const stage = stages.find((s) => s.stage_key === 'proposal');
  if (!stage || stage.status === 'locked') {
    return (
      <div className="space-y-6">
        <StageHeader engagementRef={engagementRef} stageKey="proposal" status="locked" isSuperAdmin={isSuperAdmin} />
        <LockedStageCard engagementRef={engagementRef} stageKey="proposal" />
      </div>
    );
  }
  const mayRead = await canReadContract(engagement);
  const proposal = mayRead ? releasedProposal(engagement) : null;

  return (
    <div className="space-y-6">
      <StageHeader engagementRef={engagementRef} stageKey="proposal" status={stage.status} isSuperAdmin={isSuperAdmin} />
      <ProposalStageClient
        engagementRef={engagementRef}
        companyName={engagement.company_name}
        contactName={engagement.contact_name}
        projectTitle={engagement.project_title}
        proposal={proposal}
        price={proposal ? priceLines(projectPrice(engagement, stages)) : null}
      />
    </div>
  );
}
