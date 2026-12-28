"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import { RotateCcw } from "lucide-react";
import { CARD } from "@/components/glass/style";

/** One page of the project could not be loaded. The header stays. */
export default function ProjectError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { Sentry.captureException(error); }, [error]);
  return (
    <div role="alert" className={`${CARD} text-center`}>
      <h1 className="text-[28px] font-bold leading-tight text-[var(--lit-navy,#0B2545)]">This page could not be loaded</h1>
      <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-slate-700">Your data is safe. Please try again in a moment.{error.digest ? ` If it happens again, tell us this number: ${error.digest}` : ""}</p>
      <button type="button" onClick={reset} className="lit-btn-pay mt-6 w-full sm:w-auto"><RotateCcw className="h-4 w-4" aria-hidden />Try again</button>
    </div>
  );
}
