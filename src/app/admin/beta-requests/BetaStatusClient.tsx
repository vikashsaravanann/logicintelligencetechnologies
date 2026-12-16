"use client";

import { useState } from "react";

export function BetaStatusSelect({ id, initialStatus }: { id: string; initialStatus: string }) {
  const [status, setStatus] = useState(initialStatus);
  const [saving, setSaving] = useState(false);

  const change = async (next: string) => {
    setStatus(next);
    setSaving(true);
    try {
      await fetch("/api/beta-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: next }),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <select
      aria-label="Beta status"
      disabled={saving}
      value={status}
      onChange={(e) => void change(e.target.value)}
      className="rounded-lg border border-[#DFE7EF] bg-white px-2.5 py-1 text-xs font-semibold text-[#0B2545] disabled:opacity-60"
    >
      <option value="requested">Requested</option>
      <option value="invited">Invited</option>
      <option value="onboarded">Onboarded</option>
      <option value="archived">Archived</option>
    </select>
  );
}
