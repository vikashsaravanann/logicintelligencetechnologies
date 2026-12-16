import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Code2, Cpu, Download, KeyRound, PlugZap, Terminal } from "lucide-react";
import { DocsShell } from "./components/DocsShell";

export const metadata: Metadata = {
  title: "Developer Platform & Documentation | Logic Intelligence Technologies",
  description:
    "Build with Logic Super Intelligence using Universal MCP (OAuth 2.1 + Streamable HTTP), Logic CLI, TypeScript & Python SDKs, and REST /api/v1 endpoints.",
  alternates: { canonical: "/docs" },
};

const CARDS = [
  {
    href: "/docs/quickstart",
    title: "Developer Quickstart",
    description: "Authenticate in under 60 seconds via OAuth 2.1 (`logic login`) or scoped `lit_sk_` keys and send your first API call.",
    icon: Terminal,
  },
  {
    href: "/docs/mcp",
    title: "Universal MCP Server",
    description: "Zero-failure Streamable HTTP `/api/mcp` with 7 tools, 5 resources, and 5 prompts for Claude, Cursor, Antigravity, VS Code & Codex.",
    icon: PlugZap,
  },
  {
    href: "/docs/api",
    title: "REST API Reference (/v1)",
    description: "Messages, OpenAI-compatible chat, token counting, uploaded files, session threads, and model discovery.",
    icon: Code2,
  },
  {
    href: "/docs/cookbook",
    title: "Production Cookbook",
    description: "Copy-paste recipes for RAG knowledge lookup, live web research, exam paper analysis, and CI security audits.",
    icon: Cpu,
  },
  {
    href: "/console",
    title: "Developer Console",
    description: "Mint scoped API keys, set expirations, copy MCP configs, and monitor token & latency logs.",
    icon: KeyRound,
  },
  {
    href: "/downloads",
    title: "Desktop & CLI Downloads",
    description: "Install `@logic-intelligence/cli` globally or explore native macOS & Windows wrappers.",
    icon: Download,
  },
] as const;

export default function DocsOverviewPage() {
  return (
    <DocsShell
      activeHref="/docs"
      eyebrow="Logic Super Intelligence · Developer Ecosystem"
      title="Build with Logic Super Intelligence"
      subtitle="Connect your editors, agents, terminal workflows, and backend apps directly to Logic Opus 0.1, Logic Cadence 0.1, and Logic Symphony 0.1 using your single Logic Intelligence Technologies subscription."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-5 transition hover:border-sky-500/50"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="flex items-center justify-between text-base font-semibold text-[var(--lit-ink)]">
                <span>{card.title}</span>
                <ArrowRight className="h-4 w-4 text-neutral-400 transition group-hover:translate-x-0.5 group-hover:text-sky-500" />
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                {card.description}
              </p>
            </Link>
          );
        })}
      </div>

      <section className="rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-6">
        <h2 className="text-lg font-semibold text-[var(--lit-ink)]">Active Models</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--lit-border,#DFE7EF)] text-neutral-500 dark:text-neutral-400">
                <th className="py-2 pr-4">Model Slug</th>
                <th className="py-2 pr-4">Display Name</th>
                <th className="py-2 pr-4">Minimum Plan</th>
                <th className="py-2">Best Suited For</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lit-border,#DFE7EF)]">
              <tr>
                <td className="py-2.5 pr-4 font-mono text-sky-700 dark:text-sky-300">logic-opus-0.1</td>
                <td className="py-2.5 pr-4 font-medium">Logic Opus 0.1</td>
                <td className="py-2.5 pr-4">Account / Plus+</td>
                <td className="py-2.5 text-neutral-600 dark:text-neutral-400">Everyday writing, coding, Q&amp;A, fast tool use</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono text-sky-700 dark:text-sky-300">logic-cadence-0.1</td>
                <td className="py-2.5 pr-4 font-medium">Logic Cadence 0.1</td>
                <td className="py-2.5 pr-4">Account / Plus+</td>
                <td className="py-2.5 text-neutral-600 dark:text-neutral-400">Structured multi-step reasoning and architecture</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono text-sky-700 dark:text-sky-300">logic-symphony-0.1</td>
                <td className="py-2.5 pr-4 font-medium">Logic Symphony 0.1</td>
                <td className="py-2.5 pr-4">Pro / Max / Enterprise</td>
                <td className="py-2.5 text-neutral-600 dark:text-neutral-400">Flagship complex codebases, deep synthesis, high-stakes review</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </DocsShell>
  );
}
