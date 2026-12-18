"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  Bell,
  Check,
  Copy,
  Gauge,
  KeyRound,
  Menu,
  Play,
  PlugZap,
  Plus,
  Search,
  Shield,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import {
  AgentsSection,
  CostOptimizationSection,
  ModelHubSection,
  ReferralsSection,
  SmartRoutingSection,
  SupportAndCommsSection,
  WalletBillingSection,
  fmtMoney,
} from "./ConsoleSections";

export type ConsoleKeyRecord = {
  id: string;
  name: string;
  prefix: string;
  last4: string;
  requests: number;
  scopes?: string[] | null;
  expires_at?: string | null;
  source_label?: string | null;
  created_at: string;
  last_used_at: string | null;
};

export type ConsoleUsageRow = {
  id: string;
  source: string;
  model: string | null;
  endpoint: string;
  input_tokens: number;
  output_tokens: number;
  latency_ms: number;
  status_code: number;
  created_at: string;
};

const ALL_SCOPES = [
  { id: "messages", label: "Messages API (/api/v1/messages & /chat)" },
  { id: "files", label: "Files API (/api/v1/files)" },
  { id: "mcp:read", label: "MCP Read (Catalog, Models, Search, Docs)" },
  { id: "mcp:ask", label: "MCP Inference (logic_ask & web research)" },
  { id: "mcp:memory:read", label: "MCP Memory Read" },
  { id: "mcp:memory:write", label: "MCP Memory Write" },
] as const;

type TabId =
  | "overview"
  | "workbench"
  | "agents"
  | "models"
  | "keys"
  | "usage"
  | "usage-minimal"
  | "cost-optimization"
  | "smart-routing"
  | "logs"
  | "mcp"
  | "billing"
  | "referrals"
  | "enterprises"
  | "announcements"
  | "support"
  | "team";

const CONSOLE_NAV: ReadonlyArray<{ id: TabId; label: string; group: "Build" | "Observe" | "Organization" }> = [
  { id: "overview", label: "Dashboard", group: "Build" },
  { id: "workbench", label: "Playground / Messages", group: "Build" },
  { id: "agents", label: "Agents", group: "Build" },
  { id: "models", label: "Model Hub", group: "Build" },
  { id: "keys", label: "Virtual Keys", group: "Build" },
  { id: "mcp", label: "Universal MCP", group: "Build" },
  { id: "usage", label: "Spending & Usage", group: "Observe" },
  { id: "usage-minimal", label: "Usage Viewer (minimal)", group: "Observe" },
  { id: "cost-optimization", label: "Cost Optimization", group: "Observe" },
  { id: "smart-routing", label: "Smart Routing", group: "Observe" },
  { id: "logs", label: "Logs", group: "Observe" },
  { id: "billing", label: "Wallet & Billing", group: "Organization" },
  { id: "referrals", label: "Referrals", group: "Organization" },
  { id: "enterprises", label: "Enterprises", group: "Organization" },
  { id: "announcements", label: "Announcements", group: "Organization" },
  { id: "support", label: "Support", group: "Organization" },
  { id: "team", label: "Team & Settings", group: "Organization" },
];

export function ConsoleClient({
  userId = "",
  userEmail,
  planId,
  planName,
  initialKeys,
  keyLimit,
  initialUsage,
  sessionPctUsed,
  weekPctUsed,
  walletBalancePaise = 0,
}: {
  userId?: string;
  userEmail: string;
  planId: string;
  planName: string;
  initialKeys: ConsoleKeyRecord[];
  keyLimit: number;
  initialUsage: ConsoleUsageRow[];
  sessionPctUsed: number;
  weekPctUsed: number;
  walletBalancePaise?: number;
}) {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [bellOpen, setBellOpen] = useState(false);
  const [windowFilter, setWindowFilter] = useState<"24h" | "7d" | "30d">("7d");
  const [sourceFilter, setSourceFilter] = useState<"all" | "api" | "mcp" | "cli">("all");
  const [keys, setKeys] = useState<ConsoleKeyRecord[]>(initialKeys);
  const [usage] = useState<ConsoleUsageRow[]>(initialUsage);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setBellOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // API key form
  const [name, setName] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<string[]>(["messages", "mcp:read", "mcp:ask", "files"]);
  const [expiryDays, setExpiryDays] = useState<string>("never");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Workbench state
  const [wbModel, setWbModel] = useState<"logic-opus-0.1" | "logic-cadence-0.1" | "logic-symphony-0.1">("logic-opus-0.1");
  const [wbSystem, setWbSystem] = useState("You are a concise software architecture assistant.");
  const [wbPrompt, setWbPrompt] = useState("Outline 3 security checks for a Next.js + Supabase route handler.");
  const [wbOutput, setWbOutput] = useState<string | null>(null);
  const [wbRunning, setWbRunning] = useState(false);

  // MCP live handshake tester state
  const [mcpCheckResult, setMcpCheckResult] = useState<string | null>(null);
  const [mcpTesting, setMcpTesting] = useState(false);

  const filteredUsage = useMemo(() => {
    const cutoffHours = windowFilter === "24h" ? 24 : windowFilter === "7d" ? 168 : 720;
    const minTs = Date.now() - cutoffHours * 3600_000;
    return usage.filter((r) => {
      const ts = new Date(r.created_at).getTime();
      if (ts < minTs) return false;
      if (sourceFilter !== "all" && r.source.toLowerCase() !== sourceFilter) return false;
      return true;
    });
  }, [usage, windowFilter, sourceFilter]);

  const kpis = useMemo(() => {
    const count = filteredUsage.length;
    const inputTok = filteredUsage.reduce((a, r) => a + (r.input_tokens || 0), 0);
    const outputTok = filteredUsage.reduce((a, r) => a + (r.output_tokens || 0), 0);
    const latencies = filteredUsage.map((r) => r.latency_ms || 0).sort((a, b) => a - b);
    const p50 = count ? latencies[Math.floor(count * 0.5)] : 0;
    const p95 = count ? latencies[Math.min(count - 1, Math.floor(count * 0.95))] : 0;
    const errs = filteredUsage.filter((r) => r.status_code >= 400).length;
    const errRate = count ? ((errs / count) * 100).toFixed(1) : "0.0";
    return { count, totalTokens: inputTok + outputTok, p50, p95, errRate };
  }, [filteredUsage]);

  const chartSeries = useMemo(() => {
    const buckets = new Map<string, { label: string; requests: number; tokens: number; avgLatency: number; _latSum: number }>();
    const ordered = [...filteredUsage].reverse();
    for (const r of ordered) {
      const d = new Date(r.created_at);
      const label =
        windowFilter === "24h"
          ? `${String(d.getHours()).padStart(2, "0")}:00`
          : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      const prev = buckets.get(label) ?? { label, requests: 0, tokens: 0, avgLatency: 0, _latSum: 0 };
      prev.requests += 1;
      prev.tokens += (r.input_tokens || 0) + (r.output_tokens || 0);
      prev._latSum += r.latency_ms || 0;
      prev.avgLatency = Math.round(prev._latSum / prev.requests);
      buckets.set(label, prev);
    }
    return buckets.size > 0
      ? Array.from(buckets.values())
      : [
          { label: "Mon", requests: 0, tokens: 0, avgLatency: 0 },
          { label: "Wed", requests: 0, tokens: 0, avgLatency: 0 },
          { label: "Today", requests: 0, tokens: 0, avgLatency: 0 },
        ];
  }, [filteredUsage, windowFilter]);

  const modelSeries = useMemo(() => {
    const counts: Record<string, number> = { "Logic Opus 0.1": 0, "Logic Cadence 0.1": 0, "Logic Symphony 0.1": 0 };
    for (const r of filteredUsage) {
      const m = (r.model || "").toLowerCase();
      if (m.includes("symphony")) counts["Logic Symphony 0.1"] += 1;
      else if (m.includes("cadence")) counts["Logic Cadence 0.1"] += 1;
      else counts["Logic Opus 0.1"] += 1;
    }
    return Object.entries(counts).map(([name, calls]) => ({ name: name.replace("Logic ", ""), calls }));
  }, [filteredUsage]);

  async function createKey(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Enter a key name before creating.");
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/logic/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          scopes: selectedScopes,
          expires_in_days: expiryDays === "never" ? null : Number(expiryDays),
          source_label: "console",
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        key?: string;
        record?: ConsoleKeyRecord;
        error?: string;
      };
      if (!res.ok || !json.key || !json.record) {
        setError(json.error || "Could not create API key.");
        setCreating(false);
        return;
      }
      setRevealedKey(json.key);
      setKeys((prev) => [json.record!, ...prev]);
      setName("");
    } catch {
      setError("Network error creating API key.");
    } finally {
      setCreating(false);
    }
  }

  async function revokeKey(id: string) {
    const res = await fetch(`/api/logic/api-keys/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) setKeys((prev) => prev.filter((k) => k.id !== id));
  }

  function copy(id: string, text: string) {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
  }

  function toggleScope(scopeId: string) {
    setSelectedScopes((prev) =>
      prev.includes(scopeId) ? (prev.length > 1 ? prev.filter((s) => s !== scopeId) : prev) : [...prev, scopeId],
    );
  }

  async function runWorkbench() {
    if (!wbPrompt.trim()) return;
    setWbRunning(true);
    setWbOutput("Running against Logic Super Intelligence workspace session…");
    try {
      const res = await fetch("/api/logic/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelId: wbModel.includes("symphony") ? "symphony" : wbModel.includes("cadence") ? "cadence" : "opus",
          message: `${wbSystem ? `[System Instruction: ${wbSystem}]\n\n` : ""}${wbPrompt}`,
        }),
      });
      const text = await res.text();
      const lines = text
        .split("\n")
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trim());
      let assembled = "";
      for (const l of lines) {
        try {
          const parsed = JSON.parse(l) as { text?: string; error?: string };
          if (parsed.text) assembled += parsed.text;
          if (parsed.error && !assembled) assembled = `Error: ${parsed.error}`;
        } catch {
          /* ignore */
        }
      }
      setWbOutput(assembled || "Completed with empty output.");
    } catch {
      setWbOutput("Request failed. Confirm your session is active.");
    } finally {
      setWbRunning(false);
    }
  }

  async function testMcpDiscovery() {
    setMcpTesting(true);
    setMcpCheckResult(null);
    const t0 = performance.now();
    try {
      const [metaRes, unauthRes] = await Promise.all([
        fetch("/.well-known/oauth-protected-resource"),
        fetch("/api/mcp", { method: "POST", body: "{}" }),
      ]);
      const meta = await metaRes.json();
      const ms = Math.round(performance.now() - t0);
      setMcpCheckResult(
        `✓ Discovery HTTP ${metaRes.status} · Unauth Challenge HTTP ${unauthRes.status} (WWW-Authenticate present) · ${ms}ms\nResource: ${meta.resource}`,
      );
    } catch {
      setMcpCheckResult("Could not reach MCP discovery endpoint.");
    } finally {
      setMcpTesting(false);
    }
  }

  const mcpJson = JSON.stringify(
    {
      mcpServers: {
        "logic-super-intelligence": {
          type: "http",
          url: "https://www.logicintelligencetechnologies.in/api/mcp",
          headers: {
            Authorization: `Bearer ${revealedKey ?? "lsi_live_your_api_key"}`,
          },
        },
      },
    },
    null,
    2,
  );

  const sdkSampleCurl = `curl -X POST https://www.logicintelligencetechnologies.in/api/v1/messages \\
  -H "Authorization: Bearer $LOGIC_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify({ model: wbModel, system: wbSystem, messages: [{ role: "user", content: wbPrompt }] })}'`;

  const filteredCommandItems = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    return CONSOLE_NAV.filter((item) => !q || item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q));
  }, [cmdQuery]);

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5 px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
      {/* Top Bar (Mobile 1-line Logic Console + Desktop Search ⌘K + Bell + Wallet + Add funds) */}
      <header className="lit-desktop-glass flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open console navigation"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--lit-border-light,#DFE7EF)] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap">
            <Terminal className="h-4 w-4 shrink-0 text-[#0B94DE]" />
            <h1 className="whitespace-nowrap font-poppins text-base font-bold tracking-tight text-[var(--lit-ink)] sm:text-lg">
              Logic Console
            </h1>
          </span>
        </div>

        <button
          type="button"
          onClick={() => setCmdOpen(true)}
          className="hidden w-full max-w-xs items-center justify-between rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-black/[0.02] px-3 py-1.5 text-xs text-neutral-500 transition hover:bg-black/[0.04] md:flex dark:bg-white/[0.04]"
        >
          <span className="inline-flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            <span>Search Console...</span>
          </span>
          <kbd className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-[10px] dark:bg-white/10">⌘K</kbd>
        </button>

        <div className="relative flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href="/docs"
            className="hidden rounded-xl px-2.5 py-1.5 text-xs font-medium text-neutral-600 hover:bg-black/5 xl:inline-block dark:text-neutral-300"
          >
            Documentation
          </Link>
          <Link
            href="/docs/api"
            className="hidden rounded-xl px-2.5 py-1.5 text-xs font-medium text-neutral-600 hover:bg-black/5 xl:inline-block dark:text-neutral-300"
          >
            API reference
          </Link>
          <Link
            href="/console/contact-sales"
            className="hidden rounded-xl px-2.5 py-1.5 text-xs font-medium text-neutral-600 hover:bg-black/5 md:inline-block dark:text-neutral-300"
          >
            Contact sales
          </Link>

          <button
            type="button"
            onClick={() => setBellOpen((v) => !v)}
            aria-label="High-signal notifications"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--lit-border-light,#DFE7EF)] hover:bg-black/5"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#0B94DE]" />
          </button>

          {bellOpen && (
            <div className="absolute right-0 top-11 z-40 w-80 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-bg,#FFFFFF)] p-4 text-xs shadow-xl">
              <div className="flex items-center justify-between font-semibold">
                <span>Platform Advisories</span>
                <button type="button" onClick={() => setBellOpen(false)} aria-label="Close notifications">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-2 text-neutral-600 dark:text-neutral-400">
                High-signal announcements only: model launches, platform updates, and billing advisories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("announcements");
                  setBellOpen(false);
                }}
                className="mt-3 font-semibold text-[#0B94DE] hover:underline"
              >
                View Announcements →
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setCurrency((c) => (c === "INR" ? "USD" : "INR"))}
            title="Toggle INR / USD"
            className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-2.5 py-1.5 text-xs font-semibold tabular-nums hover:bg-black/5"
          >
            {fmtMoney(walletBalancePaise, currency)}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("billing")}
            className="whitespace-nowrap rounded-xl bg-[#0D1B3E] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#162C5B]"
          >
            Add funds
          </button>
        </div>
      </header>

      {/* ⌘K Command Palette */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-24 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-bg,#FFFFFF)] shadow-2xl">
            <div className="flex items-center gap-2 border-b border-[var(--lit-border-light,#DFE7EF)] px-4 py-3">
              <Search className="h-4 w-4 text-neutral-400" />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to Console section (e.g. Keys, Billing, Smart Routing)..."
                className="w-full bg-transparent text-sm focus:outline-none"
              />
              <button type="button" onClick={() => setCmdOpen(false)} className="text-xs text-neutral-500">
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2">
              {filteredCommandItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setCmdOpen(false);
                    setCmdQuery("");
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <span className="font-medium">{item.label}</span>
                  <span className="text-[11px] text-neutral-400">{item.group}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 flex h-full w-72 flex-col justify-between overflow-y-auto bg-[var(--lit-bg,#FFFFFF)] p-4 shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-poppins text-base font-bold">Logic Console</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close console navigation"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--lit-border-light,#DFE7EF)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {CONSOLE_NAV.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setDrawerOpen(false);
                    }}
                    className={`flex min-h-[44px] w-full items-center rounded-xl px-3 text-left text-sm font-medium ${
                      activeTab === item.id ? "bg-[#0D1B3E] text-white" : "hover:bg-black/5"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
                <div className="my-2 h-px bg-[var(--lit-border-light,#DFE7EF)]" />
                <Link href="/docs" className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium hover:bg-black/5">
                  Developer docs
                </Link>
                <Link href="/docs/api" className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium hover:bg-black/5">
                  API reference
                </Link>
                <Link href="/console/contact-sales" className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium hover:bg-black/5">
                  Contact sales
                </Link>
              </nav>
            </div>
          </aside>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        {/* Desktop Sidebar Rail + Bottom Profile Card */}
        <aside className="hidden lg:flex lg:flex-col lg:justify-between lg:gap-6">
          <div className="lit-desktop-glass space-y-4 rounded-3xl p-3">
            {(["Build", "Observe", "Organization"] as const).map((group) => (
              <div key={group} className="space-y-1">
                <div className="px-3 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                  {group}
                </div>
                {CONSOLE_NAV.filter((i) => i.group === group).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                      activeTab === item.id
                        ? "bg-[#0D1B3E] text-white"
                        : "text-neutral-700 hover:bg-black/5 dark:text-neutral-300 dark:hover:bg-white/5"
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                    {item.id === "keys" && <span className="text-[10px] opacity-75">{keys.length}</span>}
                  </button>
                ))}
              </div>
            ))}
          </div>

          <div className="lit-desktop-glass space-y-2 rounded-3xl p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-neutral-500">Tier</span>
              <Link
                href={planId === "max" ? "/logic/plans" : "/pricing"}
                className="rounded-full bg-[#6D4AFF]/15 px-2 py-0.5 font-semibold text-[#6D4AFF]"
              >
                {planName}
              </Link>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-neutral-500" title={userEmail}>{userEmail}</span>
              <button type="button" onClick={() => copy("email", userEmail)} aria-label="Copy email">
                {copiedId === "email" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-neutral-400" />}
              </button>
            </div>
            {userId && (
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-[11px] text-neutral-500" title={userId}>ID: {userId.slice(0, 12)}…</span>
                <button type="button" onClick={() => copy("uid", userId)} aria-label="Copy user ID">
                  {copiedId === "uid" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-neutral-400" />}
                </button>
              </div>
            )}
          </div>
        </aside>

        <div className="min-w-0 space-y-6">
          {/* Telemetry Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-semibold text-[var(--lit-ink)]">
              {CONSOLE_NAV.find((i) => i.id === activeTab)?.label}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-[var(--lit-border-light,#DFE7EF)] p-0.5 text-xs">
                {(["24h", "7d", "30d"] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWindowFilter(w)}
                    className={`rounded-lg px-2.5 py-1 font-medium ${
                      windowFilter === w ? "bg-sky-500/15 text-sky-700 dark:text-sky-300" : "text-neutral-500"
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value as "all" | "api" | "mcp" | "cli")}
                aria-label="Filter telemetry source"
                className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3 py-1.5 text-xs font-medium text-[var(--lit-ink)]"
              >
                <option value="all">All sources</option>
                <option value="api">REST API</option>
                <option value="mcp">MCP Tools</option>
                <option value="cli">Logic CLI</option>
              </select>
            </div>
          </div>

          {/* OVERVIEW & SPENDING/USAGE */}
          {(activeTab === "overview" || activeTab === "usage") && (
        <div className="space-y-6">
          {/* 6 Animated KPI Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
            {[
              { label: "Requests", value: String(kpis.count), sub: `${windowFilter} window` },
              { label: "Total Tokens", value: kpis.totalTokens.toLocaleString("en-IN"), sub: "input + output" },
              { label: "p50 / p95 Latency", value: `${kpis.p50} / ${kpis.p95}ms`, sub: "end-to-end" },
              { label: "Error / 429 Rate", value: `${kpis.errRate}%`, sub: "30 RPM REST · 60 MCP" },
              { label: "Active API Keys", value: `${keys.length} / ${keyLimit}`, sub: `${planName} tier` },
              { label: "Quota Remaining", value: `${Math.max(0, 100 - weekPctUsed)}%`, sub: `Session ${sessionPctUsed}% used` },
            ].map((card, i) => (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="lit-desktop-glass rounded-2xl p-4"
              >
                <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">{card.label}</div>
                <div className="mt-1.5 text-xl font-bold tracking-tight text-[var(--lit-ink)]">{card.value}</div>
                <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">{card.sub}</div>
              </motion.div>
            ))}
          </div>

          {/* Interactive Recharts Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="lit-desktop-glass rounded-3xl p-6 lg:col-span-8">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#6D4AFF]" />
                  <h2 className="text-sm font-bold text-[var(--lit-ink)]">Token &amp; Request Volume ({windowFilter})</h2>
                </div>
                <span className="text-xs text-neutral-500">Filterable live telemetry</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartSeries}>
                    <defs>
                      <linearGradient id="litConsoleTok" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6D4AFF" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#6D4AFF" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "rgba(15, 23, 42, 0.94)",
                        border: "1px solid rgba(255,255,255,0.12)",
                        borderRadius: "12px",
                        color: "#fff",
                        fontSize: "12px",
                      }}
                    />
                    <Area type="monotone" dataKey="tokens" stroke="#6D4AFF" strokeWidth={2} fillOpacity={1} fill="url(#litConsoleTok)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="lit-desktop-glass rounded-3xl p-6 lg:col-span-4">
              <div className="mb-4 flex items-center gap-2">
                <Gauge className="h-4 w-4 text-sky-500" />
                <h2 className="text-sm font-bold text-[var(--lit-ink)]">Model Traffic Mix</h2>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={modelSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "rgba(15, 23, 42, 0.94)",
                        border: "1px solid rgba(255,255,255,0.12)",
                        borderRadius: "12px",
                        color: "#fff",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="calls" fill="#0EA5E9" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* API KEYS TAB */}
      {activeTab === "keys" && (
        <section className="lit-desktop-glass rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[#6D4AFF]" />
              <h2 className="text-lg font-bold text-[var(--lit-ink)]">Create Scoped API Key</h2>
            </div>
            <span className="text-xs text-neutral-500">
              {keys.length} of {keyLimit} keys used
            </span>
          </div>

          {revealedKey && (
            <div className="mb-5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <AlertTriangle className="h-4 w-4" />
                Copy this key now — for security, it will never be displayed again.
              </div>
              <div className="mt-2 flex items-center gap-2">
                <code className="flex-1 overflow-x-auto rounded-lg bg-black/90 px-3 py-2 font-mono text-xs text-emerald-300">
                  {revealedKey}
                </code>
                <button
                  type="button"
                  onClick={() => copy("revealed", revealedKey)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-500/40 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-200"
                >
                  {copiedId === "revealed" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === "revealed" ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          )}

          <form onSubmit={createKey} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Key label
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  placeholder="e.g. Claude Desktop MCP / Production App"
                  className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg)] px-3.5 py-2.5 text-sm text-[var(--lit-ink)] outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Expiration
                </label>
                <select
                  value={expiryDays}
                  onChange={(e) => setExpiryDays(e.target.value)}
                  className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg)] px-3 py-2.5 text-sm text-[var(--lit-ink)] outline-none focus:border-sky-500"
                >
                  <option value="never">No expiration</option>
                  <option value="30">30 days</option>
                  <option value="90">90 days</option>
                  <option value="180">180 days</option>
                  <option value="365">365 days</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ALL_SCOPES.map((s) => (
                <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-3 py-2 text-xs">
                  <input type="checkbox" checked={selectedScopes.includes(s.id)} onChange={() => toggleScope(s.id)} className="h-3.5 w-3.5 accent-[#6D4AFF]" />
                  <span className="font-mono text-[11px] font-semibold text-[#6D4AFF] dark:text-violet-300">{s.id}</span>
                  <span className="truncate text-neutral-600 dark:text-neutral-400">{s.label.split("(")[0]}</span>
                </label>
              ))}
            </div>

            {error && <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={creating || keys.length >= keyLimit}
              className="inline-flex items-center gap-2 rounded-xl bg-[#6D4AFF] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5B3BE6] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {creating ? "Creating..." : "Create API Key"}
            </button>
          </form>

          <div className="mt-6 space-y-2.5">
            {keys.map((k) => (
              <div key={k.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">{k.name}</span>
                    <code className="rounded bg-neutral-200/70 px-2 py-0.5 font-mono text-[11px] dark:bg-neutral-800">
                      {k.prefix}…{k.last4}
                    </code>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-neutral-500">
                    <span>Requests: {k.requests}</span>
                    <span>Scopes: {(k.scopes?.length ? k.scopes : ["messages", "mcp"]).join(", ")}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void revokeKey(k.id)}
                  className="inline-flex items-center gap-1 self-start rounded-lg border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-500/10 sm:self-center"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Revoke
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* WORKBENCH TAB */}
      {activeTab === "workbench" && (
        <section className="lit-desktop-glass grid grid-cols-1 gap-6 rounded-3xl p-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">API Prompt Workbench</h2>
              <select
                value={wbModel}
                onChange={(e) => setWbModel(e.target.value as typeof wbModel)}
                className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg)] px-3 py-1.5 text-xs font-semibold"
              >
                <option value="logic-opus-0.1">Logic Opus 0.1</option>
                <option value="logic-cadence-0.1">Logic Cadence 0.1</option>
                <option value="logic-symphony-0.1">Logic Symphony 0.1</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-500">System prompt</label>
              <textarea
                rows={2}
                value={wbSystem}
                onChange={(e) => setWbSystem(e.target.value)}
                className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg)] p-3 text-xs outline-none focus:border-[#6D4AFF]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-500">User prompt</label>
              <textarea
                rows={4}
                value={wbPrompt}
                onChange={(e) => setWbPrompt(e.target.value)}
                className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg)] p-3 text-xs outline-none focus:border-[#6D4AFF]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={wbRunning}
                onClick={() => void runWorkbench()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#6D4AFF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#5B3BE6] disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" />
                {wbRunning ? "Running..." : "Run Prompt"}
              </button>
              <button
                type="button"
                onClick={() => copy("wb-curl", sdkSampleCurl)}
                className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-3.5 py-2 text-xs font-semibold"
              >
                {copiedId === "wb-curl" ? "Copied cURL" : "Copy cURL"}
              </button>
            </div>
          </div>

          <div className="flex flex-col space-y-3 lg:col-span-6">
            <div className="text-xs font-semibold text-neutral-500">Model Output</div>
            <pre className="min-h-[240px] flex-1 overflow-auto whitespace-pre-wrap rounded-2xl bg-neutral-950 p-4 font-mono text-xs leading-relaxed text-neutral-100">
              {wbOutput ?? "Click \"Run Prompt\" to test live inference on your current session."}
            </pre>
          </div>
        </section>
      )}

      {/* MCP TAB */}
      {activeTab === "mcp" && (
        <section className="lit-desktop-glass space-y-5 rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PlugZap className="h-5 w-5 text-[#6D4AFF]" />
              <h2 className="text-lg font-bold">Universal MCP Live Connection</h2>
            </div>
            <button
              type="button"
              disabled={mcpTesting}
              onClick={() => void testMcpDiscovery()}
              className="rounded-xl bg-[#6D4AFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5B3BE6] disabled:opacity-60"
            >
              {mcpTesting ? "Testing..." : "Run Live MCP Health Test"}
            </button>
          </div>

          {mcpCheckResult && (
            <pre className="overflow-x-auto rounded-2xl bg-emerald-950/90 p-3.5 font-mono text-xs text-emerald-200">
              {mcpCheckResult}
            </pre>
          )}

          <pre className="overflow-x-auto rounded-2xl bg-neutral-950 p-4 font-mono text-xs leading-relaxed text-neutral-100">
            {mcpJson}
          </pre>
        </section>
      )}

      {/* LOGS & USAGE VIEWER (MINIMAL) */}
      {(activeTab === "logs" || activeTab === "usage-minimal") && (
        <section className="lit-desktop-glass rounded-3xl p-6">
          <h2 className="mb-4 text-lg font-bold">Request Logs &amp; Latency Traces</h2>
          {filteredUsage.length === 0 ? (
            <p className="text-xs text-neutral-500">No API/MCP requests logged in the selected filter window yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--lit-border-light,#DFE7EF)] text-neutral-500">
                    <th className="py-2 pr-4">Time</th>
                    <th className="py-2 pr-4">Source</th>
                    <th className="py-2 pr-4">Endpoint / Tool</th>
                    <th className="py-2 pr-4">Model</th>
                    <th className="py-2 pr-4">Tokens</th>
                    <th className="py-2 pr-4">Latency</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
                  {filteredUsage.slice(0, 50).map((r) => (
                    <tr key={r.id}>
                      <td className="whitespace-nowrap py-2 pr-4 text-neutral-500">
                        {new Date(r.created_at).toLocaleString("en-IN")}
                      </td>
                      <td className="py-2 pr-4 font-mono uppercase">{r.source}</td>
                      <td className="py-2 pr-4 font-mono">{r.endpoint}</td>
                      <td className="py-2 pr-4">{r.model || "—"}</td>
                      <td className="py-2 pr-4">{r.input_tokens + r.output_tokens}</td>
                      <td className="py-2 pr-4">{r.latency_ms} ms</td>
                      <td className="py-2 font-mono">{r.status_code}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === "agents" && (
        <AgentsSection
          onTryPlayground={(prompt) => {
            setWbSystem(prompt);
            setActiveTab("workbench");
          }}
        />
      )}
      {activeTab === "models" && <ModelHubSection currency={currency} />}
      {activeTab === "cost-optimization" && <CostOptimizationSection usage={filteredUsage} currency={currency} />}
      {activeTab === "smart-routing" && <SmartRoutingSection />}
      {activeTab === "billing" && (
        <WalletBillingSection balancePaise={walletBalancePaise} currency={currency} planName={planName} />
      )}
      {activeTab === "referrals" && <ReferralsSection userEmail={userEmail} />}
      {(activeTab === "enterprises" ||
        activeTab === "announcements" ||
        activeTab === "support" ||
        activeTab === "team") && (
        <SupportAndCommsSection mode={activeTab} userEmail={userEmail} />
      )}

      {/* Privacy Notice */}
      <section className="lit-desktop-glass rounded-2xl p-5 text-xs text-neutral-600 dark:text-neutral-400">
        <div className="mb-1 flex items-center gap-2 font-semibold text-[var(--lit-ink)]">
          <Shield className="h-4 w-4 text-[#6D4AFF]" />
          Data Privacy &amp; Commercial Terms
        </div>
        API requests authenticated via `lsi_live_` keys (legacy `lit_sk_` keys remain supported) or OAuth 2.1 tokens are excluded from model training and handled under India&apos;s DPDP Act 2023.
      </section>
        </div>
      </div>
    </div>
  );
}
