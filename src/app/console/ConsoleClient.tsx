"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  Check,
  Copy,
  KeyRound,
  Plus,
  Shield,
  Terminal,
  Trash2,
  PlugZap,
  AlertTriangle,
} from "lucide-react";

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

export function ConsoleClient({
  userEmail,
  planId,
  planName,
  initialKeys,
  keyLimit,
  initialUsage,
  sessionPctUsed,
  weekPctUsed,
}: {
  userEmail: string;
  planId: string;
  planName: string;
  initialKeys: ConsoleKeyRecord[];
  keyLimit: number;
  initialUsage: ConsoleUsageRow[];
  sessionPctUsed: number;
  weekPctUsed: number;
}) {
  const [keys, setKeys] = useState<ConsoleKeyRecord[]>(initialKeys);
  const [usage] = useState<ConsoleUsageRow[]>(initialUsage);
  const [name, setName] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<string[]>(["messages", "mcp:read", "mcp:ask", "files"]);
  const [expiryDays, setExpiryDays] = useState<string>("never");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const totalCalls = usage.length;
  const totalTokens = usage.reduce((acc, r) => acc + (r.input_tokens || 0) + (r.output_tokens || 0), 0);
  const avgLatency = totalCalls ? Math.round(usage.reduce((acc, r) => acc + (r.latency_ms || 0), 0) / totalCalls) : 0;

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
    const res = await fetch(`/api/logic/api-keys?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setKeys((prev) => prev.filter((k) => k.id !== id));
    }
  }

  function copy(id: string, text: string) {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
  }

  function toggleScope(scopeId: string) {
    setSelectedScopes((prev) => {
      if (prev.includes(scopeId)) {
        return prev.length > 1 ? prev.filter((s) => s !== scopeId) : prev;
      }
      return [...prev, scopeId];
    });
  }

  const mcpJson = JSON.stringify(
    {
      mcpServers: {
        "logic-super-intelligence": {
          type: "http",
          url: "https://www.logicintelligencetechnologies.in/api/mcp",
          headers: {
            Authorization: `Bearer ${revealedKey ?? "lit_sk_your_api_key"}`,
          },
        },
      },
    },
    null,
    2,
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[var(--lit-border)] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs font-medium text-sky-600 dark:text-sky-400">
            <Terminal className="h-3.5 w-3.5" />
            <span>Logic Intelligence Technologies · Developer Platform</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--lit-ink)] sm:text-3xl">
            Developer Console
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Signed in as <span className="font-medium text-[var(--lit-ink)]">{userEmail}</span> · Active plan:{" "}
            <span className="inline-flex items-center rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
              {planName}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/docs"
            className="rounded-xl border border-[var(--lit-border)] px-3.5 py-2 text-xs font-medium text-[var(--lit-ink)] transition hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            Read Docs
          </Link>
          <Link
            href="/docs/mcp"
            className="rounded-xl border border-[var(--lit-border)] px-3.5 py-2 text-xs font-medium text-[var(--lit-ink)] transition hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            MCP Setup
          </Link>
          <Link
            href="/logic/plans"
            className="rounded-xl bg-[var(--lit-btn-solid-bg)] px-3.5 py-2 text-xs font-medium text-[var(--lit-btn-solid-fg)] transition hover:opacity-90"
          >
            {planId === "max" ? "Plan & Quota" : "Upgrade Plan"}
          </Link>
        </div>
      </div>

      {/* Telemetry KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--lit-border)] bg-[var(--lit-surface)] p-4">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Active API Keys</div>
          <div className="mt-1 text-2xl font-bold text-[var(--lit-ink)]">
            {keys.length} <span className="text-sm font-normal text-neutral-500">/ {keyLimit}</span>
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Plan allowance ({planName})</div>
        </div>
        <div className="rounded-2xl border border-[var(--lit-border)] bg-[var(--lit-surface)] p-4">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Recent API &amp; MCP Calls</div>
          <div className="mt-1 text-2xl font-bold text-[var(--lit-ink)]">{totalCalls}</div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Latest 100 developer events</div>
        </div>
        <div className="rounded-2xl border border-[var(--lit-border)] bg-[var(--lit-surface)] p-4">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Tracked Developer Tokens</div>
          <div className="mt-1 text-2xl font-bold text-[var(--lit-ink)]">{totalTokens.toLocaleString("en-IN")}</div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Avg latency: {avgLatency} ms</div>
        </div>
        <div className="rounded-2xl border border-[var(--lit-border)] bg-[var(--lit-surface)] p-4">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Shared Plan Quota</div>
          <div className="mt-1 text-sm font-semibold text-[var(--lit-ink)]">
            Session {sessionPctUsed}% · Week {weekPctUsed}%
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
            <div
              className="h-full rounded-full bg-sky-500 transition-all"
              style={{ width: `${Math.min(100, Math.max(weekPctUsed, 4))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Create Key + Quick Connect */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[var(--lit-border)] bg-[var(--lit-surface)] p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-sky-600 dark:text-sky-400" />
              <h2 className="text-lg font-semibold text-[var(--lit-ink)]">Create Scoped API Key</h2>
            </div>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {keys.length} of {keyLimit} keys used
            </span>
          </div>

          {revealedKey && (
            <div className="mb-5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <AlertTriangle className="h-4 w-4" />
                Copy this key now — for security, it will never be shown again.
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
                  className="w-full rounded-xl border border-[var(--lit-border)] bg-[var(--lit-field-bg)] px-3.5 py-2.5 text-sm text-[var(--lit-ink)] outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Expiration
                </label>
                <select
                  value={expiryDays}
                  onChange={(e) => setExpiryDays(e.target.value)}
                  className="w-full rounded-xl border border-[var(--lit-border)] bg-[var(--lit-field-bg)] px-3 py-2.5 text-sm text-[var(--lit-ink)] outline-none focus:border-sky-500"
                >
                  <option value="never">No expiration</option>
                  <option value="30">30 days</option>
                  <option value="90">90 days</option>
                  <option value="180">180 days</option>
                  <option value="365">365 days</option>
                </select>
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">Scopes</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ALL_SCOPES.map((s) => (
                  <label
                    key={s.id}
                    className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--lit-border)] px-3 py-2 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={selectedScopes.includes(s.id)}
                      onChange={() => toggleScope(s.id)}
                      className="h-3.5 w-3.5 accent-sky-600"
                    />
                    <span className="font-mono text-[11px] font-semibold text-sky-700 dark:text-sky-300">{s.id}</span>
                    <span className="truncate text-neutral-600 dark:text-neutral-400">{s.label.split("(")[0]}</span>
                  </label>
                ))}
              </div>
            </div>

            {error && (
              <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={creating || keys.length >= keyLimit}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--lit-btn-solid-bg)] px-4 py-2.5 text-sm font-medium text-[var(--lit-btn-solid-fg)] transition hover:opacity-90 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {creating ? "Creating..." : "Create API Key"}
            </button>
          </form>

          {/* Existing keys table */}
          <div className="mt-6 space-y-2.5">
            {keys.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--lit-border)] p-4 text-center text-xs text-neutral-500 dark:text-neutral-400">
                No active keys yet. Create your first API key above or run <code className="font-mono">logic login</code> for OAuth 2.1.
              </p>
            ) : (
              keys.map((k) => (
                <div
                  key={k.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--lit-border)] bg-[var(--lit-field-bg)] p-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--lit-ink)]">{k.name}</span>
                      <code className="rounded bg-neutral-200/70 px-2 py-0.5 font-mono text-[11px] text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200">
                        {k.prefix}…{k.last4}
                      </code>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                      <span>Requests: {k.requests}</span>
                      <span>
                        Scopes: {(k.scopes?.length ? k.scopes : ["messages", "mcp"]).join(", ")}
                      </span>
                      {k.expires_at && (
                        <span>Expires: {new Date(k.expires_at).toLocaleDateString("en-IN")}</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => revokeKey(k.id)}
                    className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-red-500/30 px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-500/10 dark:text-red-400 sm:self-center"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Revoke
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Quick-Connect MCP + CLI */}
        <section className="space-y-4 rounded-2xl border border-[var(--lit-border)] bg-[var(--lit-surface)] p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <PlugZap className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <h2 className="text-lg font-semibold text-[var(--lit-ink)]">MCP &amp; CLI Quick Connect</h2>
          </div>
          <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            Connect Claude Desktop, Cursor, Antigravity, Codex, VS Code, or Windsurf directly to Logic Super Intelligence via Streamable HTTP MCP or OAuth 2.1.
          </p>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs font-medium text-neutral-600 dark:text-neutral-400">
              <span>Universal Remote MCP Endpoint</span>
              <button
                type="button"
                onClick={() => copy("mcp-url", "https://www.logicintelligencetechnologies.in/api/mcp")}
                className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400"
              >
                {copiedId === "mcp-url" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedId === "mcp-url" ? "Copied" : "Copy URL"}
              </button>
            </div>
            <code className="block overflow-x-auto rounded-xl border border-[var(--lit-border)] bg-[var(--lit-field-bg)] px-3 py-2 font-mono text-xs text-[var(--lit-ink)]">
              https://www.logicintelligencetechnologies.in/api/mcp
            </code>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs font-medium text-neutral-600 dark:text-neutral-400">
              <span>JSON Config Snippet</span>
              <button
                type="button"
                onClick={() => copy("mcp-json", mcpJson)}
                className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400"
              >
                {copiedId === "mcp-json" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedId === "mcp-json" ? "Copied" : "Copy JSON"}
              </button>
            </div>
            <pre className="max-h-56 overflow-auto rounded-xl bg-neutral-950 p-3 font-mono text-[11px] leading-relaxed text-neutral-100">
              {mcpJson}
            </pre>
          </div>

          <div className="rounded-xl border border-[var(--lit-border)] bg-[var(--lit-field-bg)] p-3.5 text-xs">
            <div className="mb-1 font-semibold text-[var(--lit-ink)]">Install Logic CLI &amp; Authenticate</div>
            <code className="block font-mono text-[11px] text-sky-700 dark:text-sky-300">
              npx @logic-intelligence/cli login
            </code>
          </div>
        </section>
      </div>

      {/* Recent API/MCP Log Table */}
      <section className="rounded-2xl border border-[var(--lit-border)] bg-[var(--lit-surface)] p-6">
        <div className="mb-4 flex items-center gap-2">
          <Activity className="h-5 w-5 text-sky-600 dark:text-sky-400" />
          <h2 className="text-lg font-semibold text-[var(--lit-ink)]">Recent Developer Request Telemetry</h2>
        </div>
        {usage.length === 0 ? (
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            No API or MCP calls logged yet. Send your first request to <code className="font-mono">/api/v1/messages</code> or{" "}
            <code className="font-mono">/api/mcp</code> to inspect latency and token usage here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--lit-border)] text-neutral-500 dark:text-neutral-400">
                  <th className="py-2 pr-4 font-medium">Time</th>
                  <th className="py-2 pr-4 font-medium">Source</th>
                  <th className="py-2 pr-4 font-medium">Endpoint</th>
                  <th className="py-2 pr-4 font-medium">Model</th>
                  <th className="py-2 pr-4 font-medium">Tokens</th>
                  <th className="py-2 pr-4 font-medium">Latency</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--lit-border)]">
                {usage.slice(0, 20).map((row) => (
                  <tr key={row.id}>
                    <td className="whitespace-nowrap py-2 pr-4 text-neutral-500 dark:text-neutral-400">
                      {new Date(row.created_at).toLocaleString("en-IN")}
                    </td>
                    <td className="py-2 pr-4 font-mono uppercase">{row.source}</td>
                    <td className="py-2 pr-4 font-mono">{row.endpoint}</td>
                    <td className="py-2 pr-4">{row.model || "—"}</td>
                    <td className="py-2 pr-4">{row.input_tokens + row.output_tokens}</td>
                    <td className="py-2 pr-4">{row.latency_ms} ms</td>
                    <td className="py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                          row.status_code < 400
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-red-500/15 text-red-700 dark:text-red-300"
                        }`}
                      >
                        {row.status_code}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Honest Data Handling & Terms Box */}
      <section className="rounded-2xl border border-[var(--lit-border)] bg-[var(--lit-surface)] p-5 text-xs text-neutral-600 dark:text-neutral-400">
        <div className="mb-1.5 flex items-center gap-2 font-semibold text-[var(--lit-ink)]">
          <Shield className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          Data Privacy &amp; Commercial API Terms
        </div>
        <p className="leading-relaxed">
          API and MCP prompts sent via <code className="font-mono">lit_sk_</code> keys or OAuth tokens are never used to train models and follow India&apos;s DPDP Act 2023. Quotas follow your active Logic Super Intelligence plan (Plus, Pro, Max, or Enterprise). See{" "}
          <Link href="/terms" className="underline">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
