"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, BarChart3, Clock, Cpu, MessageSquare, Sparkles } from "lucide-react";
import { Panel } from "./settings-ui";

export type UsageDayPoint = {
  day: string;
  label: string;
  tokens: number;
  messages: number;
};

export type UsageLimitBar = {
  label: string;
  detail: string;
  pct: number;
  usedLabel: string;
  limitLabel: string;
};

export type UsageAnalyticsProps = {
  planName: string;
  tier: "account" | "client" | "plan";
  limits: UsageLimitBar[];
  kpis: {
    sessionTokensFmt: string;
    sessionBudgetFmt: string;
    weekTokensFmt: string;
    weekBudgetFmt: string;
    monthTokensFmt: string;
    totalMessages: number;
    savedChats: number;
    apiCalls30d?: number;
    filesCount?: number;
  };
  days: UsageDayPoint[];
  canUpgrade: boolean;
  /** This account has no limits: only the use is shown. */
  unlimited?: boolean;
};

function fmtCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export function UsageAnalytics({ planName, tier, limits, kpis, days, canUpgrade, unlimited = false }: UsageAnalyticsProps) {
  const [mounted, setMounted] = useState(false);
  const [metric, setMetric] = useState<"tokens" | "messages">("tokens");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const maxVal = Math.max(1, ...days.map((d) => (metric === "tokens" ? d.tokens : d.messages)));
  const activePoint = hoverIdx !== null ? days[hoverIdx] : days[days.length - 1];
  const avgDaily =
    metric === "tokens"
      ? Math.round(days.reduce((s, d) => s + d.tokens, 0) / Math.max(1, days.length))
      : Math.round((days.reduce((s, d) => s + d.messages, 0) / Math.max(1, days.length)) * 10) / 10;

  return (
    <div className="space-y-6">
      {/* Executive KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: "Session tokens",
            value: kpis.sessionTokensFmt,
            sub: unlimited ? "No limit" : `of ${kpis.sessionBudgetFmt} budget`,
            icon: Clock,
            accent: "from-sky-400/20 to-indigo-400/20 text-[#1565C0]",
          },
          {
            label: "Weekly tokens",
            value: kpis.weekTokensFmt,
            sub: unlimited ? "No limit" : `of ${kpis.weekBudgetFmt} budget`,
            icon: Cpu,
            accent: "from-violet-400/20 to-fuchsia-400/20 text-[#6D28D9]",
          },
          {
            label: "30-day tokens",
            value: kpis.monthTokensFmt,
            sub: "Cumulative model volume",
            icon: Activity,
            accent: "from-teal-400/20 to-sky-400/20 text-[#0F766E]",
          },
          {
            label: "Messages & API/MCP",
            value: `${kpis.totalMessages}${kpis.apiCalls30d ? ` + ${kpis.apiCalls30d}` : ""}`,
            sub: `${kpis.savedChats} saved chats${kpis.filesCount !== undefined ? ` · ${kpis.filesCount} files` : ""}`,
            icon: MessageSquare,
            accent: "from-pink-400/20 to-violet-400/20 text-[#BE185D]",
          },
        ].map((card, i) => (
          <div
            key={card.label}
            className="group relative overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4 shadow-2xs transition-all duration-500 hover:-translate-y-0.5 hover:border-[#93C5FD]"
            style={{
              opacity: mounted ? 1 : 0,
              transform: mounted ? "translateY(0)" : "translateY(8px)",
              transitionDelay: `${i * 55}ms`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
                {card.label}
              </span>
              <span className={`grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br ${card.accent}`}>
                <card.icon className="h-3.5 w-3.5" aria-hidden />
              </span>
            </div>
            <p className="mt-2 font-mono text-xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)] tabular-nums sm:text-2xl">
              {card.value}
            </p>
            <p className="mt-0.5 break-words text-[11.5px] text-[var(--lit-text-muted,#52677C)]">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Animated Plan Limit Bars */}
      <Panel
        title={unlimited ? "Your use" : "Plan usage limits"}
        description={unlimited ? "Logic Super Intelligence · this account has no limits" : `Logic Super Intelligence · ${tier === "plan" ? `${planName} plan` : planName} · token-governed limits`}
        footer={
          canUpgrade ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[12.5px] text-[var(--lit-text-muted,#52677C)]">
                Need deeper analysis and higher token capacity?
              </span>
              <Link
                href="/logic/plans"
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lit-btn-solid-bg,#0B2545)] px-3.5 py-1.5 text-[12.5px] font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] transition hover:opacity-90"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                Compare plans
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          ) : undefined
        }
      >
        <div className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
          {limits.map((l, idx) => {
            if (unlimited) {
              return (
                <div key={l.label} className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:px-6">
                  <p className="text-[14.5px] font-semibold text-[var(--lit-navy,#0B2545)]">{l.label}</p>
                  <p className="font-mono text-[14px] font-bold tabular-nums text-[var(--lit-navy,#0B2545)]">{l.usedLabel} · No limit</p>
                </div>
              );
            }
            const pct = Math.max(0, Math.min(100, l.pct));
            const statusTone =
              pct >= 80
                ? { badge: "bg-amber-50 text-amber-700 ring-amber-200", bar: "from-amber-400 via-orange-400 to-rose-500", text: pct >= 90 ? "Near limit" : "80%+ Used" }
                : pct >= 50
                  ? { badge: "bg-sky-50 text-sky-700 ring-sky-200", bar: "from-sky-400 via-indigo-400 to-violet-500", text: "50%+ Active" }
                  : { badge: "bg-emerald-50 text-emerald-700 ring-emerald-200", bar: "from-sky-300 via-indigo-400 to-blue-600", text: "Healthy" };

            return (
              <div key={l.label} className="space-y-2.5 px-5 py-4 sm:px-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-[14.5px] font-semibold text-[var(--lit-navy,#0B2545)]">{l.label}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ring-1 ${statusTone.badge}`}>
                        {statusTone.text}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12.5px] text-[var(--lit-text-muted,#52677C)]">{l.detail}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-[14px] font-bold tabular-nums text-[var(--lit-navy,#0B2545)]">{pct}% used</p>
                    <p className="font-mono text-[11px] tabular-nums text-[var(--lit-text-muted,#52677C)]">
                      {l.usedLabel} / {l.limitLabel}
                    </p>
                  </div>
                </div>

                <div
                  className="relative h-2.5 overflow-hidden rounded-full bg-[var(--lit-cloud,#EEF3F8)]"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={l.label}
                >
                  <div
                    className={`relative h-full rounded-full bg-gradient-to-r ${statusTone.bar} transition-[width] duration-700 ease-out`}
                    style={{
                      width: mounted ? `${Math.max(pct, pct > 0 ? 3 : 0)}%` : "0%",
                      transitionDelay: `${idx * 100}ms`,
                    }}
                  >
                    {pct > 0 ? (
                      <span
                        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.45)_50%,transparent_100%)] bg-[length:200%_100%] motion-safe:animate-[lit-ws-shimmer_2.4s_linear_infinite]"
                        aria-hidden
                      />
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      {/* Interactive 30-day Token & Message Consumption Chart */}
      <Panel
        title="Last 30 days consumption"
        description="Daily token consumption and message cadence across Logic Swift, Core, Prism, Forge and Apex"
      >
        <div className="px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-xl bg-[var(--lit-cloud,#F1F4F8)] px-3 py-2 text-[12.5px]">
              <BarChart3 className="h-4 w-4 text-[#1565C0]" aria-hidden />
              {activePoint ? (
                <span className="text-[var(--lit-navy,#0B2545)]">
                  <strong className="font-semibold">{activePoint.label}</strong>:{" "}
                  <span className="font-mono font-semibold">{fmtCount(activePoint.tokens)}</span> tokens ·{" "}
                  <span className="font-mono font-semibold">{activePoint.messages}</span> msg
                </span>
              ) : null}
            </div>

            <div className="inline-flex rounded-full bg-[var(--lit-cloud,#EEF3F8)] p-0.5 text-[12px] font-semibold">
              {(["tokens", "messages"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMetric(m)}
                  className={`rounded-full px-3 py-1 capitalize transition ${
                    metric === m
                      ? "bg-[var(--lit-pill-active-bg,#FFFFFF)] text-[var(--lit-pill-active-fg,#0B2545)] shadow-2xs"
                      : "text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-navy,#0B2545)]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div
            className="mt-5 flex h-36 items-end gap-[4px] border-b border-[var(--lit-border-light,#DFE7EF)] pb-1"
            aria-label={`${metric} per day, last 30 days`}
            onMouseLeave={() => setHoverIdx(null)}
          >
            {days.map((d, idx) => {
              const val = metric === "tokens" ? d.tokens : d.messages;
              const targetH = Math.max(val > 0 ? 8 : 3, Math.round((val / maxVal) * 100));
              const active = hoverIdx === idx || (hoverIdx === null && idx === days.length - 1);
              return (
                <button
                  key={d.day}
                  type="button"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onFocus={() => setHoverIdx(idx)}
                  className="group flex h-full flex-1 flex-col justify-end rounded-t-md focus:outline-none"
                  title={`${d.label}: ${d.tokens.toLocaleString("en-IN")} tokens, ${d.messages} messages`}
                  aria-label={`${d.label}: ${d.tokens} tokens, ${d.messages} messages`}
                >
                  <span
                    className={`w-full rounded-t-[4px] transition-all duration-500 ease-out ${
                      val === 0
                        ? "bg-slate-200/70"
                        : active
                          ? "bg-gradient-to-t from-[#1565C0] via-[#6366F1] to-[#A855F7] shadow-[0_0_12px_rgba(99,102,241,0.35)]"
                          : "bg-gradient-to-t from-[#38BDF8] via-[#60A5FA] to-[#C4B5FD] opacity-85 group-hover:opacity-100"
                    }`}
                    style={{
                      height: mounted ? `${targetH}%` : "4%",
                      transitionDelay: `${Math.min(idx * 15, 360)}ms`,
                    }}
                  />
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--lit-text-muted,#52677C)]">
            <span>{days[0]?.label ?? "30 days ago"}</span>
            <span className="font-mono">
              30-day daily average: {metric === "tokens" ? `${fmtCount(avgDaily)} tokens/day` : `${avgDaily} msg/day`}
            </span>
            <span>Today</span>
          </div>
        </div>
      </Panel>

      {unlimited ? (
        <Panel
          title="Quota and checkout preview"
          description="Your account has no limits. These shortcuts show what customers see at 80% and 100% of their limit, and the plans window."
        >
          <div className="flex flex-wrap gap-2.5 px-5 py-4 sm:px-6">
            <Link
              href="/logic/new?preview_quota=80"
              className="rounded-full border border-[var(--lit-border-light,#DFE7EF)] px-4 py-2 text-xs font-semibold text-[var(--lit-ink,#121826)] hover:bg-black/[0.04]"
            >
              Preview 80% Soft Pop-Up
            </Link>
            <Link
              href="/logic/new?preview_quota=100"
              className="rounded-full border border-[var(--lit-border-light,#DFE7EF)] px-4 py-2 text-xs font-semibold text-[var(--lit-ink,#121826)] hover:bg-black/[0.04]"
            >
              Preview 100% Hard Gate
            </Link>
            <Link
              href="/logic/new?upgrade=1"
              className="rounded-full bg-[#0A0A0C] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
            >
              Open Pure In-App Plans
            </Link>
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
