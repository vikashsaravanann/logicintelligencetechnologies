'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

interface IdentityCorrectionButtonProps {
  engagementId: string;
  engagementRef: string;
  currentCompanyName: string;
}

export default function IdentityCorrectionButton({
  engagementRef,
}: IdentityCorrectionButtonProps) {
  return (
    <Link
      href={`/engagement/${engagementRef}/request-correction`}
      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl border border-[#DFE7EF] bg-white hover:bg-[#F8FAFC] hover:border-[#1565C0] text-xs font-semibold text-[#0B2545] shadow-2xs transition-colors min-h-[40px]"
    >
      <ShieldCheck className="w-3.5 h-3.5 text-[#1565C0] shrink-0" />
      <span className="hidden sm:inline">Request Correction</span>
      <span className="sm:hidden">Correction</span>
    </Link>
  );
}
