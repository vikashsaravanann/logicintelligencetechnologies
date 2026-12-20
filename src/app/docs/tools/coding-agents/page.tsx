import type { Metadata } from "next";
import Link from "next/link";
import { DocsShell } from "@/app/docs/components/DocsShell";

export const metadata: Metadata = {
  alternates: { canonical: "/docs/tools/coding-agents" },
  title: "Coding Agents & IDE Tools | Developer Docs | Logic Intelligence Technologies",
  description: "Connect Logic CLI, VS Code, Cursor, Cline, Continue, and Universal MCP to https://api.logicintelligencetechnologies.in/v1.",
};

export default function CodingAgentsDocsPage() {
  return (
    <DocsShell
      eyebrow="Coding Agents & IDE Tools"
      title="Connect IDE & Terminal Agents"
      subtitle="Use Logic CLI, Universal MCP, Cursor, VS Code, Cline, or Continue with your scoped lsi_live_ API key."
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-slate-100">
{`curl -fsSL https://www.logicintelligencetechnologies.in/install.sh | bash
logic login
logic mcp serve`}
        </div>
        <div className="flex flex-wrap gap-3 text-xs font-semibold">
          <Link href="/docs/cli" className="rounded-full bg-[#0D1B3E] px-4 py-2 text-white">Logic CLI Guide</Link>
          <Link href="/docs/mcp" className="rounded-full border border-slate-300 px-4 py-2 text-[#0D1B3E]">Universal MCP</Link>
        </div>
      </div>
    </DocsShell>
  );
}
