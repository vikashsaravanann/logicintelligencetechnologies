"use client";

import { useState } from "react";
import { ShieldAlert, Power, CheckCircle2 } from "lucide-react";

export function AiKillSwitchCard({
  initialEnabled,
  initialUpdatedAt,
  maintenanceMessage,
}: {
  initialEnabled: boolean;
  initialUpdatedAt: string | null;
  maintenanceMessage: string;
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [updatedAt, setUpdatedAt] = useState(initialUpdatedAt);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/status/kill-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !enabled, reason: reason.trim() || undefined }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        enabled?: boolean;
        updatedAt?: string | null;
        error?: string;
      };
      if (!res.ok) {
        setError(json.error ?? "Only Super Admin can change the AI Kill Switch.");
        return;
      }
      setEnabled(Boolean(json.enabled));
      setUpdatedAt(json.updatedAt ?? new Date().toISOString());
      setReason("");
    } catch {
      setError("Network error while updating AI Kill Switch.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`rounded-2xl border p-5 shadow-xs ${enabled ? "border-emerald-200 bg-white" : "border-rose-300 bg-rose-50/60"}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {enabled ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <ShieldAlert className="h-4 w-4 text-rose-600" />}
            <h3 className="text-sm font-bold text-[var(--lit-navy,#0B2545)]">
              Emergency AI Kill Switch (`/logic`)
            </h3>
            <span className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${enabled ? "bg-emerald-100 text-emerald-800" : "bg-rose-200 text-rose-900"}`}>
              {enabled ? "AI Active" : "Paused — Human Handoff"}
            </span>
          </div>
          <p className="text-xs text-[var(--lit-text-muted,#52677C)]">
            {enabled
              ? "Logic Super Intelligence is serving requests normally. Switching OFF immediately halts generation and routes users to Support Tickets & WhatsApp."
              : maintenanceMessage}
          </p>
          {updatedAt ? (
            <p className="font-mono text-[11px] text-[var(--lit-text-muted,#52677C)]">
              Last updated: {new Date(updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:w-64">
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Audit reason (optional)"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void toggle()}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition disabled:opacity-50 ${enabled ? "bg-rose-600 hover:bg-rose-700" : "bg-emerald-600 hover:bg-emerald-700"}`}
          >
            <Power className="h-3.5 w-3.5" />
            {busy ? "Updating..." : enabled ? "Emergency Pause AI" : "Resume AI Service"}
          </button>
        </div>
      </div>
      {error ? <p className="mt-2 text-xs font-medium text-rose-700">{error}</p> : null}
    </div>
  );
}
