"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Activity, Loader2, Play, PlugZap } from "lucide-react";
import { toast } from "sonner";

export interface ReconciliationHealthSnapshot {
  pendingOrders: number;
  processingOrders: number;
  reconciledOrders: number;
  authenticatedEvidence: number;
  unmatchedEvidence: number;
  ambiguousEvidence: number;
  recentFailures: { id: string; reason: string; at: string }[];
  workerStatus: string;
  lastSyncCompletedAt?: string;
  lastError?: string;
}

interface ImapCheckResult {
  ok: boolean;
  message: string;
  mailbox?: { name: string; total_messages: number };
  worker?: {
    last_uid: number;
    uid_validity: number;
    uid_validity_aligned: boolean;
    backlog_estimate: number;
  };
  error?: string;
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "warn" | "ok" | "info";
}) {
  const color =
    tone === "warn" && value > 0
      ? "text-amber-700"
      : tone === "ok"
        ? "text-emerald-700"
        : "text-slate-900";
  return (
    <div className="rounded-2xl border border-[#dfe7ef] bg-[#f7f9fc] px-3.5 py-2.5">
      <div className={`text-lg font-bold tabular-nums ${color}`}>{value}</div>
      <div className="text-[11px] font-medium text-slate-500">{label}</div>
    </div>
  );
}

export function ReconciliationHealthPanel({ initial }: { initial: ReconciliationHealthSnapshot }) {
  const router = useRouter();
  const [checking, setChecking] = React.useState(false);
  const [running, setRunning] = React.useState(false);
  const [imap, setImap] = React.useState<ImapCheckResult | null>(null);

  const checkConnection = async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/internal/payments/imap-health", { cache: "no-store" });
      const data = (await res.json()) as ImapCheckResult;
      setImap(data);
      if (data.ok) toast.success("iCloud IMAP reachable; mailbox selected read-only.");
      else toast.error(data.error || data.message || "iCloud IMAP check failed.");
    } catch {
      toast.error("Could not reach the iCloud IMAP health endpoint.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <section
      aria-label="24/7 iCloud Payment Reconciliation Health"
      className="mb-8 rounded-3xl border border-[#dfe7ef] bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f1ecff] text-[#6d4aff]">
            <Activity className="size-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#121826]">
              24/7 iCloud IMAP &amp; Axis Bank DKIM Reconciliation Watcher
            </h2>
            <p className="text-[11px] text-[#52677c]">
              Mailbox: <span className="font-mono">vikash752008@icloud.com</span> · Sender:{" "}
              <span className="font-mono">alerts@axis.bank.in</span> · Account:{" "}
              <span className="font-mono">XX1995 (9342877474@ptaxis)</span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={checkConnection}
            disabled={checking || running}
            className="inline-flex items-center gap-2 rounded-full border border-[#dfe7ef] bg-white px-4 py-2 text-xs font-semibold text-[#121826] hover:bg-[#f7f9fc] disabled:opacity-50"
          >
            {checking ? <Loader2 className="size-3.5 animate-spin" /> : <PlugZap className="size-3.5 text-[#6d4aff]" />}
            {checking ? "Checking..." : "Check iCloud Connection"}
          </button>
          <button
            type="button"
            onClick={async () => {
              setRunning(true);
              try {
                const res = await fetch("/api/admin/payments/reconcile-now", { method: "POST", cache: "no-store" });
                const data = (await res.json()) as { ok?: boolean; ordersMatched?: number; error?: string };
                if (res.ok) {
                  toast.success(`Reconciliation finished (${data.ordersMatched ?? 0} matched).`);
                  router.refresh();
                } else {
                  toast.error(data.error || "Reconciliation run failed.");
                }
              } catch {
                toast.error("Could not start reconciliation run.");
              } finally {
                setRunning(false);
              }
            }}
            disabled={checking || running}
            className="inline-flex items-center gap-2 rounded-full bg-[#121826] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e293b] disabled:opacity-50"
          >
            {running ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" />}
            {running ? "Running..." : "Run Reconciliation Now"}
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Orders pending" value={initial.pendingOrders} tone="info" />
        <Stat label="Orders processing" value={initial.processingOrders} tone="warn" />
        <Stat label="Orders reconciled" value={initial.reconciledOrders} tone="ok" />
        <Stat label="Authenticated evidence" value={initial.authenticatedEvidence} tone="ok" />
        <Stat label="Unmatched credits" value={initial.unmatchedEvidence} tone="warn" />
        <Stat label="Ambiguous credits" value={initial.ambiguousEvidence} tone="warn" />
      </div>

      {initial.lastError ? (
        <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
          Worker last error: {initial.lastError}
        </p>
      ) : null}

      {imap ? (
        <div className="mt-3 rounded-2xl border border-[#dfe7ef] bg-[#f7f9fc] px-3.5 py-2.5 text-xs text-slate-600">
          <span className={`font-semibold ${imap.ok ? "text-emerald-700" : "text-rose-700"}`}>
            {imap.ok ? "iCloud connected" : "iCloud check failed"}
          </span>{" "}
          — {imap.message}
          {imap.mailbox ? ` Mailbox: ${imap.mailbox.name} (${imap.mailbox.total_messages} messages).` : ""}
          {imap.worker && typeof imap.worker.backlog_estimate === "number"
            ? ` Backlog: ${imap.worker.backlog_estimate}. UIDVALIDITY ${imap.worker.uid_validity_aligned ? "aligned" : "MISALIGNED"}.`
            : ""}
        </div>
      ) : (
        <p className="mt-3 text-[11px] text-slate-400">
          Worker status: <span className="font-mono font-semibold text-slate-600">{initial.workerStatus}</span>
          {initial.lastSyncCompletedAt ? ` · Last sync: ${initial.lastSyncCompletedAt}` : ""}. Render worker polls every 30s 24/7.
        </p>
      )}
    </section>
  );
}
