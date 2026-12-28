"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Cookie, X } from "lucide-react";
import Link from "next/link";

const STORAGE_KEY = "lit_cookie_preferences_v1";

export type CookiePrefs = {
  necessary: true;
  analytics: boolean;
  preferences: boolean;
  updatedAt: string;
};

export function CookiePreferencesButton({
  className = "",
  label = "Your privacy choices",
}: {
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className || "inline-flex items-center gap-1.5 text-xs underline-offset-4 hover:underline"}
      >
        <Cookie className="h-3.5 w-3.5" />
        <span>{label}</span>
      </button>
      {open && <CookiePreferencesModal onClose={() => setOpen(false)} />}
    </>
  );
}

export function CookiePreferencesModal({ onClose }: { onClose: () => void }) {
  const [analytics, setAnalytics] = useState(true);
  const [preferences, setPreferences] = useState(true);
  const [saved, setSaved] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CookiePrefs>;
        if (typeof parsed.analytics === "boolean") setAnalytics(parsed.analytics);
        if (typeof parsed.preferences === "boolean") setPreferences(parsed.preferences);
      }
    } catch {
      /* ignore storage access errors */
    }
    const raf = requestAnimationFrame(() => setEntered(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  function persist(next: { analytics: boolean; preferences: boolean }) {
    const payload: CookiePrefs = {
      necessary: true,
      analytics: next.analytics,
      preferences: next.preferences,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* ignore */
    }
    setSaved(true);
    setTimeout(() => {
      onClose();
    }, 380);
  }

  const content = (
    <div
      className={`fixed inset-0 z-[200] flex items-center justify-center p-4 transition-opacity duration-200 ${
        entered ? "opacity-100" : "opacity-0"
      } bg-white/75 backdrop-blur-xl dark:bg-black/75`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cookie-prefs-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative w-full max-w-[440px] overflow-hidden rounded-[28px] border border-white/95 bg-white/92 p-6 text-[#0B2545] shadow-[0_28px_70px_rgba(11,37,69,0.16),0_2px_10px_rgba(11,37,69,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl transition-all duration-200 dark:border-white/15 dark:bg-[#121318]/92 dark:text-[#F8FAFC] dark:shadow-[0_28px_70px_rgba(0,0,0,0.65)] sm:p-7 ${
          entered ? "translate-y-0 scale-100" : "translate-y-2 scale-[0.97]"
        }`}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 left-1/2 h-44 w-72 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(21,101,192,0.12),transparent_70%)] blur-2xl"
        />

        <div className="relative mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#475569] dark:text-[#94A3B8]">
              Logic&nbsp;Intelligence&nbsp;Technologies
            </p>
            <h2 id="cookie-prefs-title" className="mt-0.5 text-[19px] font-bold tracking-tight text-[#0B2545] dark:text-white">
              Your Privacy &amp; Cookie Choices
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy preferences"
            className="grid h-8 w-8 place-items-center rounded-full border border-[#DFE7EF]/90 bg-white/80 text-[#475569] transition hover:scale-105 hover:bg-white hover:text-[#0B2545] active:scale-95 dark:border-white/15 dark:bg-white/10 dark:text-[#CBD5E1] dark:hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="relative mb-5 text-[12.5px] leading-relaxed text-[#475569] dark:text-[#94A3B8]">
          Manage how browser storage and optional cookies are used across Logic&nbsp;Intelligence&nbsp;Technologies and Logic Super Intelligence, aligned with India&apos;s DPDP Act 2023. Read our{" "}
          <Link href="/privacy" onClick={onClose} className="font-semibold text-[#1565C0] underline underline-offset-2 hover:opacity-80 dark:text-[#60A5FA]">
            Privacy Policy
          </Link>
          .
        </p>

        <div className="relative mb-6 space-y-2.5">
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#DFE7EF] bg-white/95 p-3.5 shadow-[0_2px_8px_rgba(11,37,69,0.03)] dark:border-[#27272D] dark:bg-[#181920]/95">
            <div>
              <div className="text-[13.5px] font-semibold text-[#0B2545] dark:text-white">Strictly Necessary</div>
              <div className="mt-0.5 text-[12px] leading-snug text-[#475569] dark:text-[#94A3B8]">
                Authentication session tokens, CSRF security, and rate-limit safety.
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              Always on
            </span>
          </div>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-2xl border border-[#DFE7EF] bg-white/85 p-3.5 shadow-[0_2px_8px_rgba(11,37,69,0.03)] transition hover:border-[#BFD3EA] hover:bg-white dark:border-[#27272D] dark:bg-[#181920]/85 dark:hover:border-white/25 dark:hover:bg-[#1C1D25]">
            <div>
              <div className="text-[13.5px] font-semibold text-[#0B2545] dark:text-white">Interface Preferences</div>
              <div className="mt-0.5 text-[12px] leading-snug text-[#475569] dark:text-[#94A3B8]">
                Theme selection (Light / Dark / System) and sidebar state.
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences}
              onChange={(e) => setPreferences(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 rounded accent-[#1565C0]"
            />
          </label>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-2xl border border-[#DFE7EF] bg-white/85 p-3.5 shadow-[0_2px_8px_rgba(11,37,69,0.03)] transition hover:border-[#BFD3EA] hover:bg-white dark:border-[#27272D] dark:bg-[#181920]/85 dark:hover:border-white/25 dark:hover:bg-[#1C1D25]">
            <div>
              <div className="text-[13.5px] font-semibold text-[#0B2545] dark:text-white">Reliability and speed reports</div>
              <div className="mt-0.5 text-[12px] leading-snug text-[#475569] dark:text-[#94A3B8]">
                If something breaks on a page, your browser tells us so that we can repair it. Turn
                it off and this browser sends nothing. No advertising trackers, ever.
              </div>
            </div>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 rounded accent-[#1565C0]"
            />
          </label>
        </div>

        <div className="relative flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => persist({ analytics, preferences })}
            className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-[#0B2545] px-5 py-3.5 text-[14px] font-semibold text-white shadow-[0_10px_24px_rgba(11,37,69,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#123663] hover:shadow-[0_14px_28px_rgba(11,37,69,0.28)] active:scale-[0.985] dark:bg-white dark:text-[#0B2545] dark:hover:bg-slate-100"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full"
            />
            {saved && <Check className="h-4 w-4 animate-bounce" />}
            <span>{saved ? "Preferences Saved" : "Save preferences"}</span>
          </button>

          <button
            type="button"
            onClick={() => persist({ analytics: false, preferences: false })}
            className="w-full rounded-2xl border border-[#CBD5E1] bg-white/80 px-5 py-3 text-[13.5px] font-semibold text-[#0B2545] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#94A3B8] hover:bg-white hover:shadow-sm active:scale-[0.985] dark:border-[#30323D] dark:bg-[#1B1D24]/85 dark:text-[#E2E8F0] dark:hover:bg-[#23262F]"
          >
            Necessary only
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") return content;
  return createPortal(content, document.body);
}
