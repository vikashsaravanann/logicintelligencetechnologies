"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

const SupportChatWidget = dynamic(() => import("./support-chat-widget"), { ssr: false });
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

/** Floating AI chat is also hidden on public support pages (ticket form is the support channel). */
function shouldHideAiChat(pathname: string | null): boolean {
  if (!pathname) return false;
  const normalized = pathname.toLowerCase();
  return normalized === "/support" || normalized.startsWith("/support/");
}

export default function ClientWidgets() {
  const pathname = usePathname();
  if (isPrivateOrPortalRoute(pathname)) {
    return null;
  }

  const hideAi = shouldHideAiChat(pathname);

  return (
    <>
      {!hideAi ? <SupportChatWidget /> : null}
      <FloatingWhatsApp />
    </>
  );
}
