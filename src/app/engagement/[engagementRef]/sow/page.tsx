import { notFound } from 'next/navigation';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import StageHeader from '../components/StageHeader';
import LockedStageCard from '../components/LockedStageCard';
import { getEngagementByRef, getEngagementStages } from '@/lib/engagements/db';
import { documentRef, FINISHED_STATUSES, projectPrice, releasedProposal, signedAgreement, sowChapters, WAITING_STATUSES } from '@/lib/engagements/project-record';
import { canReadContract } from '@/lib/engagements/access';
import SowStageClient from './SowStageClient';

export const dynamic = 'force-dynamic';

export default async function SowPage({ params }: { params: Promise<{ engagementRef: string }> }) {
  const { engagementRef } = await params;
  const engagement = await getEngagementByRef(engagementRef);
  if (!engagement) notFound();
  const isSuperAdmin = await isCurrentUserSuperAdmin();
  const stages = await getEngagementStages(engagement.id);
  const stage = stages.find((s) => s.stage_key === 'sow');
  if (!stage || stage.status === 'locked') {
    return (
      <div className="space-y-6">
        <StageHeader engagementRef={engagementRef} stageKey="sow" status="locked" isSuperAdmin={isSuperAdmin} />
        <LockedStageCard engagementRef={engagementRef} stageKey="sow" />
      </div>
    );
  }
  const proposal = (await canReadContract(engagement)) ? releasedProposal(engagement) : null;
  const price = projectPrice(engagement, stages);
  const snap = (stage.snapshot ?? {}) as Record<string, string | undefined>;
  const state = FINISHED_STATUSES.includes(stage.status) ? 'finished'
    : WAITING_STATUSES.includes(stage.status) && snap.signedAt ? 'waiting' : 'open';
  const signed = proposal && state !== 'open' && snap.signerName && snap.signedAt
    ? { name: snap.signerName, title: snap.signerTitle ?? '', at: snap.signedAt, digest: snap.signatureDigest ?? '' }
    : null;
  const frozen = signed ? signedAgreement(stage.snapshot) : null;

  return (
    <div className="space-y-6">
      <StageHeader engagementRef={engagementRef} stageKey="sow" status={stage.status} isSuperAdmin={isSuperAdmin} />
      <SowStageClient
        engagementRef={engagementRef}
        reference={documentRef('SOW', engagement.engagement_ref)}
        companyName={engagement.company_name}
        contactName={engagement.contact_name}
        contactEmail={engagement.contact_email}
        chapters={proposal && price.isPriced ? frozen?.chapters ?? sowChapters(engagement, proposal, price) : []}
        total={frozen?.total ?? price.totalFormatted}
        deposit={frozen?.deposit ?? price.depositFormatted}
        settlement={frozen?.settlement ?? price.settlementFormatted}
        state={state}
        signed={signed}
      />
    </div>
  );
}
