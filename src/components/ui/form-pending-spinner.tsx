"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

/**
 * Drop inside a submit button of a <form action={serverAction}>. Shows a small
 * spinning circle while the form is submitting, so people know it is working.
 * Renders nothing when the form is idle (or is a plain GET form).
 */
export function FormPendingSpinner({ className = "" }: { className?: string }) {
  const { pending } = useFormStatus();
  if (!pending) return null;
  return (
    <Loader2
      aria-hidden
      className={`inline-block h-4 w-4 shrink-0 animate-spin align-[-2px] mr-1.5 ${className}`}
    />
  );
}

export default FormPendingSpinner;
