"use client";

import { adminButton } from "@/components/portal/ui";
export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg py-16 text-center" role="alert">
      <h1 className="text-lg font-bold text-white">Something went wrong</h1>
      <p className="mt-2 text-sm text-neutral-400">
        This page could not be loaded. The error has been logged.
      </p>
      {error.digest ? (
        <p className="mt-1 font-mono text-[11px] text-neutral-600">Ref: {error.digest}</p>
      ) : null}
      <button
        type="button"
        onClick={reset}
        className={adminButton("primary", "md", "mt-6")}
      >
        Try again
      </button>
    </div>
  );
}
