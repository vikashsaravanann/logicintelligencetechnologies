"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-[var(--lit-bg,#f5f7fa)] text-[var(--lit-text,#0b2545)]">
        <main className="mx-auto flex min-h-screen max-w-2xl items-center justify-center px-6 py-16">
          <section className="w-full rounded-3xl border border-[var(--lit-border-light,#dfe7ef)] bg-[var(--lit-surface,#ffffff)] p-8 text-center md:p-12">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--lit-text-muted,#52677c)]">
              Logic Intelligence Technologies
            </p>
            <h1 className="mt-4 text-2xl font-semibold">Something went wrong</h1>
            <p className="mx-auto mt-3 max-w-md text-sm text-[var(--lit-text-muted,#52677c)]">
              The page could not finish loading. You can try again or send a private error report.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                className="rounded-full bg-[var(--lit-navy,#0b2545)] px-5 py-2.5 text-sm font-medium text-white"
                onClick={reset}
                type="button"
              >
                Reload
              </button>
              <button
                className="rounded-full border border-[var(--lit-border-light,#dfe7ef)] px-5 py-2.5 text-sm font-medium"
                onClick={() => Sentry.captureException(error)}
                type="button"
              >
                Report
              </button>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
