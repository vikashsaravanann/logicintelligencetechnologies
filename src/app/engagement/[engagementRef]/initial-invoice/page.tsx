import { isStageDone } from '@/lib/engagements/types';
import { notFound } from 'next/navigation';
import { getStageByKey } from '@/lib/engagements/db';
import { openEngagement } from '@/lib/engagements/access';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import { ensureStagePaymentRequest } from '@/lib/payments/stage-requests';
import StageHeader from '../components/StageHeader';
import LockedStageCard from '../components/LockedStageCard';
import StagePaymentCard from '../components/StagePaymentCard';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ engagementRef: string }>;
}

export default async function StagePaymentPage({ params }: PageProps) {
  const { engagementRef } = await params;
  const engagement = await openEngagement(engagementRef);
  if (!engagement) notFound();

  const isSuperAdmin = await isCurrentUserSuperAdmin();
  const stage = await getStageByKey(engagement.id, 'initial-invoice');
  if (!stage || stage.status === 'locked') {
    return (
      <div className="space-y-6">
        <StageHeader engagementRef={engagementRef} stageKey="initial-invoice" status="locked" isSuperAdmin={isSuperAdmin} />
        <LockedStageCard engagementRef={engagementRef} stageKey="initial-invoice" />
      </div>
    );
  }

  const request = await ensureStagePaymentRequest(engagement, 'initial-invoice');

  return (
    <div className="space-y-6">
      <StageHeader engagementRef={engagementRef} stageKey="initial-invoice" status={stage.status} isSuperAdmin={isSuperAdmin} />
      <StagePaymentCard
        title="Advance payment (50%)"
        description="Pay the 50% advance to start development. Payment is confirmed automatically and your invoice and receipt are emailed straight away."
        request={request}
        alreadyPaid={isStageDone(stage.status)}
      />
    </div>
  );
}
