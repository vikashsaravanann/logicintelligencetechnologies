"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminButton } from "@/components/portal/ui";

export function DisconnectGoogleButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      className={adminButton("secondary", "sm")}
      onClick={async () => {
        if (!window.confirm("Disconnect Google? Meet links and Search Console data will stop until you connect again.")) return;
        setBusy(true);
        await fetch("/api/admin/google/disconnect", { method: "POST" }).catch(() => null);
        setBusy(false);
        router.refresh();
      }}
    >
      {busy ? "Disconnecting…" : "Disconnect"}
    </button>
  );
}
