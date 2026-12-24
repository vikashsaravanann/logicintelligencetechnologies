import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Code2, Cpu, Download, KeyRound, PlugZap, Terminal } from "lucide-react";
import { LOGIC_MODELS, modelPlanLabel } from "@/config/logic-models";
import { AGENT_DOCS, API_REF_DOCS, SDK_DOCS } from "@/app/docs/data/docs-catalog";
import { DocsShell } from "./components/DocsShell";

export const metadata: Metadata = {
  title: "Developer Platform & Documentation | LIT",
  description:
    "Build with Logic Super Intelligence using Universal MCP (OAuth 2.1 + Streamable HTTP), Logic CLI, TypeScript & Python SDKs, and REST /api/v1 endpoints.",
  alternates: { canonical: "/docs" },
  openGraph: {
    type: "website",
    title: "Developer Platform & Documentation | LIT",
    description: "Build with Universal MCP, Logic CLI, SDKs & REST APIs.",
    images: [{ url: "/og/docs.jpg", width: 1200, height: 630, alt: "Logic Developer Documentation" }],
  },
  twitter: { card: "summary_large_image", images: ["/og/docs.jpg"] },
};

const DOC_INDEX: ReadonlyArray<{ title: string; links: ReadonlyArray<{ href: string; title: string }> }> = [
  { title: "API reference", links: [{ href: "/docs/api-reference", title: "Overview" }, ...API_REF_DOCS.map((d) => ({ href: `/docs/api-reference/${d.slug}`, title: d.title }))] },
  { title: "Agent frameworks", links: AGENT_DOCS.map((d) => ({ href: `/docs/agents/${d.slug}`, title: d.title })) },
  { title: "SDKs and tools", links: [...SDK_DOCS.map((d) => ({ href: `/docs/sdks/${d.slug}`, title: d.title })), { href: "/docs/tools/coding-agents", title: "Coding agents and IDE tools" }] },
  {
    title: "Pricing, trust and programmes",
    links: [
      { href: "/docs/pricing", title: "API pricing" },
      { href: "/docs/trust-center", title: "Trust Center" },
      { href: "/docs/legal/sla", title: "Service availability" },
      { href: "/docs/legal/refund-policy", title: "Refund policy" },
      { href: "/docs/programs/startup-program", title: "Startup programme" },
      { href: "/docs/programs/reseller-program", title: "Reseller programme" },
    ],
  },
];

const CARDS = [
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
      subtitle="Connect editors, autonomous agents, terminal workflows, and backend applications directly to Logic Swift, Core, Prism, Forge and Apex using your unified Logic Intelligence Technologies account."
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
              {LOGIC_MODELS.map((model) => (
                <tr key={model.id}>
                  <td className="py-3 pr-4 font-mono font-semibold text-gl-navy">{model.apiId}</td>
                  <td className="py-3 pr-4 font-semibold text-gl-ink">{model.label}</td>
                  <td className="py-3 pr-4 text-gl-ink-soft">{model.minPlan === "included" ? "Every account" : modelPlanLabel(model)}</td>
                  <td className="py-3 text-gl-ink-soft">{model.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="glass-panel rounded-[28px] p-6 sm:p-8">
        <h2 className="text-lg font-bold text-gl-ink">All documentation pages</h2>
        <div className="mt-5 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {DOC_INDEX.map((group) => (
            <div key={group.title}>
              <h3 className="text-sm font-bold text-gl-ink">{group.title}</h3>
              <ul className="mt-3 space-y-2">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-gl-navy underline-offset-4 hover:underline">{link.title}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </DocsShell>
  );
}
