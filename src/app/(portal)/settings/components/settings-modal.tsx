"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { SETTINGS_RETURN_KEY } from "@/lib/ui/settings-return";
import { useLogicTheme, useSyncDocumentTheme, type LogicThemeMode } from "@/features/logic-ai/logic-theme";


function closeSettings(router: ReturnType<typeof useRouter>, inModal: boolean) {
  if (typeof window !== "undefined") {
    const returnTo = window.sessionStorage.getItem(SETTINGS_RETURN_KEY);
    if (returnTo && returnTo.startsWith("/") && !returnTo.startsWith("/settings")) {
      window.sessionStorage.removeItem(SETTINGS_RETURN_KEY);
      if (inModal) {
        router.back();
        return;
      }
      router.push(returnTo);
      return;
    }
    const sameOriginRef =
      typeof document !== "undefined" &&
      document.referrer.startsWith(window.location.origin) &&
      !new URL(document.referrer).pathname.startsWith("/settings");
    if ((inModal || sameOriginRef) && window.history.length > 1) {
      router.back();
      return;
    }
  }
  router.push("/logic");
}

/** Close button: returns to the exact chat or workspace underneath instead of dumping to Home. */
export function SettingsClose({ inModal }: { inModal: boolean }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => closeSettings(router, inModal)}
      className="lit-liquid-circle grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-navy,#0B2545)]"
      aria-label="Close settings"
    >
      <X className="h-[18px] w-[18px]" />
    </button>
  );
}

/** Centred pop-up with backdrop, Escape to close and the page behind locked in place. */
export function SettingsModal({ children, initialTheme = "system" }: { children: React.ReactNode; initialTheme?: LogicThemeMode }) {
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const { resolved } = useLogicTheme(initialTheme);
  useSyncDocumentTheme(resolved);

  useEffect(() => {
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSettings(router, true);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [router]);

  return (
    <div data-logic-theme={resolved} className={`fixed inset-0 z-[120] flex items-stretch justify-center sm:items-center sm:p-6 ${resolved === "dark" ? "dark" : ""}`}>
      <button type="button" aria-label="Close settings" tabIndex={-1} onClick={() => closeSettings(router, true)} className="absolute inset-0 cursor-default bg-[#0B2545]/45 backdrop-blur-[2px]" />
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Settings" className="lit-liquid-surface relative flex h-dvh w-full flex-col overflow-hidden text-[var(--lit-ink,#121826)] outline-none sm:h-[min(820px,92dvh)] sm:max-w-[1040px] sm:rounded-[28px] 2xl:max-w-[1180px]">
        {children}
      </div>
    </div>
  );
}
