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
  const stage = await getStageByKey(engagement.id, 'final-payment');
  if (!stage || stage.status === 'locked') {
    return (
      <div className="space-y-6">
        <StageHeader engagementRef={engagementRef} stageKey="final-payment" status="locked" isSuperAdmin={isSuperAdmin} />
        <LockedStageCard engagementRef={engagementRef} stageKey="final-payment" />
      </div>
    );
  }

  const request = await ensureStagePaymentRequest(engagement, 'final-payment');

  return (
    <div className="space-y-6">
      <StageHeader engagementRef={engagementRef} stageKey="final-payment" status={stage.status} isSuperAdmin={isSuperAdmin} />
      <StagePaymentCard
        title="Final payment (50%)"
        description="Pay the remaining 50% to receive the final handover: source code, credentials and documentation."
        request={request}
        alreadyPaid={isStageDone(stage.status)}
      />
    </div>
  );
}
