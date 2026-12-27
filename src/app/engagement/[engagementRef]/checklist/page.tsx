import React from 'react';
import { must } from "@/lib/supabase/read";
import { notFound } from 'next/navigation';
import { getStageByKey } from '@/lib/engagements/db';
import { openEngagement } from '@/lib/engagements/access';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import StageHeader from '../components/StageHeader';
import LockedStageCard from '../components/LockedStageCard';
import ChecklistStageClient from './ChecklistStageClient';

interface ChecklistPageProps {
  params: Promise<{ engagementRef: string }>;
}

export default async function ChecklistStagePage({ params }: ChecklistPageProps) {
  const { engagementRef } = await params;
  const engagement = await openEngagement(engagementRef);
  if (!engagement) notFound();

  const isSuperAdmin = await isCurrentUserSuperAdmin();
  const stage = await getStageByKey(engagement.id, 'checklist');
  if (stage?.status === 'locked') {
    return (
      <div className="space-y-6">
        <StageHeader engagementRef={engagementRef} stageKey="checklist" status="locked" isSuperAdmin={isSuperAdmin} />
        <LockedStageCard engagementRef={engagementRef} stageKey="checklist" />
      </div>
    );
  }

  const snapshot = (stage?.snapshot as Record<string, any>) || {};
  let initialSelectedItems: number[] =
    snapshot.selectedItems ||
    snapshot.selected_items ||
    snapshot.selectedPoints ||
    snapshot.selected_points ||
    [];
  let initialNotes: string = snapshot.notes || snapshot.client_notes || '';

  if (initialSelectedItems.length === 0 && (engagement.checklist_invitation_id || engagement.client_id || engagement.contact_email)) {
    try {
      const { supabaseAdmin } = await import('@/lib/supabase/admin');
      let invQuery = supabaseAdmin
        .from('enterprise_checklist_invitations')
        .select('id')
        .limit(1);

      if (engagement.checklist_invitation_id) {
        invQuery = invQuery.eq('id', engagement.checklist_invitation_id);
      } else if (engagement.client_id) {
        invQuery = invQuery.eq('client_id', engagement.client_id);
      } else if (engagement.contact_email) {
        invQuery = invQuery.eq('recipient_email', engagement.contact_email.toLowerCase());
      }

      const { data: invData } = await invQuery;
      if (invData && invData[0]) {
        const respData = await must(supabaseAdmin
          .from('enterprise_checklist_responses')
          .select('id, client_notes')
          .eq('invitation_id', invData[0].id)
          .maybeSingle());

        if (respData) {
          if (!initialNotes && respData.client_notes) {
            initialNotes = respData.client_notes;
          }
          const itemRows = await must(supabaseAdmin
            .from('enterprise_checklist_response_items')
            .select('point_number')
            .eq('response_id', respData.id));

          if (itemRows && itemRows.length > 0) {
            initialSelectedItems = itemRows.map((r: { point_number: number }) => r.point_number);
          }
        }
      }
    } catch {
      // clean fallback
    }
  }

  return (
    <div className="space-y-6">
      <StageHeader
        engagementRef={engagementRef}
        stageKey="checklist"
        status={stage?.status || 'available'}
        isSuperAdmin={isSuperAdmin}
      />

      <ChecklistStageClient
        engagementRef={engagementRef}
        initialSelectedItems={initialSelectedItems}
        initialNotes={initialNotes}
        initialStatus={stage?.status}
      />
    </div>
  );
}
