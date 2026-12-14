import { AdminPageHeader, adminButton } from "@/components/portal/ui";
import { Metadata } from 'next';
import Link from 'next/link';
import { requireCapabilityPage } from '@/lib/auth/session';
import { listAllEngagements, listIdentityChangeRequests } from '@/lib/engagements/db';
import { AdminBackLink } from '../components/AdminBackLink';
import EngagementsAdminClient from './EngagementsAdminClient';

export const metadata: Metadata = {
  title: 'Engagements | Admin | Logic Intelligence Technologies',
  description: 'Every client project, its current step, and what is waiting on you.',
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = 'force-dynamic';

export default async function AdminEngagementsPage() {
  await requireCapabilityPage('clients.read', '/admin/engagements');

  const engagements = await listAllEngagements();
  const identityRequests = await listIdentityChangeRequests();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Command Center" />}
        title="Engagements"
        description="Every client project, the step it is on, and what is waiting on you."
        actions={
          <Link href="/admin/engagements/new" className={adminButton("primary")}>
            New engagement
          </Link>
        }
      />

      <EngagementsAdminClient
        initialEngagements={engagements}
        initialIdentityRequests={identityRequests}
      />
    </div>
  );
}
