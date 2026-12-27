import type { Metadata } from "next";
import { LandscapeConnectStage } from "@/components/animations/LandscapeConnectStage";
import { DocsShell } from "../components/DocsShell";
import { McpConfigCopy } from "./McpConfigCopy";
import { oneLineText } from "@/lib/brand-name";

export const metadata: Metadata = {
  title: "Universal MCP Server & OAuth 2.1 | LIT",
  description:
    "Connect Claude, Cursor, Antigravity, VS Code, Windsurf, ChatGPT, and Codex via Streamable HTTP MCP (/api/mcp) with OAuth 2.1 PKCE.",
  alternates: { canonical: "/docs/mcp" },
};

const TOOLS = [
  ["logic_ask", "Inference across Logic Swift, Core, Prism, Forge and Apex with optional live search"],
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
      <section aria-label="Live MCP Connect Stage">
        <LandscapeConnectStage
          mode="mcp"
          clientName="Claude · Cursor · Antigravity · VS Code"
          state="connected"
          subtitle="Streamable HTTP endpoint with OAuth 2.1 PKCE S256 & 7 verified tools"
          badges={["mcp:read", "mcp:ask", "logic_web_research", "logic_analyze_document"]}
        />
      </section>

      <section className="glass-panel grid grid-cols-1 gap-4 rounded-[28px] p-6 sm:grid-cols-3">
        <div>
          <div className="text-xs font-semibold text-gl-muted">Logic SI Streamable HTTP</div>
          <code className="mt-1 block break-all font-mono text-xs font-semibold text-gl-navy">
            https://www.logicintelligencetechnologies.in/api/mcp
          </code>
        </div>
        <div>
          <div className="text-xs font-semibold text-gl-muted">OAuth 2.1 Discovery (RFC 9728 / 8414)</div>
          <code className="mt-1 block break-all font-mono text-xs font-semibold text-gl-purple-accent">
            /.well-known/oauth-protected-resource
          </code>
        </div>
        <div>
          <div className="text-xs font-semibold text-gl-muted">Cashfree Official Remote MCP</div>
          <code className="mt-1 block break-all font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            https://mcp.cashfree.com/mcp
          </code>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-gl-ink">Client Configuration Snippets</h2>
        <McpConfigCopy />
      </section>

      <section className="glass-panel rounded-[28px] p-6">
        <h2 className="mb-3 text-lg font-bold text-gl-ink">Registered MCP Tools (7)</h2>
        <div className="space-y-2.5">
          {TOOLS.map(([name, desc]) => (
            <div key={name} className="flex flex-col gap-1 border-b border-[var(--color-gl-line,#DFE7EF)] pb-2.5 last:border-none last:pb-0 sm:flex-row sm:items-baseline sm:gap-4">
              <code className="w-52 shrink-0 font-mono text-xs font-semibold text-gl-navy">{name}</code>
              <span className="text-xs text-gl-ink-soft">{oneLineText(desc)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="glass-panel rounded-[28px] p-6">
        <h2 className="mb-2 text-sm font-bold text-gl-ink">Verify Handshake with curl</h2>
        <pre className="max-w-full overflow-x-auto rounded-2xl bg-neutral-950 p-3.5 font-mono text-xs leading-relaxed text-neutral-100">
{`curl -X POST https://www.logicintelligencetechnologies.in/api/mcp \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -H "Authorization: Bearer lsi_live_your_api_key" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"curl","version":"1.0.0"}}}'`}
        </pre>
      </section>
    </DocsShell>
  );
}
