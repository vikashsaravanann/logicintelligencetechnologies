import { notFound } from 'next/navigation';
import { openEngagement } from '@/lib/engagements/access';
import RequestCorrectionClient from './RequestCorrectionClient';

export default async function RequestCorrectionPage({
  params,
}: {
  params: Promise<{ engagementRef: string }>;
}) {
  const { engagementRef } = await params;
  const engagement = await openEngagement(engagementRef);
  if (!engagement) notFound();

  return (
    <RequestCorrectionClient
      engagementId={engagement.id}
      engagementRef={engagement.engagement_ref}
      currentCompanyName={engagement.company_name}
    />
  );
}
