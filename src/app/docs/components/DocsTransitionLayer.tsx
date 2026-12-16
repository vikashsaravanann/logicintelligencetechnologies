"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Provides smooth page enter motion across /docs/* navigations while
 * RouteTransitionHost renders the centered Logic Super Intelligence orb loader.
 */
export function DocsTransitionLayer({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div
      key={pathname}
      className="animate-[lit-docs-enter_260ms_cubic-bezier(0.22,1,0.36,1)_both]"
    >
      {children}
      <style>{`
        @keyframes lit-docs-enter {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          @keyframes lit-docs-enter { from { opacity: 1; } to { opacity: 1; } }
        }
      `}</style>
    </div>
  );
}
