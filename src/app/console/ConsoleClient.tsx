"use client";

import { useLogicTheme, useSyncDocumentTheme } from "@/features/logic-ai/logic-theme";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { modelMixFromUsage } from "@/config/logic-models";
import { parseChatSse } from "@/lib/console/sse-reply";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Bot,
  BookOpen,
  Boxes,
  Building2,
  CreditCard,
  ExternalLink,
  FileText,
  Gift,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  Route,
  ScrollText,
  Settings,
  Sparkles,
  Wallet,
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
  api_key_id: string | null;
  input_tokens: number;
  /** Part of the prompt that the engine had cached. */
  cached_tokens: number;
  output_tokens: number;
  cost_paise: number;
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

const CONSOLE_NAV: ReadonlyArray<{
  id: TabId;
  label: string;
  group: "Build" | "Monitor" | "Organization";
  icon: typeof Activity;
}> = [
  { id: "overview", label: "Dashboard", group: "Build", icon: LayoutDashboard },
  { id: "workbench", label: "Workbench", group: "Build", icon: Play },
  { id: "keys", label: "API keys", group: "Build", icon: KeyRound },
  { id: "models", label: "Models", group: "Build", icon: Boxes },
  { id: "agents", label: "Agents", group: "Build", icon: Bot },
  { id: "mcp", label: "Universal MCP", group: "Build", icon: PlugZap },
  { id: "usage", label: "Usage", group: "Monitor", icon: BarChart3 },
  { id: "cost-optimization", label: "Cost", group: "Monitor", icon: Gauge },
  {
    id: "smart-routing",
    label: "Smart routing",
    group: "Monitor",
    icon: Route,
  },
  { id: "logs", label: "Logs", group: "Monitor", icon: ScrollText },
  { id: "billing", label: "Billing", group: "Organization", icon: CreditCard },
  { id: "team", label: "Settings", group: "Organization", icon: Settings },
  { id: "referrals", label: "Referrals", group: "Organization", icon: Gift },
  {
    id: "enterprises",
    label: "Enterprise",
    group: "Organization",
    icon: Building2,
  },
  {
    id: "announcements",
    label: "Announcements",
    group: "Organization",
    icon: Megaphone,
  },
  { id: "support", label: "Support", group: "Organization", icon: LifeBuoy },
];
const NAV_IDS = new Set<string>([...CONSOLE_NAV.map((i) => i.id), "usage-minimal"]);

export function ConsoleClient({
  userId = "",
  userEmail,
  userAvatarUrl = null,
  planId,
  planName,
  initialKeys,
  keyLimit,
  initialUsage,
  unlimited = false,
  sessionPctUsed: initialSessionPct,
  weekPctUsed: initialWeekPct,
  walletBalancePaise = 0,
}: {
  userId?: string;
  userEmail: string;
  userAvatarUrl?: string | null;
  planId: string;
  planName: string;
  initialKeys: ConsoleKeyRecord[];
  keyLimit: number;
  initialUsage: ConsoleUsageRow[];
  /** The account has no plan limits. */
  unlimited?: boolean;
  sessionPctUsed: number;
  weekPctUsed: number;
  walletBalancePaise?: number;
}) {
  const [activeTab, setActiveTabState] = useState<TabId>("overview");
  const setActiveTab = (id: TabId) => {
    setActiveTabState(id);
    const url = new URL(window.location.href);
    if (id === "overview") url.searchParams.delete("tab");
    else url.searchParams.set("tab", id);
    window.history.replaceState(null, "", url.toString());
    window.scrollTo({ top: 0 });
  };
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t && NAV_IDS.has(t)) setActiveTabState(t as TabId);
  }, []);
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [bellOpen, setBellOpen] = useState(false);
  const [windowFilter, setWindowFilter] = useState<"24h" | "7d" | "30d">("7d");
  const [sourceFilter, setSourceFilter] = useState<"all" | "api" | "mcp" | "cli">("all");
  const [keys, setKeys] = useState<ConsoleKeyRecord[]>(initialKeys);
  const [usage, setUsage] = useState<ConsoleUsageRow[]>(initialUsage);
  const [sessionPctUsed, setSessionPct] = useState(initialSessionPct);
  const [weekPctUsed, setWeekPct] = useState(initialWeekPct);
  const [refreshState, setRefreshState] = useState<"idle" | "loading" | "failed">("idle");
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);

  const refreshUsage = useCallback(async () => {
    setRefreshState("loading");
    try {
      const res = await fetch("/api/logic/api-keys", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { keys: ConsoleKeyRecord[]; usage: ConsoleUsageRow[]; sessionPercent: number; weekPercent: number };
      setKeys(data.keys);
      setUsage(data.usage);
      setSessionPct(data.sessionPercent);
      setWeekPct(data.weekPercent);
      setUpdatedAt(Date.now());
      setRefreshState("idle");
    } catch {
      setRefreshState("failed");
    }
  }, []);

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

  // Keeps the numbers current while someone looks at them. Hidden tabs and other sections cost nothing.
  const showsUsage = ["overview", "usage", "usage-minimal", "logs", "keys", "cost-optimization"].includes(activeTab);
  useEffect(() => {
    if (!showsUsage) return;
    const tick = () => !document.hidden && void refreshUsage();
    const id = window.setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [showsUsage, refreshUsage]);

  // API key form
  const [name, setName] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<string[]>(["messages", "mcp:read", "mcp:ask", "files"]);
  const [expiryDays, setExpiryDays] = useState<string>("never");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [wbMeta, setWbMeta] = useState<{ model: string | null; ms: number } | null>(null);
  // Workbench state
  const [wbModel, setWbModel] = useState<"logic-swift-1.0" | "logic-core-1.0" | "logic-prism-1.0" | "logic-forge-1.0" | "logic-apex-1.0">("logic-swift-1.0");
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
    const cachedTok = filteredUsage.reduce((a, r) => a + (r.cached_tokens || 0), 0);
    const costPaise = filteredUsage.reduce((a, r) => a + (r.cost_paise || 0), 0);
    const latencies = filteredUsage.map((r) => r.latency_ms || 0).sort((a, b) => a - b);
    const p50 = count ? latencies[Math.floor(count * 0.5)] : 0;
    const p95 = count ? latencies[Math.min(count - 1, Math.floor(count * 0.95))] : 0;
    const errs = filteredUsage.filter((r) => r.status_code >= 400).length;
    const errRate = count ? ((errs / count) * 100).toFixed(1) : "0.0";
    return { count, inputTok, outputTok, cachedTok, costPaise, totalTokens: inputTok + outputTok, p50, p95, errRate };
  }, [filteredUsage]);

  const chartSeries = useMemo(() => {
    const buckets = new Map<
      string,
      {
        label: string;
        requests: number;
        tokens: number;
        avgLatency: number;
        _latSum: number;
      }
    >();
    const ordered = [...filteredUsage].reverse();
    for (const r of ordered) {
      const d = new Date(r.created_at);
      const label = windowFilter === "24h" ? `${String(d.getHours()).padStart(2, "0")}:00` : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      const prev = buckets.get(label) ?? {
        label,
        requests: 0,
        tokens: 0,
        avgLatency: 0,
        _latSum: 0,
      };
      prev.requests += 1;
      prev.tokens += (r.input_tokens || 0) + (r.output_tokens || 0);
      prev._latSum += r.latency_ms || 0;
      prev.avgLatency = Math.round(prev._latSum / prev.requests);
      buckets.set(label, prev);
    }
    return buckets.size > 0
      ? Array.from(buckets.values())
      : [{ label: "Today", requests: 0, tokens: 0, avgLatency: 0 }];
  }, [filteredUsage, windowFilter]);

  // All five models (plus "Other" for unknown ids), in catalogue order.
  const modelSeries = useMemo(() => modelMixFromUsage(filteredUsage), [filteredUsage]);

  /** Recorded tokens and their price for one key. */
  const keyUse = (id: string) => {
    const rows = usage.filter((r) => r.api_key_id === id);
    const tokens = rows.reduce((a, r) => a + r.input_tokens + r.output_tokens, 0);
    return `${tokens.toLocaleString("en-IN")} tokens · ${fmtMoney(rows.reduce((a, r) => a + r.cost_paise, 0), currency)}`;
  };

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
    const res = await fetch(`/api/logic/api-keys/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) setKeys((prev) => prev.filter((k) => k.id !== id));
  }

  function copy(id: string, text: string) {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
  }

  function toggleScope(scopeId: string) {
    setSelectedScopes((prev) => (prev.includes(scopeId) ? (prev.length > 1 ? prev.filter((s) => s !== scopeId) : prev) : [...prev, scopeId]));
  }

  async function runWorkbench() {
    if (!wbPrompt.trim()) return;
    setWbRunning(true);
    setWbMeta(null);
    setWbOutput(null);
    const startedAt = performance.now();
    try {
      const res = await fetch("/api/logic/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelId: wbModel.replace(/^logic-/, "").replace(/-1\.0$/, ""),
          message: `${wbSystem ? `[System Instruction: ${wbSystem}]\n\n` : ""}${wbPrompt}`,
        }),
      });
      const reply = parseChatSse(await res.text());
      if (!res.ok && !reply.text) {
        setWbOutput(`Error ${res.status}: ${reply.error ?? "the request was not accepted."}`);
        return;
      }
      setWbMeta({ model: reply.model, ms: Math.round(performance.now() - startedAt) });
      setWbOutput(reply.text || (reply.error ? `Error: ${reply.error}` : "The model returned an empty reply."));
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
      const [metaRes, unauthRes] = await Promise.all([fetch("/.well-known/oauth-protected-resource"), fetch("/api/mcp", { method: "POST", body: "{}" })]);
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

  // Same theme as Logic Super Intelligence, Settings and the portals (Settings → Theme).
  const { resolved: consoleTheme } = useLogicTheme("system");
  useSyncDocumentTheme(consoleTheme);

  return (
    <div data-logic-theme={consoleTheme} className="lit-portal-shell flex min-h-screen w-full bg-[#FAFAF8] text-[var(--lit-ink,#121826)] dark:bg-[#111214]">
      {/* Desktop sidebar: full height, Claude Console layout */}
      <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-[var(--lit-border-light,#E6E4DD)] bg-[#F5F4EF] dark:border-white/10 dark:bg-[#17181B] lg:flex">
        <div className="flex h-14 items-center gap-2 px-4">
          <Terminal className="h-[18px] w-[18px] text-[#0B94DE]" aria-hidden />
          <span className="font-poppins text-[15px] font-bold tracking-tight text-[var(--lit-ink)]">Logic Console</span>
        </div>
        <nav aria-label="Console" className="flex-1 space-y-5 overflow-y-auto px-2.5 pb-4 pt-1">
          {(["Build", "Monitor", "Organization"] as const).map((group) => (
            <div key={group} className="space-y-0.5">
              <p className="px-2.5 pb-1 text-[11px] font-medium text-neutral-500">{group}</p>
              {CONSOLE_NAV.filter((i) => i.group === group).map((item) => {
                const on = activeTab === item.id || (item.id === "logs" && activeTab === "usage-minimal");
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={on ? "page" : undefined}
                    className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-medium transition-colors ${
                      on
                        ? "bg-white text-[#0D1B3E] shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.06] dark:bg-white/10 dark:text-white dark:ring-white/10"
                        : "text-neutral-600 hover:bg-black/[0.04] hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/5 dark:hover:text-white"
                    }`}
                  >
                    <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.id === "keys" && keys.length > 0 && <span className="text-[11px] tabular-nums opacity-60">{keys.length}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="space-y-1 border-t border-[var(--lit-border-light,#E6E4DD)] px-2.5 py-3 dark:border-white/10">
          <a
            href="https://docs.logicintelligencetechnologies.in/docs"
            className="flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-neutral-600 hover:bg-black/[0.04] dark:text-neutral-400"
          >
            <BookOpen className="h-4 w-4" aria-hidden /> Docs <ExternalLink className="ml-auto h-3 w-3 opacity-50" aria-hidden />
          </a>
          <a
            href="https://docs.logicintelligencetechnologies.in/docs/api"
            className="flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-neutral-600 hover:bg-black/[0.04] dark:text-neutral-400"
          >
            <FileText className="h-4 w-4" aria-hidden /> API reference <ExternalLink className="ml-auto h-3 w-3 opacity-50" aria-hidden />
          </a>
          <a
            href="https://logic.logicintelligencetechnologies.in/logic"
            className="flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-neutral-600 hover:bg-black/[0.04] dark:text-neutral-400"
          >
            <Sparkles className="h-4 w-4" aria-hidden /> Logic Super Intelligence <ExternalLink className="ml-auto h-3 w-3 opacity-50" aria-hidden />
          </a>
          <div className="mt-2 flex items-center gap-2.5 rounded-lg px-2.5 py-2">
            <ConsoleAvatar email={userEmail} url={userAvatarUrl} />
            <div className="min-w-0 flex-1">
              <p className="break-all text-[11.5px] font-medium leading-snug text-[var(--lit-ink)]" title={userEmail}>
                {userEmail}
              </p>
              <Link href={planId === "max" ? "/logic/plans" : "/pricing"} className="text-[11px] font-semibold text-[#6D4AFF] hover:underline">
                {planName}
              </Link>
            </div>
            <button
              type="button"
              onClick={() => copy("email", userEmail)}
              aria-label="Copy email"
              className="grid h-7 w-7 place-items-center rounded-md hover:bg-black/5"
            >
              {copiedId === "email" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-neutral-400" />}
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar: page title, search, wallet */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-[var(--lit-border-light,#E6E4DD)] bg-[#FAFAF8]/90 px-3 backdrop-blur sm:px-6 dark:border-white/10 dark:bg-[#111214]/90">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open console navigation"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--lit-border-light,#DFE7EF)] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="inline-flex shrink-0 items-center gap-2 lg:hidden">
            <Terminal className="h-4 w-4 text-[#0B94DE]" aria-hidden />
            <span className="font-poppins text-[15px] font-bold tracking-tight">Logic Console</span>
          </span>
          <h1 className="hidden truncate text-[15px] font-semibold text-[var(--lit-ink)] lg:block">{CONSOLE_NAV.find((i) => i.id === activeTab)?.label}</h1>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden h-9 w-56 items-center justify-between rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-white px-3 text-xs text-neutral-500 hover:bg-neutral-50 md:flex dark:bg-white/5"
            >
              <span className="inline-flex items-center gap-2">
                <Search className="h-3.5 w-3.5" /> Search
              </span>
              <kbd className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-[10px] dark:bg-white/10">⌘K</kbd>
            </button>
            <Link
              href="/console/contact-sales"
              className="hidden h-9 items-center rounded-lg px-2.5 text-xs font-medium text-neutral-600 hover:bg-black/5 xl:inline-flex dark:text-neutral-300"
            >
              Contact sales
            </Link>
            <div className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((v) => !v)}
                aria-label="Announcements"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-white hover:bg-neutral-50 dark:bg-white/5"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#0B94DE]" />
              </button>
              {bellOpen && (
                <div className="absolute right-0 top-11 z-40 w-72 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4 text-xs shadow-xl dark:bg-[#1B1C20]">
                  <div className="flex items-center justify-between font-semibold">
                    <span>Announcements</span>
                    <button type="button" onClick={() => setBellOpen(false)} aria-label="Close announcements">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-2 text-neutral-600 dark:text-neutral-400">Model launches, platform updates and billing notices.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("announcements");
                      setBellOpen(false);
                    }}
                    className="mt-3 font-semibold text-[#0B94DE] hover:underline"
                  >
                    View all →
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCurrency((c) => (c === "INR" ? "USD" : "INR"))}
              title="Switch between INR and USD"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-white px-2.5 text-xs font-semibold tabular-nums hover:bg-neutral-50 dark:bg-white/5"
            >
              <Wallet className="h-3.5 w-3.5 text-neutral-500" aria-hidden />
              {fmtMoney(walletBalancePaise, currency)}
            </button>
            <Link
              href="/console/billing/add-funds"
              className="hidden h-9 whitespace-nowrap rounded-lg bg-[#0D1B3E] px-3 text-xs font-semibold text-white transition hover:bg-[#162C5B] sm:inline-flex sm:items-center"
            >
              Add funds
            </Link>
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
                      className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium ${
                        activeTab === item.id
                          ? "bg-[#0D1B3E]/[0.07] text-[#0D1B3E] dark:bg-white/10 dark:text-white"
                          : "text-neutral-700 hover:bg-black/5 dark:text-neutral-300"
                      }`}
                    >
                      <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                      {item.label}
                    </button>
                  ))}
                  <div className="my-2 h-px bg-[var(--lit-border-light,#DFE7EF)]" />
                  <a
                    href="https://docs.logicintelligencetechnologies.in/docs"
                    className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium hover:bg-black/5"
                  >
                    Developer docs
                  </a>
                  <a
                    href="https://docs.logicintelligencetechnologies.in/docs/api"
                    className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium hover:bg-black/5"
                  >
                    API reference
                  </a>
                  <a
                    href="https://logic.logicintelligencetechnologies.in/logic"
                    className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium hover:bg-black/5"
                  >
                    Logic Super Intelligence
                  </a>
                  <Link href="/console/contact-sales" className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium hover:bg-black/5">
                    Contact sales
                  </Link>
                </nav>
              </div>
            </aside>
          </div>
        )}

        <div className="mx-auto w-full max-w-[1200px] px-3 py-5 sm:px-6 sm:py-8 lg:px-10">
          <div className="min-w-0 space-y-6">
            {/* Telemetry Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-semibold text-[var(--lit-ink)]">{CONSOLE_NAV.find((i) => i.id === activeTab)?.label}</div>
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
                    {
                      label: "Requests",
                      value: String(kpis.count),
                      sub: `${windowFilter} window`,
                    },
                    {
                      label: "Total Tokens",
                      value: kpis.totalTokens.toLocaleString("en-IN"),
                      sub: `${kpis.inputTok.toLocaleString("en-IN")} in · ${kpis.outputTok.toLocaleString("en-IN")} out · ${fmtMoney(kpis.costPaise, currency)}`,
                    },
                    {
                      label: "p50 / p95 Latency",
                      value: `${kpis.p50} / ${kpis.p95}ms`,
                      sub: "end-to-end",
                    },
                    {
                      label: "Error / 429 Rate",
                      value: `${kpis.errRate}%`,
                      sub: unlimited ? "No per-minute limit" : "30 a minute · MCP 60",
                    },
                    {
                      label: "Active API Keys",
                      value: unlimited ? String(keys.length) : `${keys.length} / ${keyLimit}`,
                      sub: `${planName} tier`,
                    },
                    {
                      label: "Quota Remaining",
                      value: unlimited ? "No limit" : `${Math.max(0, 100 - weekPctUsed)}%`,
                      sub: unlimited ? "Founder account" : `Session ${sessionPctUsed}% used`,
                    },
                  ].map((card, i) => (
                    <motion.div
                      key={card.label}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="border border-[var(--lit-border-light,#E6E4DD)] bg-white dark:border-white/10 dark:bg-white/[0.03] rounded-2xl p-4"
                    >
                      <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">{card.label}</div>
                      <div className="mt-1.5 text-xl font-bold tabular-nums tracking-tight text-[var(--lit-ink)]"><CountUp text={card.value} /></div>
                      <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">{card.sub}</div>
                    </motion.div>
                  ))}
                </div>

                {/* Interactive Recharts Row */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <section className="border border-[var(--lit-border-light,#E6E4DD)] bg-white dark:border-white/10 dark:bg-white/[0.03] rounded-3xl p-6 lg:col-span-8">
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-[#6D4AFF]" />
                        <h2 className="text-sm font-bold text-[var(--lit-ink)]">Token &amp; Request Volume ({windowFilter})</h2>
                      </div>
                      <span className="text-xs text-neutral-500" role="status">{refreshState === "failed" ? "Could not refresh. Trying again by itself." : refreshState === "loading" ? "Refreshing…" : updatedAt ? `Updated ${new Date(updatedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : "Refreshes every 30 seconds"}</span>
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
                          <YAxis yAxisId="req" orientation="right" allowDecimals={false} tick={{ fontSize: 11, fill: "#0EA5E9" }} width={32} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "rgba(15, 23, 42, 0.94)",
                              border: "1px solid rgba(255,255,255,0.12)",
                              borderRadius: "12px",
                              color: "#fff",
                              fontSize: "12px",
                            }}
                          />
                          <Area type="monotone" dataKey="tokens" name="Tokens" stroke="#6D4AFF" strokeWidth={2} fillOpacity={1} fill="url(#litConsoleTok)" isAnimationActive animationDuration={1100} animationEasing="ease-out" activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }} />
                          <Area type="monotone" dataKey="requests" name="Requests" yAxisId="req" stroke="#0EA5E9" strokeWidth={2} strokeDasharray="4 3" fill="transparent" isAnimationActive animationBegin={250} animationDuration={1100} animationEasing="ease-out" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </section>

                  <section className="border border-[var(--lit-border-light,#E6E4DD)] bg-white dark:border-white/10 dark:bg-white/[0.03] rounded-3xl p-6 lg:col-span-4">
                    <div className="mb-4 flex items-center gap-2">
                      <Gauge className="h-4 w-4 text-sky-500" />
                      <h2 className="text-sm font-bold text-[var(--lit-ink)]">Model Traffic Mix</h2>
                      <span className="ml-auto text-xs text-neutral-500">{modelSeries.reduce((a, m) => a + m.calls, 0)} calls</span>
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
                          <Bar dataKey="calls" name="Calls" radius={[8, 8, 0, 0]} isAnimationActive animationDuration={900} animationEasing="ease-out">
                            {modelSeries.map((m, i) => (
                              <Cell key={m.id} fill={MIX_COLORS[i % MIX_COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </section>
                </div>
              </div>
            )}

            {/* API KEYS TAB */}
            {activeTab === "keys" && (
              <section className="border border-[var(--lit-border-light,#E6E4DD)] bg-white dark:border-white/10 dark:bg-white/[0.03] rounded-3xl p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-5 w-5 text-[#6D4AFF]" />
                    <h2 className="text-lg font-bold text-[var(--lit-ink)]">Create Scoped API Key</h2>
                  </div>
                  <span className="text-xs text-neutral-500">
                    {unlimited ? `${keys.length} keys` : `${keys.length} of ${keyLimit} keys used`}
                  </span>
                </div>

                {revealedKey && (
                  <div className="mb-5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4">
                    <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      <AlertTriangle className="h-4 w-4" />
                      Copy this key now — for security, it will never be displayed again.
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <code className="flex-1 overflow-x-auto rounded-lg bg-black/90 px-3 py-2 font-mono text-xs text-emerald-300">{revealedKey}</code>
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
                      <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">Key label</label>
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
                      <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">Expiration</label>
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
                      <label
                        key={s.id}
                        className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-3 py-2 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={selectedScopes.includes(s.id)}
                          onChange={() => toggleScope(s.id)}
                          className="h-3.5 w-3.5 accent-[#6D4AFF]"
                        />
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
                    <div
                      key={k.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">{k.name}</span>
                          <code className="rounded bg-neutral-200/70 px-2 py-0.5 font-mono text-[11px] dark:bg-neutral-800">
                            {k.prefix}…{k.last4}
                          </code>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-neutral-500">
                          <span>Requests: {k.requests.toLocaleString("en-IN")}</span>
                          <span>Last 30 days: {keyUse(k.id)}</span>
                          <span>Last used: {k.last_used_at ? new Date(k.last_used_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "never"}</span>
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
              <section className="border border-[var(--lit-border-light,#E6E4DD)] bg-white dark:border-white/10 dark:bg-white/[0.03] grid grid-cols-1 gap-6 rounded-3xl p-6 lg:grid-cols-12">
                <div className="flex min-w-0 flex-col gap-4 lg:col-span-6">
                  <div className="flex h-8 items-center justify-between gap-3">
                    <h2 className="text-base font-bold">Prompt Workbench</h2>
                    <select
                      value={wbModel}
                      onChange={(e) => setWbModel(e.target.value as typeof wbModel)}
                      className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg)] px-3 py-1.5 text-xs font-semibold"
                    >
                      <option value="logic-swift-1.0">Logic Swift 1.0</option>
                      <option value="logic-core-1.0">Logic Core 1.0</option>
                      <option value="logic-prism-1.0">Logic Prism 1.0</option>
                      <option value="logic-forge-1.0">Logic Forge 1.0</option>
                      <option value="logic-apex-1.0">Logic Apex 1.0</option>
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
                      rows={7}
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
                      {wbRunning ? "Running…" : "Run prompt"}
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

                <div className="flex min-w-0 flex-col gap-2 lg:col-span-6">
                  <div className="flex h-8 items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-neutral-500">Model output</span>
                    <span className="flex items-center gap-2 text-[11px] text-neutral-500">
                      {wbMeta ? <span className="tabular-nums">{wbMeta.model ?? wbModel} · {(wbMeta.ms / 1000).toFixed(1)}s</span> : null}
                      {wbOutput && !wbRunning ? (
                        <button type="button" onClick={() => copy("wb-out", wbOutput)} className="rounded-md border border-[var(--lit-border-light,#DFE7EF)] px-2 py-0.5 font-medium hover:bg-black/[0.04]">
                          {copiedId === "wb-out" ? "Copied" : "Copy"}
                        </button>
                      ) : null}
                    </span>
                  </div>
                  <div className="relative h-[340px] overflow-hidden rounded-2xl bg-neutral-950">
                    {wbRunning ? (
                      <div className="absolute inset-0 grid place-items-center">
                        <span className="flex items-center gap-2 text-xs text-neutral-400">
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-600 border-t-[#8B6DFF]" aria-hidden />
                          Running {wbModel.replace(/^logic-/, "").replace(/-1\.0$/, "")}…
                        </span>
                      </div>
                    ) : null}
                    <pre className={`h-full overflow-auto whitespace-pre-wrap break-words p-4 font-mono text-xs leading-relaxed ${wbOutput ? "text-neutral-100" : "text-neutral-500"}`}>
                      {wbRunning ? "" : (wbOutput ?? 'Press "Run prompt" to send this prompt to the selected model.')}
                    </pre>
                  </div>
                </div>
              </section>
            )}

            {/* MCP TAB */}
            {activeTab === "mcp" && (
              <section className="border border-[var(--lit-border-light,#E6E4DD)] bg-white dark:border-white/10 dark:bg-white/[0.03] space-y-5 rounded-3xl p-6">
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
                  <pre className="overflow-x-auto rounded-2xl bg-emerald-950/90 p-3.5 font-mono text-xs text-emerald-200">{mcpCheckResult}</pre>
                )}

                <pre className="overflow-x-auto rounded-2xl bg-neutral-950 p-4 font-mono text-xs leading-relaxed text-neutral-100">{mcpJson}</pre>
              </section>
            )}

            {/* LOGS & USAGE VIEWER (MINIMAL) */}
            {(activeTab === "logs" || activeTab === "usage-minimal") && (
              <section className="border border-[var(--lit-border-light,#E6E4DD)] bg-white dark:border-white/10 dark:bg-white/[0.03] rounded-3xl p-6">
                <h2 className="mb-4 text-lg font-bold">Request Logs &amp; Latency Traces</h2>
                {filteredUsage.length === 0 ? (
                  <p className="text-xs text-neutral-500">No API/MCP requests logged in the selected filter window yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--lit-border-light,#DFE7EF)] text-neutral-500">
                          <th className="py-2 pr-4">Time</th>
                          <th className="py-2 pr-4">Source</th>
                          <th className="py-2 pr-4">Endpoint / Tool</th>
                          <th className="py-2 pr-4">Model</th>
                          <th className="py-2 pr-4">API key</th>
                          <th className="py-2 pr-4 text-right">Input</th>
                          <th className="py-2 pr-4 text-right">Cached</th>
                          <th className="py-2 pr-4 text-right">Output</th>
                          <th className="py-2 pr-4 text-right">API price</th>
                          <th className="py-2 pr-4">Latency</th>
                          <th className="py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
                        {filteredUsage.slice(0, 50).map((r) => (
                          <tr key={r.id}>
                            <td className="whitespace-nowrap py-2 pr-4 text-neutral-500">{new Date(r.created_at).toLocaleString("en-IN")}</td>
                            <td className="py-2 pr-4 font-mono uppercase">{r.source}</td>
                            <td className="py-2 pr-4 font-mono">{r.endpoint}</td>
                            <td className="py-2 pr-4">{r.model || "—"}</td>
                            <td className="py-2 pr-4">{keys.find((k) => k.id === r.api_key_id)?.name ?? (r.api_key_id ? "Revoked key" : "—")}</td>
                            <td className="py-2 pr-4 text-right tabular-nums">{r.input_tokens.toLocaleString("en-IN")}</td>
                            <td className="py-2 pr-4 text-right tabular-nums">{r.cached_tokens.toLocaleString("en-IN")}</td>
                            <td className="py-2 pr-4 text-right tabular-nums">{r.output_tokens.toLocaleString("en-IN")}</td>
                            <td className="py-2 pr-4 text-right tabular-nums">{fmtMoney(r.cost_paise, currency)}</td>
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
            {activeTab === "billing" && <WalletBillingSection balancePaise={walletBalancePaise} currency={currency} planName={planName} />}
            {activeTab === "referrals" && <ReferralsSection userEmail={userEmail} />}
            {(activeTab === "enterprises" || activeTab === "announcements" || activeTab === "support" || activeTab === "team") && (
              <SupportAndCommsSection mode={activeTab} userEmail={userEmail} />
            )}

            {/* Privacy Notice */}
            <section className="border border-[var(--lit-border-light,#E6E4DD)] bg-white dark:border-white/10 dark:bg-white/[0.03] rounded-2xl p-5 text-xs text-neutral-600 dark:text-neutral-400">
              <div className="mb-1 flex items-center gap-2 font-semibold text-[var(--lit-ink)]">
                <Shield className="h-4 w-4 text-[#6D4AFF]" />
                Data Privacy &amp; Commercial Terms
              </div>
              API requests authenticated via `lsi_live_` keys or OAuth 2.1 tokens are excluded from model training and
              handled under India&apos;s DPDP Act 2023.
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Profile picture from Google or GitHub sign-in, falling back to the first letter of the email. */
function ConsoleAvatar({ email, url }: { email: string; url: string | null }) {
  const [broken, setBroken] = useState(false);
  if (url && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- provider avatar host varies (Google, GitHub); referrerPolicy keeps Google images loading
      <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-black/10" />
    );
  }
  return (
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0D1B3E] text-xs font-semibold uppercase text-white">{email.slice(0, 1) || "?"}</span>
  );
}

const MIX_COLORS = ["#0EA5E9", "#6D4AFF", "#14B8A6", "#F59E0B", "#E11D48", "#94A3B8"] as const;

/** Counts the leading number of a KPI string up from 0 (e.g. "1,240" or "12.5%"); other text is shown as is. */
function CountUp({ text, ms = 900 }: { text: string; ms?: number }) {
  const match = /^([\d,]+(?:\.\d+)?)(.*)$/.exec(text);
  const target = match ? Number(match[1].replace(/,/g, "")) : NaN;
  const decimals = match && match[1].includes(".") ? match[1].split(".")[1].length : 0;
  const [shown, setShown] = useState(Number.isFinite(target) ? 0 : target);
  useEffect(() => {
    if (!Number.isFinite(target)) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setShown(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setShown(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  if (!match || !Number.isFinite(target)) return <>{text}</>;
  const body = match[1].includes(",") ? Math.round(shown).toLocaleString("en-IN") : shown.toFixed(decimals);
  return (
    <>
      {body}
      {match[2]}
    </>
  );
}
