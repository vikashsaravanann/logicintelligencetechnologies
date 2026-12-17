import type { Metadata } from "next";
import Link from "next/link";
import { Shield, Terminal } from "lucide-react";
import { CliAuthorizationAnimation, CliLoginAnimation } from "@/components/animations/CliAuthAnimations";
import { McpConnectAnimation } from "@/components/animations/McpConnectAnimation";
import { DocsShell } from "../components/DocsShell";

export const metadata: Metadata = {
  title: "Logic CLI (`logic`) Reference | Logic Intelligence Technologies",
  description:
    "Install Logic CLI, explore 35+ interactive slash commands, configure allow/ask/deny harness permissions, and author Progressive Disclosure SKILL.md modules.",
  alternates: { canonical: "/docs/cli" },
};

const COMMAND_GROUPS = [
  {
    name: "Session & Context Control",
    cmds: ["/help", "/clear", "/compact", "/context", "/copy", "/rename", "/title", "/fork", "/rewind", "/exit", "/quit"],
  },
  {
    name: "Reasoning & Model Routing",
    cmds: ["/model <opus|cadence|symphony>", "/thinking <on|off>", "/effort <low|medium|high>", "/plan"],
  },
  {
    name: "MCP, Skills & Harness Safety",
    cmds: ["/mcp", "/skills", "/skills load <slug>", "/plugins", "/hooks", "/agents", "/permissions <default|plan|strict>"],
  },
  {
    name: "Codebase, Git & Account",
    cmds: ["/code-search <pattern>", "/diff", "/review", "/security", "/task <desc>", "/loop <1..3> <prompt>", "/login", "/logout", "/usage", "/changelog"],
  },
] as const;

export default function CliDocsPage() {
  return (
    <DocsShell
      activeHref="/docs/cli"
      eyebrow="Documentation · Terminal Agent"
      title="Logic CLI (`logic`) Reference"
      subtitle="Run interactive multi-turn sessions, headless CI prompts (`logic -p`), local stdio MCP bridges, and Progressive Disclosure SKILL.md workflows safely inside your terminal."
    >
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2" aria-label="CLI Login and Authorization Flows">
        <CliLoginAnimation />
        <CliAuthorizationAnimation />
      </section>

      <section aria-label="CLI Local MCP Bridge Connection">
        <McpConnectAnimation clientName="logic mcp serve" compact />
      </section>

      <section className="glass-panel rounded-[28px] p-6 sm:p-8">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="h-5 w-5 text-gl-navy" />
            <h2 className="text-lg font-bold text-gl-ink">Install &amp; Authenticate</h2>
          </div>
          <Link href="/downloads" className="text-xs font-semibold text-gl-accent underline">
            Open Downloads Hub →
          </Link>
        </div>
        <pre className="max-w-full overflow-x-auto rounded-2xl bg-neutral-950 p-4 font-mono text-xs leading-relaxed text-neutral-100">
{`curl -fsSL https://www.logicintelligencetechnologies.in/install.sh | bash
# Windows PowerShell:
irm https://www.logicintelligencetechnologies.in/install.ps1 | iex
# or direct npm tarball install (zero E404):
npm install -g https://www.logicintelligencetechnologies.in/downloads/logic-cli.tgz

logic login                # OAuth 2.1 PKCE browser sign-in
logic                      # Interactive agent shell w/ first-run reveal
logic -p "Review src/api"  # Non-interactive CI / pipe mode
logic mcp serve            # Pure JSON-RPC stdio MCP bridge`}
        </pre>
      </section>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {COMMAND_GROUPS.map((grp) => (
          <section key={grp.name} className="glass-panel rounded-[28px] p-6">
            <h2 className="text-sm font-bold text-gl-ink">{grp.name}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {grp.cmds.map((c) => (
                <code
                  key={c}
                  className="surface rounded-xl px-2.5 py-1 font-mono text-[11px] font-medium text-gl-navy"
                >
                  {c}
                </code>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2" aria-label="CLI Login and Authorization Flows">
        <CliLoginAnimation />
        <CliAuthorizationAnimation />
      </section>

      <section aria-label="CLI Local MCP Bridge Connection">
        <McpConnectAnimation clientName="logic mcp serve" compact />
      </section>

      <section className="glass-panel rounded-[28px] p-6 sm:p-8">
        <div className="mb-2 flex items-center gap-2">
          <Shield className="h-5 w-5 text-gl-purple-accent" />
          <h2 className="text-lg font-bold text-gl-ink">Safety Harness (`allow / ask / deny`) &amp; Progressive Skills</h2>
        </div>
        <p className="text-xs leading-relaxed text-gl-ink-soft">
          Destructive commands (`rm -rf /`, `~/.ssh`, `.env*` secret access, remote pipe-to-shell) are unconditionally denied. History rewrites (`git push --force`, `git reset --hard`) and database migrations pause for interactive confirmation (`ask`), while 13 bundled `SKILL.md` skills load metadata summaries first and hydrate full instructions only on explicit activation.
        </p>
      </section>
    </DocsShell>
  );
}
