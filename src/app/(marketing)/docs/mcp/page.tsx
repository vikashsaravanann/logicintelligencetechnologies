import type { Metadata } from "next";
import { DocsShell } from "../components/DocsShell";
import { McpConfigCopy } from "./McpConfigCopy";

export const metadata: Metadata = {
  title: "Universal MCP Server & OAuth 2.1 | Logic Intelligence Technologies",
  description:
    "Connect Claude, Cursor, Antigravity, VS Code, Windsurf, ChatGPT, and Codex via Streamable HTTP MCP (/api/mcp) with OAuth 2.1 PKCE.",
  alternates: { canonical: "/docs/mcp" },
};

const TOOLS = [
  ["logic_ask", "Inference across Logic Opus 0.1, Cadence 0.1 & Symphony 0.1 with optional live search"],
  ["logic_web_research", "Real-time lookup for India news, weather, AQI, FX, stocks, PIN/IFSC, Wikipedia & places"],
  ["logic_search_lit", "Hybrid search over verified Logic Intelligence Technologies services, products & INR/USD pricing"],
  ["logic_analyze_document", "Source-grounded extraction of amounts, IDs, deadlines & exam questions with line spans"],
  ["logic_list_models", "Check active model lineup and account plan quota"],
  ["logic_memory_read", "Read caller-scoped Personal Intelligence memories (strict user isolation)"],
  ["logic_memory_save", "Persist durable preferences and workflow instructions (auto-filters secrets)"],
] as const;

export default function McpDocsPage() {
  return (
    <DocsShell
      activeHref="/docs/mcp"
      eyebrow="Model Context Protocol · Streamable HTTP + OAuth 2.1"
      title="Universal Zero-Failure MCP Server"
      subtitle="Expose Logic Super Intelligence tools, verified company resources, and structured prompts to any MCP-compatible client."
    >
      <section className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-5 sm:grid-cols-2">
        <div>
          <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Streamable HTTP Endpoint</div>
          <code className="mt-1 block break-all font-mono text-xs text-sky-700 dark:text-sky-300">
            https://www.logicintelligencetechnologies.in/api/mcp
          </code>
        </div>
        <div>
          <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">OAuth 2.1 Discovery (RFC 9728 / 8414)</div>
          <code className="mt-1 block break-all font-mono text-xs text-sky-700 dark:text-sky-300">
            /.well-known/oauth-protected-resource
          </code>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[var(--lit-ink)]">Client Configuration Snippets</h2>
        <McpConfigCopy />
      </section>

      <section className="rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-5">
        <h2 className="mb-3 text-lg font-semibold text-[var(--lit-ink)]">Registered MCP Tools (7)</h2>
        <div className="space-y-2.5">
          {TOOLS.map(([name, desc]) => (
            <div key={name} className="flex flex-col gap-1 border-b border-[var(--lit-border,#DFE7EF)] pb-2.5 last:border-none last:pb-0 sm:flex-row sm:items-baseline sm:gap-4">
              <code className="w-52 shrink-0 font-mono text-xs font-semibold text-sky-700 dark:text-sky-300">{name}</code>
              <span className="text-xs text-neutral-600 dark:text-neutral-400">{desc}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-5">
        <h2 className="mb-2 text-sm font-semibold text-[var(--lit-ink)]">Verify Handshake with curl</h2>
        <pre className="overflow-x-auto rounded-xl bg-neutral-950 p-3.5 font-mono text-xs leading-relaxed text-neutral-100">
{`curl -X POST https://www.logicintelligencetechnologies.in/api/mcp \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -H "Authorization: Bearer lit_sk_your_api_key" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"curl","version":"1.0.0"}}}'`}
        </pre>
      </section>
    </DocsShell>
  );
}
