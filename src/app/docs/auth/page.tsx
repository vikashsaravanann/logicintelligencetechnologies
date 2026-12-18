import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, Lock, ShieldCheck } from "lucide-react";
import { DocsShell } from "../components/DocsShell";

export const metadata: Metadata = {
  title: "Authentication & Scoped API Keys | Logic Intelligence Technologies",
  description:
    "Configure OAuth 2.1 + PKCE discovery and SHA-256 hashed scoped API keys (lsi_live_) for Logic Super Intelligence APIs and Universal MCP.",
  alternates: { canonical: "/docs/auth" },
};

const SCOPES = [
  ["messages", "Send single-turn and SSE streaming inference calls to `/api/v1/messages` & `/chat`."],
  ["files", "Upload, list, extract text from, and remove user workspace files via `/api/v1/files`."],
  ["mcp:read", "Read verified public company catalogs, active models, and hybrid RAG documentation."],
  ["mcp:ask", "Execute MCP tool inference (`logic_ask`) and real-time verified research (`logic_web_research`)."],
  ["mcp:memory:read", "Retrieve typed Personal Intelligence memories scoped strictly to the token owner."],
  ["mcp:memory:write", "Persist workflow preferences and instructions safely with automatic secret rejection."],
] as const;

export default function AuthDocsPage() {
  return (
    <DocsShell
      activeHref="/docs/auth"
      eyebrow="Documentation · Authentication & Security"
      title="OAuth 2.1, PKCE & Scoped API Keys"
      subtitle="Authenticate seamlessly from desktop clients, terminals, and IDE connectors with OAuth 2.1 PKCE, or mint scoped Bearer keys (`lsi_live_...`) inside the Logic Console. Existing `lit_sk_` keys remain supported."
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <section className="glass-panel rounded-[28px] p-6">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-gl-blue-light text-gl-blue-accent">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-gl-ink">OAuth 2.1 + PKCE Discovery</h2>
          <p className="mt-2 text-xs leading-relaxed text-gl-ink-soft">
            Standard RFC 9728 / RFC 8414 discovery endpoints allow MCP clients and `logic login` to register dynamically (RFC 7591) and authenticate via S256 PKCE without static secrets on disk.
          </p>
          <ul className="mt-4 space-y-1.5 font-mono text-[11px] text-gl-navy">
            <li>/.well-known/oauth-protected-resource</li>
            <li>/.well-known/oauth-authorization-server</li>
            <li>/api/oauth/register · /api/oauth/authorize · /api/oauth/token</li>
          </ul>
        </section>

        <section className="glass-panel rounded-[28px] p-6">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-gl-purple-light text-gl-purple-accent">
            <KeyRound className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-gl-ink">Scoped API Keys (`lsi_live_...`)</h2>
          <p className="mt-2 text-xs leading-relaxed text-gl-ink-soft">
            Mint keys with explicit scope subsets and expiration windows inside <Link href="/console" className="font-semibold text-gl-accent underline">/console</Link>. Keys are displayed once at creation and stored strictly as SHA-256 digests (`2` Account/Plus · `10` Pro · `25` Max/Enterprise).
          </p>
          <pre className="mt-4 max-w-full overflow-x-auto rounded-2xl bg-neutral-950 p-3 font-mono text-[11px] text-neutral-100">
{`Authorization: Bearer lsi_live_your_api_key
# or
x-api-key: lsi_live_your_api_key`}
          </pre>
        </section>
      </div>

      <section className="glass-panel rounded-[28px] p-6 sm:p-8">
        <div className="mb-4 flex items-center gap-2">
          <Lock className="h-4 w-4 text-gl-purple-accent" />
          <h2 className="text-lg font-bold text-gl-ink">Available Permission Scopes</h2>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[500px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--color-gl-line,#DFE7EF)] text-gl-muted">
                <th className="py-2 pr-4 font-semibold">Scope</th>
                <th className="py-2 font-semibold">Permitted Operations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-gl-line,#DFE7EF)]">
              {SCOPES.map(([scope, desc]) => (
                <tr key={scope}>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-gl-navy">{scope}</td>
                  <td className="py-2.5 text-gl-ink-soft">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </DocsShell>
  );
}
