"use client";

import { useEffect } from "react";
import { Home, LifeBuoy, RotateCcw } from "lucide-react";
import * as Sentry from "@sentry/nextjs";
import { ErrorShell } from "@/components/errors/ErrorShell";

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <ErrorShell
      code="Error 500"
      tone="danger"
      title="This page didn't load"
      message="Something went wrong on our side. Try again — and if it keeps happening, contact support with the reference below."
      reference={error.digest ?? null}
      actions={[
        { kind: "button", onClick: () => reset(), label: "Try again", icon: <RotateCcw aria-hidden />, primary: true },
        { kind: "link", href: "/", label: "Home", icon: <Home aria-hidden /> },
        { kind: "link", href: "/support", label: "Support", icon: <LifeBuoy aria-hidden /> },
      ]}
    />
  );
}
