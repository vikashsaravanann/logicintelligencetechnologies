import React from "react";
import { cn } from "@/lib/utils";
import RouteAnnouncer from "@/components/navigation/route-announcer";

export interface PageShellProps {
  children: React.ReactNode;
  className?: string;
  withBackdropGlow?: boolean;
}

export function PageShell({
  children,
  className,
  withBackdropGlow = false,
}: PageShellProps) {
  return (
    <div
      className={cn(
        "min-h-screen bg-white text-[var(--lit-ink,#121826)] relative overflow-x-hidden",
        className
      )}
    >
      <RouteAnnouncer />

      {withBackdropGlow && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -top-40 left-1/4 w-[520px] h-[520px] rounded-full bg-[#f1ecff]/60 blur-[140px]" />
          <div className="absolute top-1/3 -right-40 w-[600px] h-[600px] rounded-full bg-[#e7f3ff]/60 blur-[160px]" />
        </div>
      )}

      <div className="relative z-10">{children}</div>
    </div>
  );
}

export default PageShell;
