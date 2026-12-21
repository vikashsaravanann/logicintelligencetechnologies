"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, PieChart as PieChartIcon, TrendingUp } from "lucide-react";

export type DailyOrderPoint = {
  date: string; // YYYY-MM-DD
  label: string;
  revenueInr: number;
  orders: number;
};

export type CategoryBreakdownPoint = {
  name: string;
  revenueInr: number;
  count: number;
};

export type EngagementStepPoint = {
  step: string;
  count: number;
};

export type MonthlyRevenuePoint = {
  key: string;
  label: string;
  revenueInr: number;
  count: number;
};

export type FunnelPoint = {
  label: string;
  count: number;
};

const PALETTE = ["#1565C0", "#1FA9A2", "#6D4AFF", "#0EA5E9", "#D97706", "#059669"];

function formatINRCompact(value: number): string {
  if (value >= 100_000) return `₹${(value / 100_000).toFixed(1)}L`;
  if (value >= 1_000) return `₹${(value / 1_000).toFixed(1)}k`;
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

const TOOLTIP_STYLE = {
  backgroundColor: "rgba(11, 37, 69, 0.94)",
  border: "1px solid rgba(255, 255, 255, 0.14)",
  borderRadius: "12px",
  color: "#FFFFFF",
  fontSize: "12px",
  boxShadow: "0 12px 30px rgba(0,0,0,0.25)",
};

export function CommandCenterCharts({
  dailySeries,
  categoryMix,
  engagementSteps,
}: {
  dailySeries: DailyOrderPoint[];
  categoryMix: CategoryBreakdownPoint[];
  engagementSteps: EngagementStepPoint[];
}) {
  const [range, setRange] = useState<7 | 14 | 30>(30);

  const visibleDaily = useMemo(() => dailySeries.slice(-range), [dailySeries, range]);
  const hasRevenueData = useMemo(
    () => visibleDaily.some((d) => d.revenueInr > 0 || d.orders > 0),
    [visibleDaily],
  );
  const hasCategoryData = categoryMix.some((c) => c.revenueInr > 0 || c.count > 0);
  const hasStepData = engagementSteps.some((s) => s.count > 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Daily Revenue AreaChart */}
      <section className="min-w-0 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] p-5 shadow-2xs lg:col-span-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 shrink-0 text-[#1565C0]" aria-hidden />
            <h2 className="text-[15px] font-semibold text-[var(--lit-navy,#0B2545)]">
              Daily Collections ({range}D)
            </h2>
          </div>
          <div
            role="group"
            aria-label="Chart date range"
            className="inline-flex rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] p-0.5 text-xs"
          >
            {([7, 14, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRange(days)}
                aria-pressed={range === days}
                className={`rounded-[9px] px-2.5 py-1 font-semibold transition ${
                  range === days
                    ? "bg-[var(--lit-pill-active-bg,#0A0A0C)] text-[var(--lit-pill-active-fg,#FFFFFF)] shadow-2xs"
                    : "text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-ink,#121826)]"
                }`}
              >
                {days}D
              </button>
            ))}
          </div>
        </div>

        {!hasRevenueData ? (
          <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)]/50 px-4 text-center text-xs text-[var(--lit-text-muted,#52677C)]">
            No paid online orders recorded in the last {range} days. Live revenue automatically plots here on confirmation.
          </div>
        ) : (
          <div className="h-60 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={visibleDaily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="litAdminRevFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1565C0" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#1565C0" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} tickLine={false} axisLine={false} />
                <YAxis
                  tickFormatter={formatINRCompact}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickLine={false}
                  axisLine={false}
                  width={54}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, "Collected"]}
                />
                <Area
                  type="monotone"
                  dataKey="revenueInr"
                  stroke="#1565C0"
                  strokeWidth={2.25}
                  fill="url(#litAdminRevFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Revenue Mix Donut + Stage Pipeline BarChart */}
      <section className="min-w-0 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] p-5 shadow-2xs lg:col-span-5">
        <div className="mb-4 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 shrink-0 text-[#1FA9A2]" aria-hidden />
          <h2 className="text-[15px] font-semibold text-[var(--lit-navy,#0B2545)]">
            {hasCategoryData ? "30D Revenue by Category" : "Engagement Stage Distribution"}
          </h2>
        </div>

        {hasCategoryData ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="h-48 w-full min-w-0 sm:w-1/2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryMix}
                    dataKey="revenueInr"
                    nameKey="name"
                    innerRadius={42}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {categoryMix.map((entry, idx) => (
                      <Cell key={entry.name} fill={PALETTE[idx % PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(value) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, "Revenue"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="min-w-0 flex-1 space-y-2 text-xs">
              {categoryMix.slice(0, 5).map((item, idx) => (
                <li key={item.name} className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2 text-[var(--lit-ink,#121826)]">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                    />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-[var(--lit-navy,#0B2545)]">
                    ₹{Math.round(item.revenueInr).toLocaleString("en-IN")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : hasStepData ? (
          <div className="h-60 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={engagementSteps} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                <XAxis dataKey="step" tick={{ fontSize: 10, fill: "#64748B" }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} tickLine={false} axisLine={false} width={30} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Engagements" fill="#1FA9A2" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)]/50 px-4 text-center text-xs text-[var(--lit-text-muted,#52677C)]">
            No paid orders or active engagements recorded yet. Mix &amp; pipeline breakdown will chart automatically.
          </div>
        )}
      </section>
    </div>
  );
}

export function RevenueAnalyticsCharts({
  months,
  categoryMix,
  funnel,
}: {
  months: MonthlyRevenuePoint[];
  categoryMix: CategoryBreakdownPoint[];
  funnel: FunnelPoint[];
}) {
  const [metric, setMetric] = useState<"revenueInr" | "count">("revenueInr");
  const hasOrders = months.some((m) => m.revenueInr > 0 || m.count > 0);
  const hasFunnel = funnel.some((f) => f.count > 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* 6-Month Online Revenue & Order Volume */}
      <section className="min-w-0 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] p-5 shadow-2xs lg:col-span-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 shrink-0 text-[#1565C0]" aria-hidden />
            <h2 className="text-[15px] font-semibold text-[var(--lit-navy,#0B2545)]">
              Monthly Online Revenue &amp; Orders
            </h2>
          </div>
          <div
            role="group"
            aria-label="Chart metric"
            className="inline-flex rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => setMetric("revenueInr")}
              aria-pressed={metric === "revenueInr"}
              className={`rounded-[9px] px-2.5 py-1 font-semibold transition ${
                metric === "revenueInr"
                  ? "bg-[var(--lit-pill-active-bg,#0A0A0C)] text-[var(--lit-pill-active-fg,#FFFFFF)] shadow-2xs"
                  : "text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-ink,#121826)]"
              }`}
            >
              Revenue (₹)
            </button>
            <button
              type="button"
              onClick={() => setMetric("count")}
              aria-pressed={metric === "count"}
              className={`rounded-[9px] px-2.5 py-1 font-semibold transition ${
                metric === "count"
                  ? "bg-[var(--lit-pill-active-bg,#0A0A0C)] text-[var(--lit-pill-active-fg,#FFFFFF)] shadow-2xs"
                  : "text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-ink,#121826)]"
              }`}
            >
              Orders
            </button>
          </div>
        </div>

        {!hasOrders ? (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)]/50 px-4 text-center text-xs text-[var(--lit-text-muted,#52677C)]">
            No paid online orders in this 6-month window.
          </div>
        ) : (
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={months} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} tickLine={false} axisLine={false} />
                <YAxis
                  allowDecimals={false}
                  tickFormatter={(v) => (metric === "revenueInr" ? formatINRCompact(Number(v)) : String(v))}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickLine={false}
                  axisLine={false}
                  width={56}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(val) =>
                    metric === "revenueInr"
                      ? [`₹${Number(val ?? 0).toLocaleString("en-IN")}`, "Revenue"]
                      : [String(val ?? 0), "Paid Orders"]
                  }
                />
                <Bar
                  dataKey={metric}
                  fill={metric === "revenueInr" ? "#1565C0" : "#6D4AFF"}
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Conversion Funnel + Category Split */}
      <section className="min-w-0 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] p-5 shadow-2xs lg:col-span-5">
        <div className="mb-4 flex items-center gap-2">
          <PieChartIcon className="h-4 w-4 shrink-0 text-[#6D4AFF]" aria-hidden />
          <h2 className="text-[15px] font-semibold text-[var(--lit-navy,#0B2545)]">
            Conversion Funnel &amp; Product Mix
          </h2>
        </div>

        {hasFunnel ? (
          <div className="space-y-4">
            <div className="h-40 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnel} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} tickLine={false} axisLine={false} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={132}
                    tick={{ fontSize: 10.5, fill: "#64748B" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="count" name="Count" fill="#1FA9A2" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            {categoryMix.length > 0 && (
              <div className="flex flex-wrap gap-2 border-t border-[var(--lit-border-light,#DFE7EF)] pt-3 text-xs">
                {categoryMix.slice(0, 4).map((c, idx) => (
                  <span
                    key={c.name}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-2.5 py-1 text-[11px] font-medium text-[var(--lit-ink,#121826)]"
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: PALETTE[idx % PALETTE.length] }} />
                    {c.name}: <strong>₹{Math.round(c.revenueInr).toLocaleString("en-IN")}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)]/50 px-4 text-center text-xs text-[var(--lit-text-muted,#52677C)]">
            Pipeline &amp; category conversion telemetry will appear once enquiries and bookings are recorded.
          </div>
        )}
      </section>
    </div>
  );
}
