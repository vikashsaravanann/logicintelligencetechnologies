import { countCompletedSteps, ENGAGEMENT_STEP_COUNT } from '@/lib/engagements/types';
import React from 'react';
import { Metadata } from 'next';
import { listAllEngagements, getEngagementStages } from '@/lib/engagements/db';
import EngagementHubClient, { EngagementWithStages } from './EngagementHubClient';

import { PortalThemePill, PortalThemeRoot } from '@/components/portal-shell/PortalThemeSwitch';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Client Lifecycle & Engagement Registry | Logic Intelligence Technologies',
  description:
    'Client engagement lifecycle: requirements, quotations, agreements, online Logic Intelligence Technologies payments, delivery and handover.',
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = 'force-dynamic';

type PageProps = {
  searchParams?: Promise<{ status?: string; q?: string }>;
};

export default async function EngagementHubPage({ searchParams }: PageProps) {
  const isSuperAdmin = await isCurrentUserSuperAdmin();
  if (!isSuperAdmin) {
    redirect('/client/projects'); // The list of all projects belongs to the company. Clients have their own.
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const statusFilter = resolvedParams.status?.trim() || '';
  const query = resolvedParams.q?.trim().toLowerCase() || '';

  const rawEngagements = await listAllEngagements();

  // Populate stage telemetry for each engagement
  const engagementsWithStages: EngagementWithStages[] = await Promise.all(
    rawEngagements.map(async (eng) => {
      const stages = await getEngagementStages(eng.id);
      const completedCount = countCompletedSteps(stages);
      return {
        ...eng,
        stages,
        completedCount,
        progressPercent: Math.round((completedCount / ENGAGEMENT_STEP_COUNT) * 100),
      };
    })
  );

  return (
    <PortalThemeRoot className="min-h-screen bg-[var(--lit-white,#FFFFFF)] font-sans text-[var(--lit-ink,#121826)] py-8 px-4 sm:px-6 lg:px-8 selection:bg-[var(--lit-blue,#1565C0)]/15 selection:text-[var(--lit-navy,#0B2545)]">
      <div className="mx-auto mb-4 flex max-w-7xl items-center justify-end">
        <PortalThemePill />
      </div>
      <EngagementHubClient
        initialEngagements={engagementsWithStages}
        initialStatusFilter={statusFilter}
        initialQuery={query}
        isSuperAdmin={isSuperAdmin}
      />
    </PortalThemeRoot>
  );
}
