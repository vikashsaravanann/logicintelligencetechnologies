"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import LogicLoader from "@/components/shared/logic-loader";

export interface BrandLoadingScreenProps {
  isFixed?: boolean;
  className?: string;
  portalToBody?: boolean;
}

const LOGIC_ECOSYSTEM_PREFIXES = ["/logic", "/logicvoice", "/docs", "/downloads", "/console"];

function isLogicRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return LOGIC_ECOSYSTEM_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Unified clean light-background branded loader replacing all legacy dark loading overlays.
 * Mounts via createPortal to document.body to prevent clipping inside transformed ancestors.
 */
export default function BrandLoadingScreen({
  isFixed = true,
  className = "",
  portalToBody = true,
}: BrandLoadingScreenProps) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isLogic = isLogicRoute(pathname);
  const content = (
    <div
      className={`${isFixed ? "fixed inset-0 z-[999999]" : "min-h-dvh w-full"} bg-white text-[#0B2545] select-none ${className}`}
      aria-label={isLogic ? "Loading Logic Super Intelligence" : "Loading Logic Intelligence Technologies"}
    >
      <LogicLoader
        overlay={isFixed}
        variant={isLogic ? "logic" : "company"}
        label={isLogic ? "Logic Super Intelligence" : "Logic Intelligence Technologies"}
      />
    </div>
  );

  if (mounted && portalToBody && typeof document !== "undefined") {
    return createPortal(content, document.body);
  }

  return content;
}
