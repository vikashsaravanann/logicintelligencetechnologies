import { notFound } from 'next/navigation';
import { getEngagementByRef } from '@/lib/engagements/db';
import RequestCorrectionClient from './RequestCorrectionClient';

export default async function RequestCorrectionPage({
  params,
}: {
  params: Promise<{ engagementRef: string }>;
}) {
  const { engagementRef } = await params;
  const engagement = await getEngagementByRef(engagementRef);
  if (!engagement) notFound();

  return (
    <RequestCorrectionClient
      engagementId={engagement.id}
      engagementRef={engagement.engagement_ref}
      currentCompanyName={engagement.company_name}
    />
  );
}
