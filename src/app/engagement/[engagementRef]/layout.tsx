import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound, redirect } from 'next/navigation';
import { getEngagementByRef, getEngagementStages } from '@/lib/engagements/db';
import { CANONICAL_13_STAGES, ORDERED_STAGE_KEYS, ENGAGEMENT_STEP_COUNT, countCompletedSteps } from '@/lib/engagements/types';
import { isCurrentUserSuperAdmin } from '@/lib/auth/is-super-admin';
import { getStaffSession } from '@/lib/auth/session';
import { getVerifiedClientUser } from '@/lib/auth/client-auth';
import { assertClientEngagementAccess } from '@/lib/auth/client-identity';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { SuperAdminInspectButton } from '@/components/shared/SuperAdminInspectButton';
import IdentityCorrectionButton from './components/IdentityCorrectionButton';

export const metadata = {
  title: 'Client Lifecycle Portal · Logic Intelligence Technologies',
  description: 'Confidential client lifecycle engagement portal for enterprise delivery and milestone governance.',
  robots: {
    index: false,
    follow: false,
  },
};

interface EngagementLayoutProps {
  children: React.ReactNode;
  params: Promise<{ engagementRef: string }>;
}

export default async function EngagementLayout({ children, params }: EngagementLayoutProps) {
  const { engagementRef } = await params;
  const engagement = await getEngagementByRef(engagementRef);

  if (!engagement) {
    notFound();
  }

  let isAuthorized = false;
  const staff = await getStaffSession();
  if (staff) {
    if (staff.role === 'super_admin') {
      isAuthorized = true;
    } else {
      const { data: assignment } = await supabaseAdmin
        .from('staff_client_assignments')
        .select('id, expires_at')
        .eq('staff_user_id', staff.userId)
        .eq('engagement_id', engagement.id)
        .eq('status', 'active')
        .maybeSingle();
      if (assignment && (!assignment.expires_at || new Date(assignment.expires_at).getTime() > Date.now())) {
        isAuthorized = true;
      }
    }
  } else {
    const client = await getVerifiedClientUser();
    if (client) {
      const hasAccess = await assertClientEngagementAccess(client.user.id, engagement.id);
      if (
        hasAccess ||
        (engagement.contact_email && engagement.contact_email.toLowerCase() === client.email)
      ) {
        isAuthorized = true;
      }
    } else {
      redirect(`/login?next=${encodeURIComponent(`/engagement/${engagementRef}`)}`);
    }
  }

  if (!isAuthorized) {
    notFound();
  }

  const stages = await getEngagementStages(engagement.id);
  const isSuperAdmin = await isCurrentUserSuperAdmin();

  const completedCount = countCompletedSteps(stages);
  const progressPercent = Math.round((completedCount / ENGAGEMENT_STEP_COUNT) * 100);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#121826] font-sans flex flex-col overflow-x-hidden selection:bg-[#1565C0]/20 selection:text-[#0B2545]">
      {/* Unified Private-Portal Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DFE7EF] shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3 sm:py-4">
            {/* Brand Logo & Wordmark */}
            <Link href={`/engagement/${engagementRef}`} className="flex items-center gap-3 group min-w-0">
              <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden border border-[#DFE7EF] shadow-2xs bg-white p-0.5 shrink-0">
                <Image
                  src="/images/logos/circular/lit-company-uploaded.png"
                  alt="Logic Intelligence Technologies"
                  fill
                  className="object-cover rounded-full"
                  priority
                />
              </div>
              <div className="min-w-0">
                <span className="block text-xs sm:text-[13px] font-bold tracking-wider text-[#0B2545] uppercase truncate">
                  LOGIC INTELLIGENCE TECHNOLOGIES
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1565C0]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Official Engagement Portal
                </span>
              </div>
            </Link>

            {/* Engagement Reference & Client Pill */}
            <div className="hidden lg:flex items-center gap-2.5">
              <div className="bg-[#EFF6FF] border border-[#BFDBFE] px-3 py-1.5 rounded-2xl text-xs font-semibold text-[#1565C0]">
                {engagement?.engagement_ref || engagementRef}
              </div>
              <div className="bg-[#F8FAFC] border border-[#DFE7EF] px-3 py-1.5 rounded-2xl text-xs font-medium text-[#334155] max-w-[240px] truncate">
                {engagement?.company_name || 'Client Engagement'}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <SuperAdminInspectButton
                href={`/admin/engagements/${engagement?.id || engagementRef}`}
                initialIsSuperAdmin={isSuperAdmin}
                title="Super Admin: Inspect Engagement in Admin Lifecycle Controller"
                showBadge
              />
              <IdentityCorrectionButton
                engagementId={engagement?.id || ''}
                engagementRef={engagement?.engagement_ref || engagementRef}
                currentCompanyName={engagement?.company_name || ''}
              />
              <Link
                href={`/engagement/${engagementRef}`}
                className="inline-flex items-center gap-1.5 bg-[#0B2545] hover:bg-[#1565C0] text-white px-4 py-2.5 rounded-2xl text-xs font-semibold shadow-2xs transition-colors min-h-[40px]"
              >
                <span>All {ENGAGEMENT_STEP_COUNT} Steps</span>
              </Link>
            </div>
          </div>

          {/* Step progress indicator */}
          <div className="py-2.5 border-t border-[#DFE7EF]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-[#0B2545]">Engagement Progress:</span>
              <span className="text-[#475569]">{completedCount} of {ENGAGEMENT_STEP_COUNT} Steps Completed ({progressPercent}%)</span>
              <span className="lg:hidden font-mono text-[11px] text-[#1565C0]">
                · {engagement?.engagement_ref || engagementRef}
              </span>
            </div>
            <div className="w-full sm:w-64 bg-slate-200 h-2 rounded-full overflow-hidden">
              <div
                className="bg-linear-to-r from-[#1565C0] to-[#1FA9A2] h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.max(progressPercent, 8)}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Page Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 overflow-x-hidden">
        {children}
      </main>

      {/* Clean Confidential Footer */}
      <footer className="bg-white border-t border-[#DFE7EF] py-6 text-xs text-[#475569]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="flex items-center gap-2.5">
            <div className="relative w-6 h-6 rounded-full overflow-hidden border border-[#DFE7EF] bg-white p-0.5 shrink-0">
              <Image src="/images/logos/circular/lit-company-uploaded.png" alt="LIT" fill className="object-cover rounded-full" />
            </div>
            <p className="font-semibold text-[#0B2545]">
              Logic Intelligence Technologies &middot; Official Engagement Portal
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 text-[#64748B]">
            <span>Udyam: UDYAM-TN-03-0345274</span>
            <span>&middot;</span>
            <a
              href="mailto:hello@logicintelligencetechnologies.in"
              className="text-[#1565C0] hover:underline font-medium"
            >
              hello@logicintelligencetechnologies.in
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
