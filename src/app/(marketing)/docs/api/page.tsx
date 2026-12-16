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
      <section className="rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[var(--lit-ink)]">Production Endpoints</h2>
          <Link href="/console" className="text-xs font-semibold text-sky-600 underline dark:text-sky-400">
            Create API Key in Console →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--lit-border,#DFE7EF)] text-neutral-500 dark:text-neutral-400">
                <th className="py-2 pr-4">Method</th>
                <th className="py-2 pr-4">Path</th>
                <th className="py-2 pr-4">Required Scope</th>
                <th className="py-2">Behavior</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lit-border,#DFE7EF)]">
              {ENDPOINTS.map(([method, path, scope, desc]) => (
                <tr key={path}>
                  <td className="whitespace-nowrap py-2.5 pr-4 font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                    {method}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pr-4 font-mono text-sky-700 dark:text-sky-300">{path}</td>
                  <td className="whitespace-nowrap py-2.5 pr-4 font-mono">{scope}</td>
                  <td className="py-2.5 text-neutral-600 dark:text-neutral-400">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Beta Features (Message Batches & Hosted Custom Agents) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex items-start justify-between gap-4 rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-5">
          <div>
            <h3 className="text-sm font-semibold text-[var(--lit-ink)]">Message Batches API</h3>
            <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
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
        <div className="flex items-start justify-between gap-4 rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-5">
          <div>
            <h3 className="text-sm font-semibold text-[var(--lit-ink)]">Hosted Agent &amp; Skill Runtimes</h3>
            <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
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
      <ApiDocsInteractive />

      {/* Truthful Security & Reliability Architecture Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-6 space-y-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
            <Shield className="h-5 w-5" />
          </div>
          <h3 className="text-base font-bold text-[var(--lit-ink)]">Zero-Training API Policy</h3>
          <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            Requests sent with <code className="font-mono">lit_sk_</code> keys or OAuth 2.1 tokens are excluded from model training and handled in alignment with India&apos;s DPDP Act 2023.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-6 space-y-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Terminal className="h-5 w-5" />
          </div>
          <h3 className="text-base font-bold text-[var(--lit-ink)]">Direct SSE Streaming</h3>
          <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            Set <code className="font-mono">stream: true</code> on <code className="font-mono">/api/v1/messages</code> or <code className="font-mono">/api/v1/chat</code> for unbuffered token streaming with standard rate-limit headers.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-6 space-y-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
            <Lock className="h-5 w-5" />
          </div>
          <h3 className="text-base font-bold text-[var(--lit-ink)]">Scoped Keys &amp; Rate Limits</h3>
          <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            Per-plan key allowances (2 on Plus/Account, 10 on Pro, 25 on Max/Enterprise) with SHA-256 hashed key storage and Upstash Redis throttling (30 req/min REST, 60 req/min MCP).
          </p>
        </div>
      </div>
    </DocsShell>
  );
}
