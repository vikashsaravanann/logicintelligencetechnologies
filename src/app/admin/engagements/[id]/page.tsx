import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireCapabilityPage } from '@/lib/auth/session';
import { hasCapability } from '@/config/roles';
import { listChangeRequests } from '@/lib/client-portal/v4-actions';
import { redactChangeRequestsForStaff } from '@/lib/engagements/redaction';
import {
  getEngagementByRef,
  getEngagementStages,
  getEngagementDocumentLinks,
  listIdentityChangeRequests,
} from '@/lib/engagements/db';
import { AdminBackLink } from '../../components/AdminBackLink';
import EngagementDetailAdminClient from './EngagementDetailAdminClient';
import { ChangeRequestsPanel } from '../components/ChangeRequestsPanel';

export const metadata: Metadata = {
  title: 'Manage Engagement Lifecycle | Admin | Logic Intelligence Technologies',
  description: 'Engagement detail: stages, submissions, payments and audit history.',
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = 'force-dynamic';

interface AdminEngagementDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ stage?: string }>;
}

export default async function AdminEngagementDetailPage({ params, searchParams }: AdminEngagementDetailPageProps) {
  const { id } = await params;
  const query = searchParams ? await searchParams : {};
  const session = await requireCapabilityPage('clients.read', `/admin/engagements/${id}`);
  const canAnswer = hasCapability(session.role, 'engagement.pricing.manage');

  const engagement = await getEngagementByRef(id);

  if (!engagement) {
    notFound();
  }

  const stages = await getEngagementStages(engagement.id);
  const documents = await getEngagementDocumentLinks(engagement.id);
  const identityRequests = await listIdentityChangeRequests(engagement.id);
  const changeRequests = redactChangeRequestsForStaff(await listChangeRequests({ engagementRef: engagement.engagement_ref }), canAnswer);

  return (
    <div className="space-y-6">
      <AdminBackLink href="/admin/engagements" label="All Engagements" />

      <EngagementDetailAdminClient
        engagement={engagement}
        initialStages={stages}
        documents={documents}
        identityRequests={identityRequests}
        initialActiveStageKey={query.stage as any}
      />

      <ChangeRequestsPanel requests={changeRequests} canAnswer={canAnswer} />
    </div>
  );
}
