"use client";

import { useState } from "react";
import { Activity, Check, Copy, Cpu, Key, ShieldCheck, Terminal } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";

type Language = "curl" | "typescript" | "python";
type Endpoint = {
  id: string;
  name: string;
  method: "GET" | "POST";
  path: string;
  description: string;
  icon: LucideIcon;
  examples: Record<Language, string>;
  response: string;
  parameters: { name: string; type: string; required: boolean; description: string }[];
};

const API_BASE = "https://api.logicintelligencetechnologies.in/v1";

const ENDPOINTS: Endpoint[] = [
  {
    id: "chat-completions",
    name: "Chat completions",
    method: "POST",
    path: "/v1/chat/completions",
    description:
      "OpenAI-style text and image chat with optional SSE streaming and automatic or forced live web search. Usage is counted against the API key owner's Logic plan.",
    icon: Terminal,
    examples: {
      curl: `curl -X POST ${API_BASE}/chat/completions \\
  -H "Authorization: Bearer $LSI_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "logic-opus-0.1",
    "messages": [
      { "role": "user", "content": "Explain how solar panels work." }
    ],
    "stream": false
  }'`,
      typescript: `const response = await fetch("${API_BASE}/chat/completions", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.LSI_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "logic-opus-0.1",
    messages: [{ role: "user", content: "Explain how solar panels work." }],
    stream: false,
  }),
});

if (!response.ok) throw new Error(\`API request failed: \${response.status}\`);
const completion = await response.json();
console.log(completion.choices[0].message.content);`,
      python: `import json
import os
from urllib.request import Request, urlopen

request = Request(
    "${API_BASE}/chat/completions",
    data=json.dumps({
        "model": "logic-opus-0.1",
        "messages": [{"role": "user", "content": "Explain how solar panels work."}],
        "stream": False,
    }).encode(),
    headers={
        "Authorization": f"Bearer {os.environ['LSI_API_KEY']}",
        "Content-Type": "application/json",
    },
    method="POST",
)

with urlopen(request, timeout=60) as response:
    completion = json.load(response)
print(completion["choices"][0]["message"]["content"])`,
    },
    response: `{
  "id": "chatcmpl-...",
  "object": "chat.completion",
  "created": 1797600000,
  "model": "logic-opus-0.1",
  "choices": [
    {
      "index": 0,
      "message": { "role": "assistant", "content": "Solar panels convert sunlight into electricity..." },
      "finish_reason": "stop"
    }
  ],
  "usage": { "total_tokens": 42 },
  "logic": { "web_search": false, "sources": [], "files": [] }
}`,
    parameters: [
      { name: "model", type: "string", required: true, description: "logic-opus-0.1, logic-cadence-0.1, or logic-symphony-0.1." },
      { name: "messages", type: "Message[]", required: true, description: "Messages with system, user, or assistant roles; the final message must be from the user." },
      { name: "stream", type: "boolean", required: false, description: "Stream the reply as server-sent events. Defaults to false." },
      { name: "web_search", type: "boolean", required: false, description: "Force live search with true, disable with false, or omit for automatic detection." },
      { name: "max_tokens", type: "integer", required: false, description: "Maximum output tokens, from 16 to 8192." },
    ],
  },
  {
    id: "models",
    name: "List models",
    method: "GET",
    path: "/v1/models",
    description: "List the active Logic model catalog and the capabilities exposed by this API.",
    icon: Cpu,
    examples: {
      curl: `curl ${API_BASE}/models`,
      typescript: `const response = await fetch("${API_BASE}/models");
if (!response.ok) throw new Error(\`API request failed: \${response.status}\`);

const catalog = await response.json();
console.log(catalog.data.map((model: { id: string }) => model.id));`,
      python: `import json
from urllib.request import urlopen

with urlopen("${API_BASE}/models", timeout=15) as response:
    catalog = json.load(response)

print([model["id"] for model in catalog["data"]])`,
    },
    response: `{
  "object": "list",
  "data": [
    {
      "id": "logic-opus-0.1",
      "slug": "opus",
      "display_name": "Logic Opus 0.1",
      "object": "model",
      "owned_by": "logic-intelligence-technologies",
      "min_plan": "included",
      "description": "Fast, clear answers for everyday questions",
      "capabilities": {
        "streaming": true,
        "vision": true,
        "web_search": true,
        "structured_tools": false,
        "mcp": false,
        "max_output_tokens": 8192
      }
    },
    {
      "id": "logic-cadence-0.1",
      "slug": "cadence",
      "display_name": "Logic Cadence 0.1",
      "object": "model",
      "owned_by": "logic-intelligence-technologies",
      "min_plan": "included",
      "description": "Stronger reasoning, writing and Tamil / Tanglish",
      "capabilities": {
        "streaming": true,
        "vision": true,
        "web_search": true,
        "structured_tools": false,
        "mcp": false,
        "max_output_tokens": 8192
      }
    },
    {
      "id": "logic-symphony-0.1",
      "slug": "symphony",
      "display_name": "Logic Symphony 0.1",
      "object": "model",
      "owned_by": "logic-intelligence-technologies",
      "min_plan": "included",
      "description": "Deep research, coding and long documents",
      "capabilities": {
        "streaming": true,
        "vision": true,
        "web_search": true,
        "structured_tools": false,
        "mcp": false,
        "max_output_tokens": 8192
      }
    }
  ]
}`,
    parameters: [],
  },
];

export default function ApiDocsInteractive() {
  const [selectedId, setSelectedId] = useState("chat-completions");
  const [language, setLanguage] = useState<Language>("curl");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const selected = ENDPOINTS.find((endpoint) => endpoint.id === selectedId) ?? ENDPOINTS[0];
  const Icon = selected.icon;

  async function copyExample() {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(selected.examples[language]);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError("Clipboard access failed. Select the code and copy it manually.");
    }
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Activity, label: "Transport", value: "HTTP + JSON", detail: "SSE streaming for chat" },
          { icon: Cpu, label: "Models", value: "3 Logic models", detail: "Opus, Cadence, Symphony" },
          { icon: Key, label: "Authentication", value: "Bearer API key", detail: "SHA-256 hashed at rest" },
          { icon: ShieldCheck, label: "Usage", value: "Plan quota", detail: "Account limits apply" },
        ].map((item) => {
          const CardIcon = item.icon;
          return (
            <div key={item.label} className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--lit-text-muted,#52677C)]">
                <CardIcon className="h-4 w-4 text-[#1565C0]" aria-hidden="true" />
                {item.label}
              </div>
              <p className="mt-2 font-semibold text-[var(--lit-navy,#0B2545)]">{item.value}</p>
              <p className="mt-1 text-xs text-[var(--lit-text-muted,#52677C)]">{item.detail}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <aside className="space-y-5 lg:col-span-5">
          <section className="space-y-3 rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-[var(--lit-border-light,#DFE7EF)] pb-3">
              <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--lit-navy,#0B2545)]">API endpoints</h2>
              <span className="font-mono text-xs font-semibold text-[#00796B]">v1</span>
            </div>
            {ENDPOINTS.map((endpoint) => {
              const EndpointIcon = endpoint.icon;
              const active = selectedId === endpoint.id;
              return (
                <button
                  key={endpoint.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(endpoint.id)}
                  className={`flex w-full min-w-0 items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? "border-[#BBDEFB] bg-[#E7F3FF]"
                      : "border-transparent hover:border-[var(--lit-border-light,#DFE7EF)] hover:bg-[var(--lit-cloud,#F7F9FC)]"
                  }`}
                >
                  <EndpointIcon className="mt-1 h-4 w-4 shrink-0 text-[#1565C0]" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{endpoint.name}</span>
                      <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold">{endpoint.method}</span>
                    </span>
                    <code className="mt-1 block break-all text-[11px] text-[var(--lit-text-muted,#52677C)]">{endpoint.path}</code>
                  </span>
                </button>
              );
            })}
          </section>

          <section className="space-y-3 rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Key className="h-4 w-4 text-[#1565C0]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[var(--lit-navy,#0B2545)]">Authentication and account limits</h2>
            </div>
            <p className="text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)]">
              Use a key created in the Logic Console. New keys begin with <code>lsi_live_</code>; existing <code>lit_sk_</code> keys remain supported. Keys are shown once and stored as SHA-256 hashes.
            </p>
            <Link href="/console" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#1565C0] underline">
              Manage API keys in the Logic Console
            </Link>
          </section>
        </aside>

        <section className="min-w-0 space-y-5 lg:col-span-7">
          <div className="rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#E7F3FF] px-2.5 py-1 font-mono text-xs font-bold text-[#1565C0]">{selected.method}</span>
              <code className="min-w-0 break-all text-xs text-[var(--lit-navy,#0B2545)]">{selected.path}</code>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Icon className="h-4 w-4 text-[#1565C0]" aria-hidden="true" />
              <h2 className="font-semibold text-[var(--lit-navy,#0B2545)]">{selected.name}</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)]">{selected.description}</p>
            {selected.parameters.length > 0 && (
              <div className="mt-5 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--lit-navy,#0B2545)]">Request parameters</h3>
                {selected.parameters.map((parameter) => (
                  <div key={parameter.name} className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="font-semibold">{parameter.name}</code>
                      <span className="text-xs text-[var(--lit-text-muted,#52677C)]">{parameter.type}</span>
                      <span className="ml-auto text-[10px] font-semibold uppercase text-[var(--lit-text-muted,#52677C)]">
                        {parameter.required ? "Required" : "Optional"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--lit-text-muted,#52677C)]">{parameter.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="overflow-hidden rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lit-border-light,#DFE7EF)] p-4">
              <div className="flex flex-wrap gap-1" role="tablist" aria-label="Code example language">
                {(["curl", "typescript", "python"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={language === value}
                    onClick={() => setLanguage(value)}
                    className={`min-h-10 rounded-lg px-3 text-xs font-semibold capitalize ${
                      language === value ? "bg-[#0B2545] text-white" : "text-[var(--lit-text-muted,#52677C)] hover:bg-[var(--lit-cloud,#F7F9FC)]"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void copyExample()}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--lit-border-light,#DFE7EF)] px-3 text-xs font-semibold"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="max-h-[440px] overflow-auto bg-[#0B1220] p-4 text-xs leading-relaxed text-slate-100 sm:p-5">
              <code>{selected.examples[language]}</code>
            </pre>
            {copyError && <p role="status" className="px-4 py-3 text-xs text-red-700">{copyError}</p>}
          </div>

          <div className="overflow-hidden rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white">
            <h2 className="border-b border-[var(--lit-border-light,#DFE7EF)] px-5 py-4 text-sm font-bold text-[var(--lit-navy,#0B2545)]">
              Example response
            </h2>
            <pre className="max-h-[400px] overflow-auto bg-[var(--lit-cloud,#F7F9FC)] p-4 text-xs leading-relaxed text-[var(--lit-navy,#0B2545)] sm:p-5">
              <code>{selected.response}</code>
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
