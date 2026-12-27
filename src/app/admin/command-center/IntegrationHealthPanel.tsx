"use client";

import { formatIST } from "@/lib/format/datetime";
import { errorText } from "@/lib/ui/error-text";
import { useCallback, useEffect, useState } from "react";

type ServiceHealth = {
  status?: string;
  latencyMs?: number | null;
  configured?: boolean;
  signingKeysConfigured?: boolean;
  schedules?: number | null;
  deadLetterCount?: number | null;
  pending?: number;
  deadLetters?: number | null;
  sentLast24h?: number | null;
  mode?: string;
  provider?: string;
  note?: string;
  release?: string | null;
  completedLast24h?: number | null;
  failedLast24h?: number | null;
};

type HealthResponse = {
  timestamp: string;
  services: Record<string, ServiceHealth>;
};

const LABELS: Record<string, string> = {
  supabase: "Supabase PostgreSQL",
  redis: "Upstash Redis",
  qstash: "Upstash QStash",
  sentry: "Sentry error reports",
  email: "Email outbox",
  cashfree: "Online payment",
  aiProvider: "AI provider",
  scheduledTasks: "Tasks scheduled by users",
};

/** "NOT_CONFIGURED" as a person would say it. */
const readable = (value: string) => ({ PASS: "Working", HEALTHY: "Working", OK: "Working", CONFIGURED: "Set up", FAIL: "Not working", DEGRADED: "Has problems", UNKNOWN: "Unknown" })[value] ?? "Not set up";

function statusTone(value?: string): string {
  if (["HEALTHY", "PASS", "CONFIGURED", "OK"].includes(value ?? "")) {
    return "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200";
  }
  if (["DEGRADED", "FAIL"].includes(value ?? "")) {
    return "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200";
  }
  return "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300";
}

export function IntegrationHealthPanel() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [testingSentry, setTestingSentry] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/system-health", { cache: "no-store" });
      if (!response.ok) throw new Error(`Health request returned ${response.status}`);
      setHealth((await response.json()) as HealthResponse);
    } catch (reason) {
      setError(errorText(reason, "Could not load integration health"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const sendSentryTest = async () => {
    setTestingSentry(true);
    setTestResult(null);
    try {
      const response = await fetch("/api/admin/system-health", { method: "POST" });
      const result = (await response.json()) as { ok?: boolean; eventId?: string | null };
      if (!response.ok || !result.ok) throw new Error("Sentry did not confirm event delivery");
      setTestResult(`Test event accepted (${result.eventId ?? "id unavailable"})`);
    } catch (reason) {
      setTestResult(errorText(reason, "Sentry test failed"));
    } finally {
      setTestingSentry(false);
    }
  };

  return (
    <section
      aria-labelledby="integration-health-heading"
      className="space-y-4 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 dark:border-slate-700 dark:bg-slate-950"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="integration-health-heading" className="text-base font-semibold text-[var(--lit-navy,#0B2545)] dark:text-slate-100">
            Connected services
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Checked when this page opens. {health ? `Updated ${formatIST(health.timestamp, "time")}.` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void refresh()} disabled={loading} className="min-h-9 rounded-lg border px-3 text-xs font-medium disabled:opacity-50">
            {loading ? "Refreshing…" : "Refresh"}
          </button>
          {health?.services.sentry ? <button type="button" onClick={() => void sendSentryTest()} disabled={testingSentry} className="min-h-9 rounded-lg bg-[#1565C0] px-3 text-xs font-semibold text-white disabled:opacity-50">
            {testingSentry ? "Sending…" : "Send test Sentry event"}
          </button> : null}
        </div>
      </div>

      {error ? <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{error}</p> : null}
      {testResult ? <p role="status" className="text-xs text-slate-600 dark:text-slate-300">{testResult}</p> : null}
      {health ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Object.entries(health.services).map(([key, service]) => {
            const state = service.status ?? (service.configured ? "CONFIGURED" : "NOT_CONFIGURED");
            return (
              <li key={key} className="min-w-0 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">{LABELS[key] ?? key}</h3>
                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusTone(state)}`}>{readable(state)}</span>
                </div>
                <dl className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {service.latencyMs != null ? <div className="flex justify-between gap-2"><dt>Latency</dt><dd>{service.latencyMs} ms</dd></div> : null}
                  {service.mode ? <div className="flex justify-between gap-2"><dt>Mode</dt><dd>{service.mode}</dd></div> : null}
                  {service.pending != null ? <div className="flex justify-between gap-2"><dt>Outbox pending</dt><dd>{service.pending}</dd></div> : null}
                  {service.deadLetters != null ? <div className="flex justify-between gap-2"><dt>Dead letters</dt><dd>{service.deadLetters}</dd></div> : null}
                  {service.sentLast24h != null ? <div className="flex justify-between gap-2"><dt>Sent (24h)</dt><dd>{service.sentLast24h}</dd></div> : null}
                  {service.schedules != null ? <div className="flex justify-between gap-2"><dt>Schedules</dt><dd>{service.schedules}</dd></div> : null}
                  {service.deadLetterCount != null ? <div className="flex justify-between gap-2"><dt>QStash DLQ (max 100)</dt><dd>{service.deadLetterCount}</dd></div> : null}
                  {service.completedLast24h != null ? <div className="flex justify-between gap-2"><dt>Completed tasks (24h)</dt><dd>{service.completedLast24h}</dd></div> : null}
                  {service.failedLast24h != null ? <div className="flex justify-between gap-2"><dt>Failed tasks (24h)</dt><dd>{service.failedLast24h}</dd></div> : null}
                  {key === "qstash" ? <div className="flex justify-between gap-2"><dt>Signing keys</dt><dd>{service.signingKeysConfigured ? "Present" : "Missing"}</dd></div> : null}
                  {service.release ? <div className="flex justify-between gap-2"><dt>Release</dt><dd className="truncate">{service.release}</dd></div> : null}
                  {service.note ? <p className="pt-1 text-slate-500 dark:text-slate-400">{service.note}</p> : null}
                </dl>
              </li>
            );
          })}
        </ul>
      ) : loading ? <p className="text-sm text-slate-500">Checking connected services…</p> : null}
    </section>
  );
}
