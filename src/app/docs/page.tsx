import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Brain, Code2, Cpu, Download, KeyRound, PlugZap, Terminal } from "lucide-react";
import { DocsShell } from "./components/DocsShell";

export const metadata: Metadata = {
  title: "Developer Platform & Documentation | Logic Intelligence Technologies",
  description:
    "Build with Logic Super Intelligence using Universal MCP (OAuth 2.1 + Streamable HTTP), Logic CLI, TypeScript & Python SDKs, and REST /api/v1 endpoints.",
  alternates: { canonical: "/docs" },
  openGraph: {
    type: "website",
    title: "Developer Platform & Documentation | Logic Intelligence Technologies",
    description: "Build with Universal MCP, Logic CLI, SDKs & REST APIs.",
    images: [{ url: "/og/docs.jpg", width: 1200, height: 630, alt: "Logic Developer Documentation" }],
  },
  twitter: { card: "summary_large_image", images: ["/og/docs.jpg"] },
};

const CARDS = [
  {
    href: "/docs/concepts",
    title: "Core Concepts",
    description: "From a single neuron to an AI agent: networks, training, transformers, LLMs, retrieval, tools and how LIT trains its own Logic models.",
    icon: Brain,
    tone: "bg-gl-blue-light text-gl-blue-accent",
  },
  {
    href: "/docs/quickstart",
    title: "Developer Quickstart",
    description:
      "Authenticate in under 60 seconds via OAuth 2.1 (`logic login`) or scoped `lsi_live_` keys and send your first API call.",
    icon: Terminal,
    tone: "bg-gl-blue-light text-gl-blue-accent",
  },
  {
    href: "/docs/mcp",
    title: "Universal MCP Server",
    description:
      "Zero-failure Streamable HTTP `/api/mcp` with 7 tools, 5 resources, and 5 prompts for Claude, Cursor, Antigravity, VS Code & Codex.",
    icon: PlugZap,
    tone: "bg-gl-purple-light text-gl-purple-accent",
  },
  {
    href: "/docs/auth",
    title: "Authentication & API Keys",
    description:
      "OAuth 2.1 PKCE discovery (`/.well-known/*`), SHA-256 scoped `lsi_live_` keys, key rotation, and RBAC permission scopes.",
    icon: KeyRound,
    tone: "bg-gl-pink-light text-gl-pink-accent",
  },
  {
    href: "/docs/api",
    title: "REST API Reference (/v1)",
    description:
      "Complete request/response schemas for `/api/v1/messages`, `/chat`, `/models`, `/files`, and `/sessions`.",
    icon: Code2,
    tone: "bg-gl-gold-light text-gl-gold-accent",
  },
  {
    href: "/docs/cookbook",
    title: "Production Cookbook",
    description:
      "Eight copy-paste recipes covering Tool Calling, Hybrid RRF RAG, Vision PDF extraction, Context Compaction & MCP.",
    icon: Cpu,
    tone: "bg-gl-blue-light text-gl-blue-accent",
  },
  {
    href: "/docs/cli",
    title: "Logic CLI & Skills",
    description:
      "Terminal coding agent guide with 35+ slash commands, Progressive Disclosure `SKILL.md` skills, and `allow/ask/deny` harness.",
    icon: Download,
    tone: "bg-gl-purple-light text-gl-purple-accent",
  },
] as const;

export default function DocsOverviewPage() {
  return (
    <DocsShell
      activeHref="/docs"
      eyebrow="Logic Super Intelligence · Developer Ecosystem"
      title="Build with Logic Super Intelligence"
      subtitle="Connect editors, autonomous agents, terminal workflows, and backend applications directly to Logic Swift 1.0, Logic Core 1.0, and Logic Apex 1.0 using your unified Logic Intelligence Technologies account."
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="glass-panel group flex h-full flex-col rounded-[28px] p-6 transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-2xl ${card.tone}`}>
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="flex items-center justify-between text-base font-bold text-gl-ink">
                <span>{card.title}</span>
                <ArrowRight className="h-4 w-4 text-gl-muted transition group-hover:translate-x-0.5 group-hover:text-gl-navy" />
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-gl-ink-soft">{card.description}</p>
            </Link>
          );
        })}
      </div>

      <section className="glass-panel rounded-[28px] p-6 sm:p-8">
        <h2 className="text-lg font-bold text-gl-ink">Active Production Models</h2>
        <div className="mt-4 w-full overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--color-gl-line,#DFE7EF)] text-gl-muted">
                <th className="py-2.5 pr-4 font-semibold">Model Slug</th>
                <th className="py-2.5 pr-4 font-semibold">Display Name</th>
                <th className="py-2.5 pr-4 font-semibold">Minimum Plan</th>
                <th className="py-2.5 font-semibold">Primary Strengths</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-gl-line,#DFE7EF)]">
              <tr>
                <td className="py-3 pr-4 font-mono font-semibold text-gl-navy">logic-swift-1.0</td>
                <td className="py-3 pr-4 font-semibold text-gl-ink">Logic Swift 1.0</td>
                <td className="py-3 pr-4 text-gl-ink-soft">Account / Plus+</td>
                <td className="py-3 text-gl-ink-soft">Low-latency coding, tool execution, writing, and live research</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-mono font-semibold text-gl-navy">logic-core-1.0</td>
                <td className="py-3 pr-4 font-semibold text-gl-ink">Logic Core 1.0</td>
                <td className="py-3 pr-4 text-gl-ink-soft">Account / Plus+</td>
                <td className="py-3 text-gl-ink-soft">Structured multi-step reasoning, architecture, and Tamil / Tanglish fluency</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-mono font-semibold text-gl-navy">logic-apex-1.0</td>
                <td className="py-3 pr-4 font-semibold text-gl-ink">Logic Apex 1.0</td>
                <td className="py-3 pr-4 text-gl-ink-soft">Account / Plus+ (Expanded limits on Pro &amp; Max)</td>
                <td className="py-3 text-gl-ink-soft">Deep codebase synthesis, large PDF extraction, exhaustive technical deliverables</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </DocsShell>
  );
}
