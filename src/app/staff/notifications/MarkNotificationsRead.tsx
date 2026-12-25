"use client";

import { sendChange } from "@/lib/ui/send-change";
import { adminButton } from "@/components/portal/ui";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function MarkNotificationsRead() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function markAll() {
    setBusy(true);
    try {
      if (await sendChange("/api/staff/notifications/read-all", "POST")) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={markAll}
      disabled={busy}
      className={adminButton("secondary", "sm")}
    >
      {busy ? "Updating…" : "Mark all read"}
    </button>
  );
}
