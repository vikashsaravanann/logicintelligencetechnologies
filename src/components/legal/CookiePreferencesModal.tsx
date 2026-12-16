"use client";

import { useEffect, useState } from "react";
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
  }, []);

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
    }, 350);
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cookie-prefs-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--lit-border)] bg-[var(--lit-surface)] p-6 text-[var(--lit-ink)] shadow-2xl">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Logic Intelligence Technologies
            </p>
            <h2 id="cookie-prefs-title" className="text-lg font-semibold">
              Your Privacy &amp; Cookie Choices
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy preferences"
            className="rounded-lg p-1.5 text-neutral-500 transition hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
          Manage how browser storage and optional cookies are used across Logic Intelligence Technologies and Logic Super Intelligence, aligned with India&apos;s DPDP Act 2023. Read our{" "}
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </p>

        <div className="mb-5 space-y-3">
          <div className="flex items-start justify-between gap-3 rounded-xl border border-[var(--lit-border)] bg-[var(--lit-field-bg)] p-3.5">
            <div>
              <div className="text-sm font-medium">Strictly Necessary</div>
              <div className="text-xs text-neutral-600 dark:text-neutral-400">
                Authentication session tokens, CSRF security, and rate-limit safety.
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              Always on
            </span>
          </div>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[var(--lit-border)] p-3.5">
            <div>
              <div className="text-sm font-medium">Interface Preferences</div>
              <div className="text-xs text-neutral-600 dark:text-neutral-400">
                Theme selection (Light / Dark / System) and sidebar state.
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences}
              onChange={(e) => setPreferences(e.target.checked)}
              className="mt-1 h-4 w-4 accent-sky-600"
            />
          </label>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[var(--lit-border)] p-3.5">
            <div>
              <div className="text-sm font-medium">Reliability &amp; Latency Diagnostics</div>
              <div className="text-xs text-neutral-600 dark:text-neutral-400">
                First-party error and response-speed metrics (no third-party ad trackers).
              </div>
            </div>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="mt-1 h-4 w-4 accent-sky-600"
            />
          </label>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => persist({ analytics: false, preferences: false })}
            className="flex-1 rounded-xl border border-[var(--lit-border)] px-3.5 py-2 text-xs font-medium transition hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            Necessary only
          </button>
          <button
            type="button"
            onClick={() => persist({ analytics, preferences })}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--lit-btn-solid-bg)] px-3.5 py-2 text-xs font-medium text-[var(--lit-btn-solid-fg)] transition hover:opacity-90"
          >
            {saved && <Check className="h-3.5 w-3.5" />}
            {saved ? "Saved" : "Save preferences"}
          </button>
        </div>
      </div>
    </div>
  );
}
