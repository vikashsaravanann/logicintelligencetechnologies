"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import LogicLauncher from "./logic-launcher";

const FloatingWhatsApp = dynamic(() => import("./floating-whatsapp"), { ssr: false });

const PRIVATE_OR_PORTAL_ROOTS = [
  "/admin",
  "/staff",
  "/client",
  "/engagement",
  "/enterprise-checklist",
  "/proposal",
  "/quotation",
  "/payment",
  "/handover",
  "/agreement",
  "/jobs/apply",
  "/onboard",
  "/onboarding",
  "/unsubscribe",
  "/login",
  "/reset-password",
];

function isPrivateOrPortalRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  const normalized = pathname.toLowerCase();
  return PRIVATE_OR_PORTAL_ROOTS.some(
    (root) => normalized === root || normalized.startsWith(`${root}/`)
  );
}


export default function ClientWidgets() {
  const pathname = usePathname();
  if (isPrivateOrPortalRoute(pathname)) {
    return null;
  }

  return (
    <>
      <LogicLauncher />
      <FloatingWhatsApp />
    </>
  );
}
