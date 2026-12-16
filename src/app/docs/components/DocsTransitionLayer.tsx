"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import LogicLoader from "@/components/shared/logic-loader";

/**
 * Displays Logic Super Intelligence's exact centered conic-ring loading orb
 * whenever navigating between /docs/* subpages, then reveals the destination page cleanly.
 */
export function DocsTransitionLayer({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [transitioning, setTransitioning] = useState(false);
  const isFirst = useRef(true);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    if (timerRef.current) window.clearTimeout(timerRef.current);
    setTransitioning(true);
    timerRef.current = window.setTimeout(() => {
      setTransitioning(false);
    }, 340);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [pathname]);

  return (
    <div className="relative">
      {transitioning && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-white/85 backdrop-blur-md transition-opacity duration-200 dark:bg-[#090B10]/85"
        >
          <LogicLoader compact label="Loading documentation" />
        </div>
      )}
      <div
        key={pathname}
        className="animate-[lit-docs-enter_260ms_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        {children}
      </div>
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
