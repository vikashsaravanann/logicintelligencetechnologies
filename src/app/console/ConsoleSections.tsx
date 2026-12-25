"use client";

import { logicModel, resolveModelId } from "@/config/logic-models";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bot, Building2, CreditCard, LifeBuoy, Megaphone, Sparkles, TrendingDown, Users, Wallet } from "lucide-react";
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
  const agents = [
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
  ];
  return (
    <div className="space-y-6">
      <div className="lit-desktop-glass rounded-3xl p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--lit-ink)]">
          <Bot className="h-4 w-4 text-[#0B94DE]" />
          <span>Example instructions</span>
        </div>
        <p className="text-sm text-neutral-600 dark:text-neutral-300">Two starting points for your own assistant. Open one in the Playground, change the instructions and use them in your API calls.</p>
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
      const id = resolveModelId(r.model);
      if (!id) continue; // Search tools have no token price.
      const model = logicModel(id).apiId;
      currentCostPaise += r.cost_paise;

      const isRoutine = r.output_tokens < 400 && model.includes("apex");
      if (isRoutine) apexCalls += 1;
      const opt = computeApiUsageCost({
        model: isRoutine ? "logic-swift-1.0" : model,
        promptTokens: r.input_tokens,
        cachedInputTokens: r.cached_tokens,
        completionTokens: r.output_tokens,
      });
      optimizedCostPaise += isRoutine && opt.ok ? Math.min(opt.value.retailCostPaise, r.cost_paise) : r.cost_paise;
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

export function WalletBillingSection({
  balancePaise,
  currency,
  planName,
}: {
  balancePaise: number;
  currency: "INR" | "USD";
  planName: string;
}) {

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
          <div className="text-xs text-neutral-500">Spending</div>
          <div className="mt-2 text-xl font-bold">Prepaid</div>
          <p className="mt-1 text-xs text-neutral-500">
            You spend only what you add. There is no automatic top-up.
          </p>
        </div>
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
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: userEmail.split("@")[0] || "Console developer",
          email: userEmail,
          projectType: "Developer Console support",
          description: `${subject.trim()}\n\n${message.trim()}`,
          enquiryType: "general",
          pageUrl: window.location.href,
        }),
      });
      if (!res.ok) throw new Error();
      setSent(true);
      setSubject("");
      setMessage("");
    } catch {
      setError("Your message was not sent. Please try again or write to hello@logicintelligencetechnologies.in.");
    } finally {
      setSending(false);
    }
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
            <div className="font-semibold">Unified LIT Gateway Live (`api.logicintelligencetechnologies.in/v1`)</div>
            <p className="mt-1 text-neutral-600 dark:text-neutral-400">
              Single endpoint serving Logic Swift, Core, Prism, Forge and Apex with prompt caching, `/v1/tokens/count`, and `/v1/audio/transcriptions`.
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
          Your message has been sent. We answer by email within 1 business day.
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
          {error && <p role="alert" className="text-xs font-medium text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={sending}
            className="rounded-xl bg-[#0D1B3E] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
          >
            {sending ? "Sending…" : "Send message"}
          </button>
        </form>
      )}
    </div>
  );
}
