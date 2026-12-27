import { notFound } from 'next/navigation';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import StageHeader from '../components/StageHeader';
import LockedStageCard from '../components/LockedStageCard';
import { getEngagementStages } from '@/lib/engagements/db';
import { openEngagement } from '@/lib/engagements/access';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { must } from "@/lib/supabase/read";
import { isStageDone } from '@/lib/engagements/types';
import SupportStageClient, { type ProjectTicket } from './SupportStageClient';

export const dynamic = 'force-dynamic';

export default async function SupportPage({ params }: { params: Promise<{ engagementRef: string }> }) {
  const { engagementRef } = await params;
  const engagement = await openEngagement(engagementRef);
  if (!engagement) notFound();
  const isSuperAdmin = await isCurrentUserSuperAdmin();
  const stages = await getEngagementStages(engagement.id);
  const stage = stages.find((s) => s.stage_key === 'support');
  if (!stage || stage.status === 'locked') {
    return (
      <div className="space-y-6">
        <StageHeader engagementRef={engagementRef} stageKey="support" status="locked" isSuperAdmin={isSuperAdmin} />
        <LockedStageCard engagementRef={engagementRef} stageKey="support" />
      </div>
    );
  }
  const rows = await must(supabaseAdmin
    .from('support_tickets')
    .select('ticket_ref, subject, status, severity, created_at')
    .eq('engagement_id', engagement.id)
    .order('created_at', { ascending: false })
    .limit(100));
  const tickets: ProjectTicket[] = (rows ?? []).map((t) => ({ reference: t.ticket_ref ?? '', subject: t.subject, status: t.status, severity: t.severity, createdAt: t.created_at }));
  const handover = stages.find((s) => s.stage_key === 'handover');
  const handedOver = handover && isStageDone(handover.status) ? handover.approved_at ?? handover.completed_at : null;
  const end = handedOver ? new Date(new Date(handedOver).getTime() + 30 * 86_400_000) : null;
  const warrantyActive = end !== null && end > new Date();

  return (
    <div className="space-y-6">
      <StageHeader engagementRef={engagementRef} stageKey="support" status={stage.status} isSuperAdmin={isSuperAdmin} />
      <SupportStageClient
        engagementRef={engagementRef}
        contactName={engagement.contact_name}
        contactEmail={engagement.contact_email}
        tickets={tickets}
        warrantyUntil={end?.toISOString() ?? null}
        warrantyActive={warrantyActive}
      />
    </div>
  );
}
