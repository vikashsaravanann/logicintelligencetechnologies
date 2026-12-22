"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import { ErrorShell } from "@/components/errors/ErrorShell";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" }}>
        <ErrorShell
          code="Error 500"
          tone="danger"
          title="Something went wrong"
          message="The page couldn't finish loading. Please try again in a moment."
          reference={error.digest ?? null}
          actions={[
            { kind: "button", onClick: () => reset(), label: "Try again", primary: true },
            { kind: "link", href: "/", label: "Home" },
            { kind: "link", href: "/support", label: "Support" },
          ]}
        />
      </body>
    </html>
  );
}
