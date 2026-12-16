import type { Metadata } from "next";
import Link from "next/link";
import { Lock, Shield, Terminal } from "lucide-react";
import { DocsShell } from "../components/DocsShell";
import ApiDocsInteractive from "./components/ApiDocsInteractive";
import { BetaTriggerButton } from "@/components/shared/BetaTriggerButton";

export const metadata: Metadata = {
  title: "REST API Reference (/api/v1) | Logic Intelligence Technologies",
  description:
    "Authenticate with scoped lit_sk_ keys or OAuth 2.1 tokens across /api/v1/messages, /api/v1/chat, /api/v1/models, /api/v1/files, and /api/v1/sessions.",
  alternates: { canonical: "/docs/api" },
};

const ENDPOINTS = [
  ["POST", "/api/v1/messages", "messages", "Create a single-turn or multi-turn message (JSON or SSE stream) with optional live web search."],
  ["POST", "/api/v1/messages/count_tokens", "auth", "Compute exact input token estimate before calling /messages."],
  ["POST", "/api/v1/chat", "api_key", "OpenAI-compatible /chat completions endpoint supporting stream, file parts, and image_url."],
  ["GET", "/api/v1/models", "public", "List active models (Logic Opus 0.1, Logic Cadence 0.1, Logic Symphony 0.1) & capabilities."],
  ["GET / POST", "/api/v1/files", "files", "List or upload multipart documents (PDF, DOCX, CSV, TXT, images) with magic-byte verification."],
  ["GET / DELETE", "/api/v1/files/:id", "files", "Download extracted text summary or delete user-owned uploaded files."],
  ["GET / POST", "/api/v1/sessions", "auth", "List or start persisted Logic Super Intelligence conversation sessions."],
  ["GET / DELETE", "/api/v1/sessions/:id", "auth", "Retrieve transcript messages or delete a conversation session."],
] as const;

export default function ApiDocsPage() {
  return (
    <DocsShell
      activeHref="/docs/api"
      eyebrow="API Reference · /api/v1"
      title="Logic Super Intelligence REST API"
      subtitle="Build directly on Logic Opus 0.1, Logic Cadence 0.1, and Logic Symphony 0.1 with scoped API keys, streaming SSE, Upstash Redis rate limiting, and DPDP Act 2023 controls."
    >
      {/* Endpoint Index */}
      <section className="glass-panel rounded-[28px] p-6 sm:p-8">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-gl-ink">Production Endpoints</h2>
          <Link href="/console" className="text-xs font-semibold text-gl-accent underline">
            Create API Key in Console →
          </Link>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[580px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--color-gl-line,#DFE7EF)] text-gl-muted">
                <th className="py-2 pr-4 font-semibold">Method</th>
                <th className="py-2 pr-4 font-semibold">Path</th>
                <th className="py-2 pr-4 font-semibold">Required Scope</th>
                <th className="py-2 font-semibold">Behavior</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-gl-line,#DFE7EF)]">
              {ENDPOINTS.map(([method, path, scope, desc]) => (
                <tr key={path}>
                  <td className="whitespace-nowrap py-2.5 pr-4 font-mono font-semibold text-gl-success">
                    {method}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pr-4 font-mono font-semibold text-gl-navy">{path}</td>
                  <td className="whitespace-nowrap py-2.5 pr-4 font-mono text-gl-purple-accent">{scope}</td>
                  <td className="py-2.5 text-gl-ink-soft">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Beta Features (Message Batches & Hosted Custom Agents) */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="glass-panel flex items-start justify-between gap-4 rounded-[28px] p-6">
          <div>
            <h3 className="text-sm font-bold text-gl-ink">Message Batches API</h3>
            <p className="mt-1 text-xs leading-relaxed text-gl-ink-soft">
              Asynchronous bulk evaluation &amp; background batch processing queues.
            </p>
          </div>
          <BetaTriggerButton
            label="Beta"
            target={{
              slug: "api-message-batches",
              name: "Message Batches API (Beta)",
              description: "Asynchronous batch inference & evaluation queues on /api/v1.",
              platform: "API",
            }}
          />
        </div>
        <div className="glass-panel flex items-start justify-between gap-4 rounded-[28px] p-6">
          <div>
            <h3 className="text-sm font-bold text-gl-ink">Hosted Agent &amp; Skill Runtimes</h3>
            <p className="mt-1 text-xs leading-relaxed text-gl-ink-soft">
              Dedicated scheduled webhook runners linked to your workspace skills.
            </p>
          </div>
          <BetaTriggerButton
            label="Beta"
            target={{
              slug: "hosted-agent-runtimes",
              name: "Hosted Agent & Skill Runtimes (Beta)",
              description: "Scheduled cloud execution for custom skills and webhooks.",
              platform: "API",
            }}
          />
        </div>
      </section>

      {/* Interactive Playground */}
      <div className="min-w-0 w-full overflow-x-clip">
        <ApiDocsInteractive />
      </div>

      {/* Truthful Security & Reliability Architecture Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="glass-panel space-y-3 rounded-[28px] p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gl-blue-light text-gl-blue-accent">
            <Shield className="h-5 w-5" />
          </div>
          <h3 className="text-base font-bold text-gl-ink">Zero-Training API Policy</h3>
          <p className="text-xs leading-relaxed text-gl-ink-soft">
            Requests sent with <code className="font-mono">lit_sk_</code> keys or OAuth 2.1 tokens are excluded from model training and handled in alignment with India&apos;s DPDP Act 2023.
          </p>
        </div>

        <div className="glass-panel space-y-3 rounded-[28px] p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gl-gold-light text-gl-gold-accent">
            <Terminal className="h-5 w-5" />
          </div>
          <h3 className="text-base font-bold text-gl-ink">Direct SSE Streaming</h3>
          <p className="text-xs leading-relaxed text-gl-ink-soft">
            Set <code className="font-mono">stream: true</code> on <code className="font-mono">/api/v1/messages</code> or <code className="font-mono">/api/v1/chat</code> for unbuffered token streaming with standard rate-limit headers.
          </p>
        </div>

        <div className="glass-panel space-y-3 rounded-[28px] p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gl-purple-light text-gl-purple-accent">
            <Lock className="h-5 w-5" />
          </div>
          <h3 className="text-base font-bold text-gl-ink">Scoped Keys &amp; Rate Limits</h3>
          <p className="text-xs leading-relaxed text-gl-ink-soft">
            Per-plan key allowances (2 on Plus/Account, 10 on Pro, 25 on Max/Enterprise) with SHA-256 hashed key storage and Upstash Redis throttling (30 req/min REST, 60 req/min MCP).
          </p>
        </div>
      </div>
    </DocsShell>
  );
}
