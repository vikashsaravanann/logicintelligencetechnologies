"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import * as Sentry from "@sentry/nextjs";
import { AdminEmpty, adminButton } from "@/components/portal/ui";

/** One page of the workspace could not be loaded. The menu stays, so that the other pages can still be opened. */
export default function ClientWorkspaceError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div role="alert" className="mx-auto max-w-2xl space-y-4 py-10">
      <AdminEmpty title="This page could not be loaded" body={`Your data is safe. Please try again in a moment.${error.digest ? ` If it happens again, tell us this reference: ${error.digest}` : ""}`} />
      <div className="flex justify-center">
        <button type="button" onClick={reset} className={adminButton("primary", "md")}>
          <RotateCcw aria-hidden className="h-4 w-4" />
          <span>Try again</span>
        </button>
      </div>
    </div>
  );
}
