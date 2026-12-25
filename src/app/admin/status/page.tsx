import { AdminPageHeader, AdminPill, adminButton } from "@/components/portal/ui";
import { AdminBackLink } from "@/app/admin/components/AdminBackLink";
import { Metadata } from "next";
import type { ReactNode } from "react";
import {
  Activity,
  Database,
  Globe,
  Cpu,
  Server,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Radio,
} from "lucide-react";
import { requireCapabilityPage } from "@/lib/auth/session";
import { checkAllServices, overallState, type ServiceState } from "@/lib/status/service-checks";
import { runConfigChecks, type CheckStatus } from "@/lib/status/config-checks";
import { checkDatabase, checkRedis, type LiveState } from "@/lib/status/live-checks";
import { getHourlyOpsSnapshot } from "@/lib/ops/metrics";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAiKillSwitchStatus } from "@/lib/governance/kill-switch";
import { getOutboxQueueMetrics } from "@/lib/email/outbox";
import { AiKillSwitchCard } from "./AiKillSwitchCard";

export const metadata: Metadata = {
  title: "System Status & Infrastructure Health | Admin",
  description: "Live infrastructure diagnostic checks, service availability, and database health.",
};

// Admin view: always run fresh checks, never serve a cached result.
export const dynamic = "force-dynamic";

const SERVICE_TONE: Record<ServiceState, string> = {
  OPERATIONAL: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DEGRADED: "bg-amber-50 text-amber-700 border-amber-200",
  OUTAGE: "bg-rose-50 text-rose-700 border-rose-200",
  UNKNOWN: "bg-slate-100 text-slate-700 border-slate-200",
};

const LIVE_TONE: Record<LiveState, string> = {
  PASS: "bg-emerald-50 text-emerald-700 border-emerald-200",
  FAIL: "bg-rose-50 text-rose-700 border-rose-200",
  "NOT CONFIGURED": "bg-slate-100 text-slate-700 border-slate-200",
};

const CONFIG_TONE: Record<CheckStatus, string> = {
  ok: "bg-emerald-50 text-emerald-700 border-emerald-200",
  degraded: "bg-amber-50 text-amber-700 border-amber-200",
  unconfigured: "bg-slate-100 text-slate-700 border-slate-200",
};

function StatusIcon({ state }: { state: string }) {
  if (state === "OPERATIONAL" || state === "PASS" || state === "ok") {
    return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />;
  }
  if (state === "DEGRADED" || state === "degraded") {
    return <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />;
  }
  if (state === "OUTAGE" || state === "FAIL") {
    return <XCircle className="h-3.5 w-3.5 text-rose-600" />;
  }
  return <HelpCircle className="h-3.5 w-3.5 text-slate-500" />;
}

function StatusTile({ icon, title, value, state, hint }: { icon: ReactNode; title: string; value: string; state: LiveState; hint: string }) {
  return (
    <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
        <span>{title}</span>
        {icon}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="text-2xl font-bold tabular-nums text-[var(--lit-navy,#0B2545)]">{value}</div>
        <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${LIVE_TONE[state]}`}>
          <StatusIcon state={state} />
          {state === "PASS" ? "OK" : state === "FAIL" ? "CHECK" : "NOT SET UP"}
        </span>
      </div>
      <p className="mt-1.5 text-[11px] text-[var(--lit-text-muted,#52677C)]">{hint}</p>
    </div>
  );
}

export default async function StatusPage() {
  await requireCapabilityPage("status.read", "/admin/status");
  const [results, db, redis, ops, deadOutboxRes, deadAutoRes, killSwitch, outboxQueue, failuresRes, dayRes] = await Promise.all([
    checkAllServices(),
    checkDatabase(),
    checkRedis(),
    getHourlyOpsSnapshot(),
    supabaseAdmin.from("email_outbox").select("id", { count: "exact", head: true }).in("status", ["failed", "dead_letter"]),
    supabaseAdmin.from("automation_events").select("id", { count: "exact", head: true }).in("status", ["failed", "dead_letter"]),
    getAiKillSwitchStatus(),
    getOutboxQueueMetrics(),
    supabaseAdmin.from("app_errors").select("id, area, message, created_at").order("created_at", { ascending: false }).limit(20),
    supabaseAdmin.from("app_errors").select("id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 86_400_000).toISOString()),
  ]);
  const failures = (failuresRes.data ?? []) as Array<{ id: number; area: string; message: string; created_at: string }>;
  const deadKnown = !deadOutboxRes.error && !deadAutoRes.error;
  const deadCount = (deadOutboxRes.count ?? 0) + (deadAutoRes.count ?? 0);
  const dayFailures = dayRes.error ? null : dayRes.count ?? 0;
  const overall = overallState(results);
  const config = runConfigChecks();

  return (
    <div className="space-y-8">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Command Center" />}
        title="System status"
        description="Live checks, run each time this page loads."
        actions={
          <AdminPill tone={overall.state === "OPERATIONAL" ? "green" : "amber"}>{overall.label}</AdminPill>
        }
      />

      {/* Emergency AI Kill Switch & Outbox Queue Health */}
      <div className="space-y-3">
        <AiKillSwitchCard
          initialEnabled={killSwitch.enabled}
          initialUpdatedAt={killSwitch.updatedAt}
          maintenanceMessage={killSwitch.maintenanceMessage}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white px-5 py-3 text-xs">
          <div className="flex items-center gap-2 font-medium text-[var(--lit-navy,#0B2545)]">
            <Activity className="h-4 w-4 text-blue-600" />
            <span>Email Outbox Queue &amp; Oldest Pending Age:</span>
            <span className="font-mono font-bold">{outboxQueue.pendingCount} pending</span>
          </div>
          <span className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${outboxQueue.oldestPendingAgeSec > 300 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"}`}>
            Oldest pending: {outboxQueue.oldestPendingAgeSec}s
          </span>
        </div>
      </div>

      {/* Everything here is measured or counted when the page loads. */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatusTile icon={<Database className="h-4 w-4 text-blue-600" />} title="Database" value={db.state === "PASS" && db.latencyMs !== undefined ? `${db.latencyMs} ms` : "No answer"} state={db.state} hint="Time for one question to Supabase" />
        <StatusTile icon={<Globe className="h-4 w-4 text-emerald-600" />} title="Redis" value={redis.latencyMs !== null ? `${redis.latencyMs} ms` : "No answer"} state={redis.state} hint={ops.redisConfigured ? `${ops.requestsLastHour} requests, ${ops.errorsLastHour} errors this hour` : "Limits and short-term storage"} />
        <StatusTile icon={<Server className="h-4 w-4 text-purple-600" />} title="Failed emails and jobs" value={deadKnown ? String(deadCount) : "Unknown"} state={!deadKnown || deadCount > 0 ? "FAIL" : "PASS"} hint="Not delivered after every attempt" />
        <StatusTile icon={<ShieldCheck className="h-4 w-4 text-emerald-600" />} title="Problems in 24 hours" value={dayFailures === null ? "Unknown" : String(dayFailures)} state={dayFailures === 0 ? "PASS" : "FAIL"} hint="Listed below under recorded failures" />
      </section>

      {/* Services Probes Section */}
      <section
        aria-labelledby="svc-heading"
        className="overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-[var(--lit-border-light,#DFE7EF)] bg-slate-50/50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-blue-600" />
            <h2
              id="svc-heading"
              className="text-xs font-bold uppercase tracking-wider text-[var(--lit-navy,#0B2545)]"
            >
              Public Services &amp; Network Endpoints ({results.length})
            </h2>
          </div>
          <span className="font-mono text-xs text-[var(--lit-text-muted,#52677C)]">
            Timeout: 3000ms
          </span>
        </div>

        <ul className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
          {results.map((r) => (
            <li
              key={r.id}
              className="flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-semibold text-sm text-[var(--lit-navy,#0B2545)]">{r.name}</p>
                <p className="break-words font-mono text-xs text-[var(--lit-text-muted,#52677C)]">
                  {r.detail}
                  {r.httpStatus !== null && (
                    <span className="ml-2 font-bold text-slate-700">HTTP {r.httpStatus}</span>
                  )}
                  {r.latencyMs !== null && (
                    <span className="ml-2 text-slate-500">· {r.latencyMs} ms</span>
                  )}
                </p>
              </div>
              <span
                className={`inline-flex w-fit shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold font-mono uppercase tracking-wider ${
                  SERVICE_TONE[r.state]
                }`}
              >
                <StatusIcon state={r.state} />
                {r.state}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Live Database Check Section */}
      <section
        aria-labelledby="db-heading"
        className="overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-[var(--lit-border-light,#DFE7EF)] bg-slate-50/50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-purple-600" />
            <h2
              id="db-heading"
              className="text-xs font-bold uppercase tracking-wider text-[var(--lit-navy,#0B2545)]"
            >
              Live Database Verification
            </h2>
          </div>
          <span className="font-mono text-xs text-[var(--lit-text-muted,#52677C)]">
            Method: profiles.head(1)
          </span>
        </div>

        <div className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-semibold text-sm text-[var(--lit-navy,#0B2545)]">
              Supabase PostgreSQL Round-Trip
            </p>
            <p className="break-words font-mono text-xs text-[var(--lit-text-muted,#52677C)]">
              {db.note ? db.note : "Active connection confirmed with real head query against profiles"}
              {db.latencyMs !== undefined && (
                <span className="ml-2 font-bold text-slate-700">· Latency {db.latencyMs} ms</span>
              )}
            </p>
          </div>
          <span
            className={`inline-flex w-fit shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold font-mono uppercase tracking-wider ${
              LIVE_TONE[db.state]
            }`}
          >
            <StatusIcon state={db.state} />
            {db.state}
          </span>
        </div>
      </section>

      {/* Corporate Site Configuration Checks */}
      <section
        aria-labelledby="cfg-heading"
        className="overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-[var(--lit-border-light,#DFE7EF)] bg-slate-50/50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-blue-600" />
            <h2
              id="cfg-heading"
              className="text-xs font-bold uppercase tracking-wider text-[var(--lit-navy,#0B2545)]"
            >
              Site Configuration &amp; Security Environment
            </h2>
          </div>
          <span className="font-mono text-xs text-[var(--lit-text-muted,#52677C)]">
            Admin Diagnostic Scope
          </span>
        </div>

        <ul className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
          {Object.entries(config.checks).map(([name, check]) => (
            <li
              key={name}
              className="flex flex-col gap-1 px-5 py-3.5 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-mono text-xs font-bold text-[var(--lit-navy,#0B2545)]">{name}</p>
                {check.note ? (
                  <p className="break-words text-xs text-[var(--lit-text-muted,#52677C)]">
                    {check.note}
                  </p>
                ) : null}
              </div>
              <span
                className={`inline-flex w-fit shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold font-mono uppercase tracking-wider ${
                  CONFIG_TONE[check.status]
                }`}
              >
                <StatusIcon state={check.status} />
                {check.status}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* LIT's own failure log (Vercel Hobby keeps runtime logs for one hour) */}
      <section
        aria-labelledby="failures-heading"
        className="overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-[var(--lit-border-light,#DFE7EF)] bg-slate-50/50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h2 id="failures-heading" className="text-xs font-bold uppercase tracking-wider text-[var(--lit-navy,#0B2545)]">
              Failure log
            </h2>
          </div>
          <span className="font-mono text-xs text-[var(--lit-text-muted,#52677C)]">Last 20 · founder alerted on WhatsApp, once per hour per area</span>
        </div>
        {failures.length === 0 ? (
          <p className="px-5 py-4 text-sm text-[var(--lit-text-muted,#52677C)]">No failures recorded.</p>
        ) : (
          <ul className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
            {failures.map((f) => (
              <li key={f.id} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--lit-navy,#0B2545)]">{f.area}</p>
                  <p className="break-words font-mono text-xs text-[var(--lit-text-muted,#52677C)]">{f.message}</p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-500">
                  {new Date(f.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
