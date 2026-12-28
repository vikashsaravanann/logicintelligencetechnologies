"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import LogicLoader from "@/components/shared/logic-loader";

const LOGIC_ECOSYSTEM_PREFIXES = [
  "/logic",
  "/logicvoice",
  "/docs",
  "/downloads",
  "/console",
];

function isLogicEcosystemRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return LOGIC_ECOSYSTEM_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Unified centered circular route-transition overlay:
 * - /logic, /logicvoice, /docs, /downloads, /console -> Logic Super Intelligence orb loader
 * - All public company pages -> Logic Intelligence Technologies circular logo loader
 */
export default function RouteTransition() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const first = useRef(true);
  const timers = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }

    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    // Settings opens inside a centered popup over /logic on Laptop/Desktop/TV and switches tabs in-memory;
    // never cover the entire screen with a full-screen route loader for /settings transitions.
    if (pathname === "/settings" || pathname?.startsWith("/settings/")) {
      clearTimers();
      setActive(false);
      setProgress(0);
      return;
    }

    // The steps of a project change with their own calm movement: no full-screen loader between them.
    if (pathname?.startsWith("/client/projects/")) {
      clearTimers();
      setActive(false);
      setProgress(0);
      return;
    }

    clearTimers();
    setActive(true);
    setProgress(16);

    timers.current.push(
      window.setTimeout(() => setProgress(52), 50),
      window.setTimeout(() => setProgress(86), 150),
    );

    const finish = window.setTimeout(() => {
      setProgress(100);
      window.setTimeout(() => {
        setActive(false);
        setProgress(0);
      }, 170);
    }, 320);
    timers.current.push(finish);

    return clearTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams?.toString()]);

  if (!active) return null;

  const isLogic = isLogicEcosystemRoute(pathname);

  return (
    <>
      <div
        className="pointer-events-none fixed left-0 right-0 top-0 z-[1000000] h-[2px] bg-transparent"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        aria-label="Page loading"
      >
        <div
          className="h-full bg-gradient-to-r from-[#1FA9A2] via-[#1565C0] to-[#1FA9A2] shadow-[0_0_12px_rgba(31,169,162,0.45)] transition-[width] duration-200 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {progress < 100 ? (
        <div className="pointer-events-none fixed inset-0 z-[999998]" aria-hidden>
          <LogicLoader
            overlay
            variant={isLogic ? "logic" : "company"}
            label={isLogic ? "Logic Super Intelligence" : "Logic Intelligence Technologies"}
          />
        </div>
      ) : null}
    </>
  );
}
