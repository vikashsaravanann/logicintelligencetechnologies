"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

const CLIENT_CONFIGS = [
  {
    id: "claude-desktop",
    name: "Claude Desktop / Web Connectors",
    subtitle: "Remote OAuth 2.1 (Recommended) or Bearer API key",
    snippet: `{
  "mcpServers": {
    "logic-super-intelligence": {
      "command": "npx",
      "args": ["-y", "@logic-intelligence/mcp"],
      "env": {
        "LOGIC_API_KEY": "lit_sk_your_api_key"
      }
    }
  }
}`,
  },
  {
    id: "claude-code",
    name: "Claude Code CLI",
    subtitle: "Register remote Streamable HTTP MCP directly",
    snippet: `claude mcp add --transport http logic-super-intelligence https://www.logicintelligencetechnologies.in/api/mcp \\
  --header "Authorization: Bearer lit_sk_your_api_key"`,
  },
  {
    id: "cursor",
    name: "Cursor / Antigravity / Windsurf",
    subtitle: "Drop into ~/.cursor/mcp.json or IDE MCP settings",
    snippet: `{
  "mcpServers": {
    "logic-super-intelligence": {
      "url": "https://www.logicintelligencetechnologies.in/api/mcp",
      "headers": {
        "Authorization": "Bearer lit_sk_your_api_key"
      }
    }
  }
}`,
  },
  {
    id: "vscode",
    name: "VS Code (.vscode/mcp.json)",
    subtitle: "Workspace-scoped HTTP MCP server",
    snippet: `{
  "servers": {
    "logic-super-intelligence": {
      "type": "http",
      "url": "https://www.logicintelligencetechnologies.in/api/mcp",
      "headers": {
        "Authorization": "Bearer \${input:logicApiKey}"
      }
    }
  }
}`,
  },
  {
    id: "codex",
    name: "Codex CLI (~/.codex/config.toml)",
    subtitle: "Remote HTTP MCP or local stdio bridge",
    snippet: `[mcp_servers.logic_super_intelligence]
url = "https://www.logicintelligencetechnologies.in/api/mcp"
bearer_token_env_var = "LOGIC_API_KEY"`,
  },
] as const;

export function McpConfigCopy() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function copy(id: string, text: string) {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1500);
  }

  return (
    <div className="space-y-4">
      {CLIENT_CONFIGS.map((cfg) => (
        <div
          key={cfg.id}
          className="rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-5"
        >
          <div className="mb-2 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--lit-ink)]">{cfg.name}</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">{cfg.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => copy(cfg.id, cfg.snippet)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--lit-border,#DFE7EF)] px-2.5 py-1 text-[11px] font-medium text-sky-600 dark:text-sky-400"
            >
              {copiedId === cfg.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedId === cfg.id ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-neutral-950 p-3.5 font-mono text-xs leading-relaxed text-neutral-100">
            {cfg.snippet}
          </pre>
        </div>
      ))}
    </div>
  );
}
