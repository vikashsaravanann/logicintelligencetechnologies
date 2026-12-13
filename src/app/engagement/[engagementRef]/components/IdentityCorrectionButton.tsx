'use client';

import { adminButton } from "@/components/portal/ui";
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
      className={adminButton("secondary", "sm")}
    >
      <ShieldCheck className="w-3.5 h-3.5 text-[#1565C0] shrink-0" />
      <span className="hidden sm:inline">Request Correction</span>
      <span className="sm:hidden">Correction</span>
    </Link>
  );
}
