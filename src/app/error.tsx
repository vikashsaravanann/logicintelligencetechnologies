"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RotateCcw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") console.error(error);
  }, [error]);

  return (
    <main
      id="main-content"
      className="min-h-screen w-full bg-white text-[#121826] flex flex-col items-center justify-center px-4 py-12"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#dfe7ef] bg-white p-8 shadow-sm">
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#fceaf3] text-[#be123c] text-xs font-semibold uppercase tracking-wider">
          Error 500
        </span>
        <h1 className="mt-4 text-xl font-bold text-[#121826]">This page failed to load</h1>
        <p className="mt-2 text-sm text-[#52677c]">
          Retry, or return to a safe page. If the problem continues, contact support with the
          reference below.
        </p>
        {error.digest ? (
          <p className="mt-4 rounded-xl bg-[#f7f9fc] border border-[#dfe7ef] px-3 py-2 font-mono text-xs text-[#6d4aff]">
            Reference: {error.digest}
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 rounded-full bg-[#121826] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e293b] transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            Retry
          </button>
          <Link
            href="/staff/dashboard"
            className="inline-flex items-center gap-2 rounded-full border border-[#dfe7ef] bg-white px-5 py-2.5 text-sm font-medium text-[#121826] hover:bg-[#f7f9fc] transition-colors"
          >
            Staff Dashboard
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-[#dfe7ef] bg-white px-5 py-2.5 text-sm font-medium text-[#121826] hover:bg-[#f7f9fc] transition-colors"
          >
            <Home className="h-4 w-4" />
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
