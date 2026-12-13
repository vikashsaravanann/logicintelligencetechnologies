import { Metadata } from 'next';
import { requireCapabilityPage } from '@/lib/auth/session';
import NewEngagementForm from './NewEngagementForm';

export const metadata: Metadata = {
  title: 'Create Client Engagement | Admin | Logic Intelligence Technologies',
  description: 'Create a client engagement portal and email the client their access link.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function NewEngagementPage() {
  await requireCapabilityPage('clients.write', '/admin/engagements/new');
  return <NewEngagementForm />;
}
