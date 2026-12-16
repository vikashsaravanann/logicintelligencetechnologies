"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { useLogicTheme, type LogicThemeMode } from "@/features/logic-ai/logic-theme";

/** Close button: in the pop-up it goes back to the page underneath; on the full page it goes to Logic Super Intelligence. */
export function SettingsClose({ inModal }: { inModal: boolean }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (inModal ? router.back() : router.push("/logic/new"))}
      className="grid h-9 w-9 place-items-center rounded-lg text-[var(--lit-text-muted,#52677C)] hover:bg-[var(--lit-cloud,#F4F7FB)] hover:text-[var(--lit-navy,#0B2545)]"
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

  useEffect(() => {
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") router.back();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [router]);

  return (
    <div data-logic-theme={resolved} className="fixed inset-0 z-[120] flex items-stretch justify-center sm:items-center sm:p-6">
      <button type="button" aria-label="Close settings" tabIndex={-1} onClick={() => router.back()} className="absolute inset-0 cursor-default bg-[#0B2545]/45 backdrop-blur-[2px]" />
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Settings" className="relative flex h-dvh w-full flex-col overflow-hidden bg-[var(--lit-white,#FFFFFF)] text-[var(--lit-ink,#121826)] shadow-2xl outline-none sm:h-[min(820px,92dvh)] sm:max-w-[1040px] sm:rounded-2xl 2xl:max-w-[1180px]">
        {children}
      </div>
    </div>
  );
}
