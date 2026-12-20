"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Calculator } from "lucide-react";
import {
  AUDIO_STT_RETAIL_MICRO_USD_PER_HOUR,
  AUDIO_STT_RETAIL_PAISE_PER_HOUR,
  LIT_API_RATE_CARDS,
  REFERENCE_FX_PAISE_PER_USD,
  REFERENCE_FX_UPDATED_AT,
  WEB_SEARCH_RETAIL_MICRO_USD,
  WEB_SEARCH_RETAIL_PAISE,
  computeApiUsageCost,
} from "@/lib/money/api-pricing";

function fmtUsdFromMicro(microUsd: number): string {
  return `$${(microUsd / 1_000_000).toFixed(microUsd < 10_000 ? 4 : 2)}`;
}

function fmtInrFromPaise(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function DocsPricingClient() {
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [modelId, setModelId] = useState<"swift" | "core" | "prism" | "forge" | "apex">("core");
  const [inputK, setInputK] = useState(100);
  const [cachedPct, setCachedPct] = useState(20);
  const [outputK, setOutputK] = useState(40);
  const [searches, setSearches] = useState(5);
  const [isBatch, setIsBatch] = useState(false);

  const models = [LIT_API_RATE_CARDS.swift, LIT_API_RATE_CARDS.core, LIT_API_RATE_CARDS.prism, LIT_API_RATE_CARDS.forge, LIT_API_RATE_CARDS.apex];

  const estimate = useMemo(() => {
    const promptTokens = Math.max(0, Math.round(inputK)) * 1000;
    const cachedInputTokens = Math.round((promptTokens * Math.max(0, Math.min(100, cachedPct))) / 100);
    const completionTokens = Math.max(0, Math.round(outputK)) * 1000;
    return computeApiUsageCost({
      model: modelId,
      promptTokens,
      cachedInputTokens,
      completionTokens,
      webSearchCount: Math.max(0, Math.round(searches)),
      isBatch,
    });
  }, [modelId, inputK, cachedPct, outputK, searches, isBatch]);

  const fmt = (paise: number, microUsd: number) =>
    currency === "INR" ? fmtInrFromPaise(paise) : fmtUsdFromMicro(microUsd);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0B94DE]">
            Groq-Backed LIT API Gateway
          </p>
          <h1 className="font-poppins text-3xl font-bold tracking-tight text-[#0D1B3E] sm:text-4xl">
            API Pricing &amp; Rate Card
          </h1>
          <p className="max-w-2xl text-sm text-slate-600">
            Transparent per-1M-token pricing across our 3 approved models behind{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">https://api.logicintelligencetechnologies.in/v1</code>.
            Reference FX: $1 = ₹{(REFERENCE_FX_PAISE_PER_USD / 100).toFixed(2)} (updated {REFERENCE_FX_UPDATED_AT.slice(0, 10)}).
          </p>
        </div>

        <div className="inline-flex shrink-0 items-center rounded-full border border-slate-200 bg-white p-1 shadow-xs">
          {(["INR", "USD"] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setCurrency(code)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                currency === code ? "bg-[#0D1B3E] text-white" : "text-slate-600 hover:text-[#0D1B3E]"
              }`}
            >
              {code === "INR" ? "₹ INR" : "$ USD"}
            </button>
          ))}
        </div>
      </div>

      {/* Rate Card Table */}
      <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-6 py-4">Model</th>
              <th className="px-6 py-4">API ID</th>
              <th className="px-6 py-4">Context</th>
              <th className="px-6 py-4">Input / 1M</th>
              <th className="px-6 py-4">Cached Input / 1M</th>
              <th className="px-6 py-4">Output / 1M</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {models.map((m) => (
              <tr key={m.id} className="hover:bg-slate-50/50">
                <td className="px-6 py-4 font-semibold text-[#0D1B3E]">{m.displayName}</td>
                <td className="px-6 py-4">
                  <code className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">{m.apiId}</code>
                </td>
                <td className="px-6 py-4 tabular-nums text-slate-600">{(m.contextWindow / 1024).toFixed(0)}K</td>
                <td className="px-6 py-4 font-medium tabular-nums text-[#0D1B3E]">
                  {fmt(m.retailInputPaisePer1M, m.retailInputMicroUsdPer1M)}
                </td>
                <td className="px-6 py-4 font-medium tabular-nums text-emerald-700">
                  {fmt(m.retailCachedPaisePer1M, m.retailCachedMicroUsdPer1M)}
                </td>
                <td className="px-6 py-4 font-medium tabular-nums text-[#0D1B3E]">
                  {fmt(m.retailOutputPaisePer1M, m.retailOutputMicroUsdPer1M)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add-ons */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Live Web Search</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#0D1B3E]">
            {fmt(WEB_SEARCH_RETAIL_PAISE, WEB_SEARCH_RETAIL_MICRO_USD)}
          </div>
          <p className="mt-1 text-xs text-slate-600">per cited search call</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Batch API Mode</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#0D1B3E]">40% Off</div>
          <p className="mt-1 text-xs text-slate-600">on input, cached, and output tokens</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Audio Transcription (STT)</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#0D1B3E]">
            {fmt(AUDIO_STT_RETAIL_PAISE_PER_HOUR, AUDIO_STT_RETAIL_MICRO_USD_PER_HOUR)}
          </div>
          <p className="mt-1 text-xs text-slate-600">per audio hour</p>
        </div>
      </div>

      {/* Interactive Cost Calculator */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0D1B3E]">
          <Calculator className="h-4 w-4 text-[#0B94DE]" />
          <span>Workload Cost Estimator</span>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="space-y-1 text-xs font-medium text-slate-600">
            <span>Model</span>
            <select
              value={modelId}
              onChange={(e) => setModelId(e.target.value as "swift" | "core" | "prism" | "forge" | "apex")}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0D1B3E]"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-600">
            <span>Input tokens (K)</span>
            <input
              type="number"
              min={0}
              value={inputK}
              onChange={(e) => setInputK(Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums text-[#0D1B3E]"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-600">
            <span>Cached input (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={cachedPct}
              onChange={(e) => setCachedPct(Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums text-[#0D1B3E]"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-600">
            <span>Output tokens (K)</span>
            <input
              type="number"
              min={0}
              value={outputK}
              onChange={(e) => setOutputK(Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums text-[#0D1B3E]"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-600">
            <span>Web searches</span>
            <input
              type="number"
              min={0}
              value={searches}
              onChange={(e) => setSearches(Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums text-[#0D1B3E]"
            />
          </label>
        </div>
        <div className="mt-5 flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={isBatch}
              onChange={(e) => setIsBatch(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Apply Batch API 40% retail discount
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <div className="text-right">
              <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Estimated total</div>
              <div className="text-2xl font-bold tabular-nums text-[#0D1B3E]">
                {estimate.ok ? fmt(estimate.value.retailCostPaise, estimate.value.retailCostMicroUsd) : "—"}
              </div>
            </div>
            {/* The console lives on its own subdomain, so link to it directly (opens the Cost page). */}
            <a
              href="https://console.logicintelligencetechnologies.in/?tab=cost-optimization"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0D1B3E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#162C5B]"
            >
              Open Console <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
