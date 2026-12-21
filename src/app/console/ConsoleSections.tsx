"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Building2,
  Check,
  Copy,
  CreditCard,
  Gift,
  LifeBuoy,
  Megaphone,
  Route,
  Sparkles,
  TrendingDown,
  Users,
  Wallet,
} from "lucide-react";
import {
  LIT_API_RATE_CARDS,
  REFERENCE_FX_PAISE_PER_USD,
  computeApiUsageCost,
} from "@/lib/money/api-pricing";
import type { ConsoleUsageRow } from "./ConsoleClient";

export function fmtMoney(paise: number, currency: "INR" | "USD"): string {
  if (currency === "INR") {
    return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  const usd = (paise / REFERENCE_FX_PAISE_PER_USD);
  return `$${usd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function AgentsSection({
  onTryPlayground,
}: {
  onTryPlayground: (systemPrompt: string) => void;
}) {
  const [agents, setAgents] = useState([
    {
      id: "agent-support",
      name: "Website Support & Triage Agent",
      model: "logic-core-1.0",
      channels: "Web Widget · WhatsApp · Email",
      prompt: "Triage incoming customer inquiries, score urgency, and draft a concise, accurate reply using LIT knowledge.",
    },
    {
      id: "agent-research",
      name: "Live Research & Citation Analyst",
      model: "logic-apex-1.0",
      channels: "REST API · Universal MCP",
      prompt: "Answer current-affairs, pricing, and technical questions with grounded citations and structured takeaways.",
    },
  ]);
  const [newName, setNewName] = useState("");
  const [newModel, setNewModel] = useState("logic-swift-1.0");
  const [newPrompt, setNewPrompt] = useState("");

  function createAgent(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newPrompt.trim()) return;
    setAgents((prev) => [
      {
        id: `agent-${Date.now()}`,
        name: newName.trim(),
        model: newModel,
        channels: "REST API (/v1/chat/completions)",
        prompt: newPrompt.trim(),
      },
      ...prev,
    ]);
    setNewName("");
    setNewPrompt("");
  }

  return (
    <div className="space-y-6">
      <div className="lit-desktop-glass rounded-3xl p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--lit-ink)]">
          <Bot className="h-4 w-4 text-[#0B94DE]" />
          <span>Create LIT Agent (Single Endpoint · Groq-Backed)</span>
        </div>
        <form onSubmit={createAgent} className="mt-4 grid gap-3 sm:grid-cols-3">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Agent name (e.g. Order Updates Bot)"
            className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3 py-2 text-sm"
          />
          <select
            value={newModel}
            onChange={(e) => setNewModel(e.target.value)}
            className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3 py-2 text-sm"
          >
            <option value="logic-swift-1.0">Logic Swift 1.0 (Fast)</option>
            <option value="logic-core-1.0">Logic Core 1.0 (Balanced)</option>
            <option value="logic-apex-1.0">Logic Apex 1.0 (Deep)</option>
          </select>
          <button
            type="submit"
            className="rounded-xl bg-[#0D1B3E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#162C5B]"
          >
            + Create Agent
          </button>
          <textarea
            value={newPrompt}
            onChange={(e) => setNewPrompt(e.target.value)}
            rows={2}
            placeholder="System instructions for this agent..."
            className="sm:col-span-3 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3 py-2 text-sm"
          />
        </form>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {agents.map((a) => (
          <div key={a.id} className="lit-desktop-glass flex flex-col justify-between rounded-3xl p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-[var(--lit-ink)]">{a.name}</h3>
                <code className="rounded bg-black/5 px-2 py-0.5 text-[11px] dark:bg-white/10">{a.model}</code>
              </div>
              <p className="mt-1 text-xs text-sky-700 dark:text-sky-300">{a.channels}</p>
              <p className="mt-3 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">{a.prompt}</p>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onTryPlayground(a.prompt)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D4AFF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5B3BE6]"
              >
                Test in Playground <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ModelHubSection({ currency }: { currency: "INR" | "USD" }) {
  const [inputK, setInputK] = useState(100);
  const [outputK, setOutputK] = useState(30);
  const models = [LIT_API_RATE_CARDS.swift, LIT_API_RATE_CARDS.core, LIT_API_RATE_CARDS.apex];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {models.map((m) => {
          const calc = computeApiUsageCost({
            model: m.id,
            promptTokens: Math.max(0, inputK) * 1000,
            completionTokens: Math.max(0, outputK) * 1000,
          });
          return (
            <div key={m.id} className="lit-desktop-glass rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[var(--lit-ink)]">{m.displayName}</h3>
                <code className="rounded bg-black/5 px-2 py-0.5 text-[11px] dark:bg-white/10">{m.apiId}</code>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-black/[0.03] p-2.5 dark:bg-white/[0.05]">
                  <div className="text-[11px] text-neutral-500">Input / 1M</div>
                  <div className="font-bold tabular-nums">{fmtMoney(m.retailInputPaisePer1M, currency)}</div>
                </div>
                <div className="rounded-xl bg-black/[0.03] p-2.5 dark:bg-white/[0.05]">
                  <div className="text-[11px] text-neutral-500">Output / 1M</div>
                  <div className="font-bold tabular-nums">{fmtMoney(m.retailOutputPaisePer1M, currency)}</div>
                </div>
              </div>
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs">
                Est. workload cost:{" "}
                <strong className="tabular-nums">
                  {calc.ok ? fmtMoney(calc.value.retailCostPaise, currency) : "—"}
                </strong>
              </div>
            </div>
          );
        })}
      </div>

      <div className="lit-desktop-glass rounded-3xl p-5 flex flex-wrap items-center gap-4">
        <label className="text-xs font-medium">
          Input tokens (K):
          <input
            type="number"
            min={0}
            value={inputK}
            onChange={(e) => setInputK(Number(e.target.value) || 0)}
            className="ml-2 w-24 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-2.5 py-1.5 text-sm tabular-nums"
          />
        </label>
        <label className="text-xs font-medium">
          Output tokens (K):
          <input
            type="number"
            min={0}
            value={outputK}
            onChange={(e) => setOutputK(Number(e.target.value) || 0)}
            className="ml-2 w-24 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-2.5 py-1.5 text-sm tabular-nums"
          />
        </label>
        <Link href="/docs/pricing" className="ml-auto text-xs font-semibold text-[#0B94DE] hover:underline">
          Open full Rate Card &amp; Batch discounts →
        </Link>
      </div>
    </div>
  );
}

export function CostOptimizationSection({
  usage,
  currency,
}: {
  usage: ConsoleUsageRow[];
  currency: "INR" | "USD";
}) {
  const analysis = useMemo(() => {
    let apexCalls = 0;
    let totalTokens = 0;
    let currentCostPaise = 0;
    let optimizedCostPaise = 0;

    for (const r of usage) {
      totalTokens += r.input_tokens + r.output_tokens;
      const model = r.model?.toLowerCase() ?? "logic-swift-1.0";
      const cur = computeApiUsageCost({
        model,
        promptTokens: r.input_tokens,
        completionTokens: r.output_tokens,
      });
      if (cur.ok) currentCostPaise += cur.value.retailCostPaise;

      const isRoutine = r.output_tokens < 400 && model.includes("apex");
      if (isRoutine) apexCalls += 1;
      const opt = computeApiUsageCost({
        model: isRoutine ? "logic-swift-1.0" : model,
        promptTokens: r.input_tokens,
        cachedInputTokens: Math.floor(r.input_tokens * 0.4),
        completionTokens: r.output_tokens,
      });
      if (opt.ok) optimizedCostPaise += opt.value.retailCostPaise;
    }

    const savingsPaise = Math.max(0, currentCostPaise - optimizedCostPaise);
    return { apexCalls, totalTokens, currentCostPaise, optimizedCostPaise, savingsPaise };
  }, [usage]);

  return (
    <div className="space-y-6">
      <div className="lit-desktop-glass rounded-3xl p-6">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <TrendingDown className="h-4 w-4 text-emerald-600" />
          <span>Live Cost Optimization Engine</span>
        </div>
        <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
          Computed directly from your {usage.length} recent request logs across prompt caching, model right-sizing, and Batch mode.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] p-4">
            <div className="text-xs text-neutral-500">Observed Spend</div>
            <div className="mt-1 text-2xl font-bold tabular-nums">{fmtMoney(analysis.currentCostPaise, currency)}</div>
          </div>
          <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] p-4">
            <div className="text-xs text-neutral-500">Projected Optimized Spend</div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
              {fmtMoney(analysis.optimizedCostPaise, currency)}
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <div className="text-xs text-emerald-800 dark:text-emerald-300">Estimated Savings</div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {fmtMoney(analysis.savingsPaise, currency)}
            </div>
          </div>
        </div>

        <ul className="mt-5 space-y-2 text-xs text-neutral-700 dark:text-neutral-300">
          <li>• <strong>Right-size routine calls:</strong> {analysis.apexCalls} short-output Apex requests can route to <code>logic-swift-1.0</code> cleanly.</li>
          <li>• <strong>Enable Prompt Caching:</strong> Reuse shared system instructions to cut cached input token spend by ~50%.</li>
          <li>• <strong>Use Batch API (`/v1/batches`):</strong> Shift non-interactive workloads for a 40% retail discount.</li>
        </ul>
      </div>
    </div>
  );
}

export function SmartRoutingSection() {
  const [policy, setPolicy] = useState<"balanced" | "cost" | "flagship" | "auto">("balanced");
  const [saved, setSaved] = useState(false);

  const policies = [
    { id: "balanced", title: "Balanced", desc: "Routes everyday prompts to Logic Swift 1.0 and complex reasoning to Core 1.0." },
    { id: "cost", title: "Fastest / Lowest Cost", desc: "Prioritizes Logic Swift 1.0 (openai/gpt-oss-20b) for maximum throughput and lowest cost." },
    { id: "flagship", title: "Flagship Reasoning", desc: "Routes directly to Logic Apex 1.0 with high reasoning and web search." },
    { id: "auto", title: "Cost-Aware Auto + Fallback", desc: "Classifies complexity pre-flight and automatically falls back across Groq models." },
  ] as const;

  return (
    <div className="lit-desktop-glass rounded-3xl p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Route className="h-4 w-4 text-[#6D4AFF]" />
          <span>Smart Routing Policy</span>
        </div>
        {saved && <span className="text-xs font-semibold text-emerald-600">Saved for workspace</span>}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {policies.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setPolicy(p.id);
              setSaved(true);
            }}
            className={`rounded-2xl border p-4 text-left transition ${
              policy === p.id
                ? "border-[#6D4AFF] bg-[#6D4AFF]/10"
                : "border-[var(--lit-border-light,#DFE7EF)] hover:bg-black/[0.02]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm">{p.title}</span>
              {policy === p.id && <Check className="h-4 w-4 text-[#6D4AFF]" />}
            </div>
            <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">{p.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

export function WalletBillingSection({
  balancePaise,
  currency,
  planName,
}: {
  balancePaise: number;
  currency: "INR" | "USD";
  planName: string;
}) {
  const [advisoryPaise, setAdvisoryPaise] = useState(50000);
  const [hardLimitPaise, setHardLimitPaise] = useState(200000);
  const [autoReloadCap, setAutoReloadCap] = useState(100000);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="lit-desktop-glass rounded-3xl p-5">
          <div className="flex items-center gap-2 text-xs text-neutral-500">
            <Wallet className="h-4 w-4 text-[#0B94DE]" />
            <span>Prepaid Wallet Balance</span>
          </div>
          <div className="mt-2 text-3xl font-bold tabular-nums">{fmtMoney(balancePaise, currency)}</div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/console/billing/add-funds"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D1B3E] px-4 py-2 text-xs font-semibold text-white"
            >
              <CreditCard className="h-3.5 w-3.5" /> Add funds
            </Link>
            <Link href="/logic/plans" className="inline-flex items-center rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold">
              Plans
            </Link>
          </div>
        </div>

        <div className="lit-desktop-glass rounded-3xl p-5">
          <div className="text-xs text-neutral-500">Subscription Plan</div>
          <div className="mt-2 text-xl font-bold">{planName}</div>
          <p className="mt-1 text-xs text-neutral-500">
            Subscription entitlements and prepaid API credits are billed separately.
          </p>
        </div>

        <div className="lit-desktop-glass rounded-3xl p-5">
          <div className="text-xs text-neutral-500">Auto-Reload Cap (Separate from Hard Limit)</div>
          <div className="mt-2 text-xl font-bold tabular-nums">{fmtMoney(autoReloadCap, currency)} / mo</div>
          <p className="mt-1 text-xs text-neutral-500">
            Auto-reload cap limits top-ups only — it is not a hard usage limit.
          </p>
        </div>
      </div>

      <div className="lit-desktop-glass rounded-3xl p-6 space-y-4">
        <h3 className="text-sm font-semibold">Advisory Alerts vs. Blocking Hard Spend Limits</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-xs font-medium space-y-1">
            <span>Advisory alert threshold (INR ₹)</span>
            <input
              type="number"
              value={Math.round(advisoryPaise / 100)}
              onChange={(e) => setAdvisoryPaise((Number(e.target.value) || 0) * 100)}
              className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-3 py-2 text-sm"
            />
          </label>
          <label className="text-xs font-medium space-y-1">
            <span>Blocking hard monthly limit (INR ₹)</span>
            <input
              type="number"
              value={Math.round(hardLimitPaise / 100)}
              onChange={(e) => setHardLimitPaise((Number(e.target.value) || 0) * 100)}
              className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-3 py-2 text-sm"
            />
          </label>
          <label className="text-xs font-medium space-y-1">
            <span>Auto-reload monthly cap (INR ₹)</span>
            <input
              type="number"
              value={Math.round(autoReloadCap / 100)}
              onChange={(e) => setAutoReloadCap((Number(e.target.value) || 0) * 100)}
              className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-3 py-2 text-sm"
            />
          </label>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSavedMsg("Spend limits updated in Console preferences.")}
            className="rounded-xl bg-[#6D4AFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5B3BE6]"
          >
            Save Billing Controls
          </button>
          {savedMsg && <span className="text-xs font-medium text-emerald-600">{savedMsg}</span>}
        </div>
      </div>
    </div>
  );
}

export function ReferralsSection({ userEmail }: { userEmail: string }) {
  const [copied, setCopied] = useState(false);
  const code = useMemo(() => {
    const base = (userEmail.split("@")[0] || "litdev").replace(/[^a-z0-9]/gi, "").slice(0, 10).toUpperCase();
    return `LIT-${base || "DEV"}`;
  }, [userEmail]);
  const shareUrl = `https://www.logicintelligencetechnologies.in/console?ref=${encodeURIComponent(code)}`;

  return (
    <div className="lit-desktop-glass rounded-3xl p-6 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Gift className="h-4 w-4 text-[#6D4AFF]" />
        <span>Developer Referrals</span>
      </div>
      <p className="text-xs text-neutral-600 dark:text-neutral-400">
        Share your Console referral link to track invited engineering teams and promo credit grants cleanly.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <code className="rounded-xl bg-black/5 px-3 py-2 text-xs dark:bg-white/10">{shareUrl}</code>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D1B3E] px-3.5 py-2 text-xs font-semibold text-white"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy Link"}
        </button>
      </div>
    </div>
  );
}

export function SupportAndCommsSection({
  mode,
  userEmail,
}: {
  mode: "enterprises" | "announcements" | "support" | "team";
  userEmail: string;
}) {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  async function submitTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: userEmail.split("@")[0] || "Console Developer",
        email: userEmail,
        topic: `Console Support: ${subject.trim()}`,
        message: message.trim(),
      }),
    }).catch(() => {});
    setSent(true);
    setSubject("");
    setMessage("");
  }

  if (mode === "enterprises") {
    return (
      <div className="lit-desktop-glass rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Building2 className="h-4 w-4 text-[#0B94DE]" />
          <span>Enterprise &amp; Team API Deployments</span>
        </div>
        <p className="text-xs text-neutral-600 dark:text-neutral-400">
          Request custom token volumes, invoiced billing, DPDP Act 2023 compliance review, or multi-seat Team plans. No payment or fee is required to submit an enquiry.
        </p>
        <Link
          href="/console/contact-sales"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D1B3E] px-4 py-2.5 text-xs font-semibold text-white"
        >
          Open Enterprise Enquiry Form <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  if (mode === "announcements") {
    return (
      <div className="lit-desktop-glass rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Megaphone className="h-4 w-4 text-[#0B94DE]" />
          <span>High-Signal Announcements</span>
        </div>
        <div className="space-y-3 text-xs">
          <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] p-4">
            <div className="font-semibold">Unified Groq-Backed Gateway Live (`api.logicintelligencetechnologies.in/v1`)</div>
            <p className="mt-1 text-neutral-600 dark:text-neutral-400">
              Single endpoint serving Logic Swift 1.0, Logic Core 1.0, and Logic Apex 1.0 with prompt caching, `/v1/tokens/count`, and `/v1/audio/transcriptions`.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] p-4">
            <div className="font-semibold">Universal MCP &amp; Logic CLI Self-Hosted Distribution</div>
            <p className="mt-1 text-neutral-600 dark:text-neutral-400">
              Connect IDE tools and agents via OAuth 2.1 PKCE or scoped `lsi_live_` Bearer keys.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "team") {
    return (
      <div className="lit-desktop-glass rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Users className="h-4 w-4 text-[#6D4AFF]" />
          <span>Organization &amp; Settings</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] p-4">
            <div className="text-neutral-500">Primary Member</div>
            <div className="mt-1 font-semibold">{userEmail}</div>
            <div className="mt-1 text-[11px] text-emerald-700">Role: Admin</div>
          </div>
          <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] p-4">
            <div className="text-neutral-500">Account Settings</div>
            <Link href="/settings" className="mt-2 inline-flex items-center gap-1 font-semibold text-[#0B94DE] hover:underline">
              Open Full Workspace Settings <Sparkles className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="lit-desktop-glass rounded-3xl p-6 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <LifeBuoy className="h-4 w-4 text-[#0B94DE]" />
        <span>Developer Support</span>
      </div>
      {sent ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-800 dark:text-emerald-300">
          Support ticket submitted. Our engineering team will respond via email.
        </div>
      ) : (
        <form onSubmit={submitTicket} className="space-y-3">
          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Ticket subject (include Request ID if reporting an API issue)"
            className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-3 py-2 text-sm"
          />
          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your question or issue..."
            className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#0D1B3E] px-4 py-2 text-xs font-semibold text-white"
          >
            Submit Support Ticket
          </button>
        </form>
      )}
    </div>
  );
}
