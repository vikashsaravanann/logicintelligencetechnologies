"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { actionButton } from "@/app/admin/components/ui";

export function CancelScheduledButton({ id, subject }: { id: string; subject: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function cancel() {
    if (!window.confirm(`Cancel "${subject}"? It will not be sent.`)) return;
    setBusy(true);
    setProblem("");
    const res = await fetch(`/api/admin/emails/compose?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => null);
    const body = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) setProblem(body?.message || "Not cancelled. Try again.");
    router.refresh();
  }

  return (
    <>
      <button type="button" onClick={cancel} disabled={busy} className={actionButton("danger")}>Cancel</button>
      {problem ? <span role="alert" className="block text-xs text-red-700">{problem}</span> : null}
    </>
  );
}
