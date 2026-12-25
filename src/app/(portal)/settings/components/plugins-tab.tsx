"use client";

import { errorText } from "@/lib/ui/error-text";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, ClipboardCopy, ExternalLink, Plug, Plus, ShieldAlert, Sparkles, Trash2 } from "lucide-react";
import { PluginLogo } from "./plugin-logo";
import { CONNECTORS, PLUGIN_STATUS_LABEL } from "@/config/plugins";
import { LOGIC_SKILLS } from "@/config/logic-skills";
import { BetaRequestModal, type BetaModalTarget } from "@/components/shared/BetaRequestModal";
import { Panel, Row, Toggle, buttonClass, ghostButtonClass, inputClass } from "./settings-ui";
import { useOptionalSettingsStore } from "./settings-store";

type CustomMcpServer = {
  id: string;
  name: string;
  url: string;
  readOnly: boolean;
  confirmedAt: string;
};

const BUILTIN_CONNECTORS = [
  {
    id: "lit_universal_mcp",
    name: "Logic Universal MCP (/api/mcp)",
    hint: "Expose logic_ask, logic_search_lit, logic_analyze_document, and memory tools over OAuth 2.1.",
  },
  {
    id: "lit_web_research",
    name: "Live Verified Web Search",
    hint: "Real-time India news, weather, AQI, currency FX, NIFTY/stocks, PIN & IFSC lookups.",
  },
  {
    id: "lit_document_reader",
    name: "PDF, OCR & Document Parser",
    hint: "Extract tables, exam questions, and source-grounded citations from uploaded files.",
  },
];

const MCP_ENDPOINT = "https://www.logicintelligencetechnologies.in/api/mcp";

/**
 * Connectors & Plugins: live Universal MCP Hub + built-in runtime toggles + custom external MCP server manager
 * alongside upcoming Beta SaaS integrations.
 */
export function PluginsTab({ defaultEmail = "", defaultName = "" }: { defaultEmail?: string; defaultName?: string }) {
  const store = useOptionalSettingsStore();
  const [betaTarget, setBetaTarget] = useState<BetaModalTarget | null>(null);
  const [enabledBuiltins, setEnabledBuiltins] = useState<string[]>(
    () => store?.data.connectors.enabledBuiltins ?? ["lit_universal_mcp", "lit_web_research", "lit_document_reader"],
  );
  const [customServers, setCustomServers] = useState<CustomMcpServer[]>(
    () => store?.data.connectors.customMcpServers ?? [],
  );
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [readOnlyConfirmed, setReadOnlyConfirmed] = useState(true);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/logic/connectors", { cache: "no-store" });
    if (res.ok) {
      const j = (await res.json()) as {
        connectors: { enabledBuiltins: string[]; customMcpServers: CustomMcpServer[] };
      };
      setEnabledBuiltins(j.connectors.enabledBuiltins);
      setCustomServers(j.connectors.customMcpServers);
      store?.patchLocal((cur) => ({ ...cur, connectors: j.connectors }));
    }
  }, [store]);

  useEffect(() => {
    if (!store?.data.connectors) void load();
  }, [load, store?.data.connectors]);

  const toggleBuiltin = async (id: string, checked: boolean) => {
    const next = checked
      ? Array.from(new Set([...enabledBuiltins, id]))
      : enabledBuiltins.filter((x) => x !== id);
    setEnabledBuiltins(next);
    await fetch("/api/logic/connectors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabledBuiltins: next }),
    });
  };

  const addServer = async () => {
    setBusy(true);
    setErr(null);
    const res = await fetch("/api/logic/connectors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, url, readOnly: readOnlyConfirmed }),
    });
    const j = (await res.json().catch(() => ({}))) as {
      connectors?: { customMcpServers: CustomMcpServer[] };
      error?: string;
    };
    setBusy(false);
    if (!res.ok || !j.connectors) {
      setErr(j.error ?? "Could not add MCP server");
      return;
    }
    setCustomServers(j.connectors.customMcpServers);
    setName("");
    setUrl("");
  };

  const removeServer = async (id: string) => {
    setCustomServers((cur) => cur.filter((x) => x.id !== id));
    await fetch(`/api/logic/connectors?id=${encodeURIComponent(id)}`, { method: "DELETE" });
  };

  return (
    <div className="space-y-6">
      {/* Live Universal MCP Hub */}
      <Panel
        title="Universal MCP Server (Live)"
        description="Connect Claude Desktop, Cursor, Antigravity, Codex CLI, or custom agents cleanly via Streamable HTTP MCP + OAuth 2.1."
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <code className="max-w-full break-all font-mono text-[12px] text-[var(--lit-navy,#0B2545)]">
              {MCP_ENDPOINT}
            </code>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  void navigator.clipboard.writeText(MCP_ENDPOINT).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1600);
                  })
                }
                className={ghostButtonClass}
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <ClipboardCopy className="h-4 w-4" />}
                {copied ? "Copied" : "Copy URL"}
              </button>
              <Link href="/docs/mcp" target="_blank" className={ghostButtonClass}>
                Docs <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        }
      >
        {BUILTIN_CONNECTORS.map((c) => (
          <Row key={c.id} label={c.name} hint={c.hint}>
            <Toggle
              label={c.name}
              checked={enabledBuiltins.includes(c.id)}
              onChange={(v) => void toggleBuiltin(c.id, v)}
            />
          </Row>
        ))}
      </Panel>

      {/* External Custom MCP Servers */}
      <Panel
        title="External MCP Servers"
        description="Attach your own HTTPS MCP servers with read-only / confirmation safeguards."
      >
        <div className="space-y-3 px-5 py-4 sm:px-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input value={name} onChange={(e) => setName(e.target.value.slice(0, 60))} placeholder="Server name, e.g. Internal Docs MCP" className={inputClass} />
            <input value={url} onChange={(e) => setUrl(e.target.value.slice(0, 300))} placeholder="https://mcp.example.com/sse" className={inputClass} />
          </div>
          <label className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
            <input type="checkbox" checked={readOnlyConfirmed} onChange={(e) => setReadOnlyConfirmed(e.target.checked)} className="mt-0.5" />
            <span className="flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              Require read-only confirmation before external MCP write actions execute.
            </span>
          </label>
          {err ? <p className="text-[12.5px] text-red-600">{err}</p> : null}
          <button type="button" disabled={busy || !name.trim() || !url.trim()} onClick={() => void addServer()} className={buttonClass}>
            <Plus className="h-4 w-4" /> Add MCP Server
          </button>
        </div>

        {customServers.length > 0 ? (
          customServers.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--lit-border-light,#DFE7EF)] px-5 py-3.5 sm:px-6">
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-semibold text-[var(--lit-navy,#0B2545)]">
                  {s.name}
                  <span className="ml-2 rounded-full bg-[var(--lit-cloud,#F1F4F8)] px-2 py-0.5 text-[10.5px] font-semibold">
                    {s.readOnly ? "Read-only guarded" : "Standard"}
                  </span>
                </p>
                <p className="truncate font-mono text-[11.5px] text-[var(--lit-text-muted,#52677C)]">{s.url}</p>
              </div>
              <button type="button" onClick={() => void removeServer(s.id)} className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          ))
        ) : null}
      </Panel>

      <SkillsPanel />

      {/* App connectors: Beta and Upcoming (each card opens Request access) */}
      <div className="lit-plasma-banner relative overflow-hidden rounded-[26px] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() =>
                setBetaTarget({
                  slug: "connectors-plugins-suite",
                  name: "Connectors & Plugins (Beta)",
                  description: "Early access to app connectors: WhatsApp Business, Google Workspace, Microsoft 365, Slack, Notion, GitHub, Hugging Face and more.",
                  platform: "settings",
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11.5px] font-bold uppercase tracking-wider text-amber-800 ring-1 ring-amber-300/70 transition hover:scale-[1.02]"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              App Connectors · Beta · Upcoming · Request access
            </button>
            <h2 className="mt-2.5 text-[19px] sm:text-[21px] font-semibold tracking-tight text-[var(--lit-navy,#0B2545)]">
              App Connectors
            </h2>
          </div>
          <span className="hidden sm:grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sky-50 text-sky-600 ring-1 ring-sky-200/70">
            <Plug className="h-5 w-5" />
          </span>
        </div>
      </div>

      <ul className="grid gap-3.5 sm:grid-cols-2">
        {CONNECTORS.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() =>
                setBetaTarget({
                  slug: `connector-${c.id}`,
                  name: `${c.name} Connector`,
                  description: c.description,
                  platform: "connector",
                })
              }
              className="lit-plasma-card group flex w-full items-start gap-4 rounded-[22px] p-4 sm:p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <PluginLogo id={c.id} name={c.name} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[15px] font-semibold text-[var(--lit-navy,#0B2545)]">{c.name}</p>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ring-1 ${
                      c.status === "beta" ? "bg-amber-50 text-amber-800 ring-amber-300/60" : "bg-slate-50 text-slate-600 ring-slate-300/60"
                    }`}
                  >
                    {PLUGIN_STATUS_LABEL[c.status]}
                  </span>
                </div>
                <p className="mt-0.5 text-[11.5px] font-medium uppercase tracking-wider text-sky-700/80">{c.category}</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">{c.description}</p>
              </div>
            </button>
          </li>
        ))}
      </ul>

      <BetaRequestModal target={betaTarget} onClose={() => setBetaTarget(null)} defaultEmail={defaultEmail} defaultName={defaultName} />
    </div>
  );
}

/** Installable skills: each one is saved as a Custom Assistant the user can pick in chat. */
function SkillsPanel() {
  const [installed, setInstalled] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/logic/assistants", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { assistants: [] }))
      .then((j: { assistants?: { name: string }[] }) => setInstalled(new Set((j.assistants ?? []).map((a) => a.name))))
      .catch(() => undefined);
  }, []);

  async function install(id: string) {
    const skill = LOGIC_SKILLS.find((s) => s.id === id);
    if (!skill) return;
    setBusy(id);
    setNote(null);
    try {
      const res = await fetch("/api/logic/assistants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: skill.name, description: skill.description, instructions: skill.instructions, starter: skill.starter, default_model: skill.default_model }),
      });
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(j.error || "Could not install this skill.");
      setInstalled((cur) => new Set(cur).add(skill.name));
      setNote(`${skill.name} installed. Pick it from Custom Assistants in a new chat.`);
    } catch (e) {
      setNote(errorText(e, "Could not install this skill."));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Panel title="Skills" description="Ready-made expert modes for Logic Super Intelligence. Installing a skill adds it to your Custom Assistants.">
      {note ? <p role="status" className="mx-6 mt-4 rounded-xl bg-sky-50 px-4 py-2.5 text-[13px] text-sky-900 ring-1 ring-sky-200">{note}</p> : null}
      <ul className="grid grid-cols-1 gap-3 p-4 lg:grid-cols-2 sm:p-6">
        {LOGIC_SKILLS.map((s) => {
          const done = installed.has(s.name);
          return (
            <li key={s.id} className="flex items-start gap-3 rounded-2xl border border-[var(--lit-border-light,#E6E4DD)] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-200/70">
                <Sparkles className="h-4 w-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="min-w-0 text-[14px] font-semibold text-[var(--lit-navy,#0B2545)]">{s.name}</p>
                  <button
                    type="button"
                    disabled={done || busy === s.id}
                    onClick={() => void install(s.id)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold transition ${done ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-[#0D1B3E] text-white hover:bg-[#162C5B] disabled:opacity-60"}`}
                  >
                    {done ? "Installed" : busy === s.id ? "Installing…" : "Install"}
                  </button>
                </div>
                <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-sky-700/80">{s.category}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">{s.description}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
