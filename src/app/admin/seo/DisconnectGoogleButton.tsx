"use client";

import { sendChange } from "@/lib/ui/send-change";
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
        await sendChange("/api/admin/google/disconnect", "POST");
        setBusy(false);
        router.refresh();
      }}
    >
      {busy ? "Disconnecting…" : "Disconnect"}
    </button>
  );
}
