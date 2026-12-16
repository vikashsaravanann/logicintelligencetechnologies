import type { Metadata } from "next";
import { DocsShell } from "../components/DocsShell";

export const metadata: Metadata = {
  title: "Production Cookbook | Logic Intelligence Technologies",
  description:
    "Eight tested recipes for Logic Super Intelligence REST APIs, Universal MCP, Logic CLI, TypeScript SDK, and Python SDK.",
  alternates: { canonical: "/docs/cookbook" },
};

const RECIPES = [
  {
    title: "1. Live India Market & Tech Research via SDK",
    lang: "typescript",
    code: `import { LogicClient } from "@logic-intelligence/sdk";

const client = new LogicClient();
const res = await client.messages.create({
  model: "logic-cadence-0.1",
  web_search: true,
  messages: [{ role: "user", content: "Latest RBI fintech rules this week" }],
});
console.log(res.content[0]?.text);
console.log("Sources:", res.sources);`,
  },
  {
    title: "2. Stream Unbuffered Responses in Python",
    lang: "python",
    code: `from logic_intelligence import LogicClient

client = LogicClient()
for delta in client.messages.stream_text(
    model="logic-opus-0.1",
    messages=[{"role": "user", "content": "Explain PostgreSQL RLS with a minimal SQL example."}],
):
    print(delta, end="", flush=True)`,
  },
  {
    title: "3. Pre-Flight Token Counting Before Large Prompts",
    lang: "typescript",
    code: `const estimate = await client.messages.countTokens({
  model: "logic-opus-0.1",
  system: "You are a strict Next.js code reviewer.",
  messages: [{ role: "user", content: largeSourceFile }],
});
console.log("Input tokens:", estimate.input_tokens);`,
  },
  {
    title: "4. Upload & Inspect Documents via /api/v1/files",
    lang: "bash",
    code: `curl -X POST https://www.logicintelligencetechnologies.in/api/v1/files \\
  -H "Authorization: Bearer $LOGIC_API_KEY" \\
  -F "file=@./architecture-brief.pdf"`,
  },
  {
    title: "5. Connect Universal MCP Inside Claude Code",
    lang: "bash",
    code: `claude mcp add --transport http logic-super-intelligence \\
  https://www.logicintelligencetechnologies.in/api/mcp \\
  --header "Authorization: Bearer $LOGIC_API_KEY"`,
  },
  {
    title: "6. Run Headless CI Security Review with Logic CLI",
    lang: "bash",
    code: `logic -p "Audit src/app/api for missing Zod validation or unauthenticated DB writes" --model logic-cadence-0.1`,
  },
  {
    title: "7. Persist & Read Scoped Personal Memory via MCP",
    lang: "json",
    code: `{
  "jsonrpc": "2.0",
  "id": 4,
  "method": "tools/call",
  "params": {
    "name": "logic_memory_save",
    "arguments": { "content": "Always output TypeScript examples with strict types and Zod." }
  }
}`,
  },
  {
    title: "8. Manage Persisted Sessions Programmatically",
    lang: "typescript",
    code: `const session = await client.sessions.create("Q3 Client Architecture Audit");
const all = await client.sessions.list();
console.log("Created session:", session.id, "Total:", all.data.length);`,
  },
] as const;

export default function CookbookPage() {
  return (
    <DocsShell
      activeHref="/docs/cookbook"
      eyebrow="Documentation · Cookbook"
      title="8 Copy-Paste Developer Recipes"
      subtitle="Production-ready examples verified against Logic Intelligence Technologies' actual endpoints, MCP tools, SDKs, and CLI."
    >
      <div className="grid grid-cols-1 gap-5">
        {RECIPES.map((r) => (
          <section
            key={r.title}
            className="rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-5"
          >
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--lit-ink)]">{r.title}</h2>
              <span className="rounded-md bg-neutral-200/70 px-2 py-0.5 font-mono text-[10px] uppercase text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                {r.lang}
              </span>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-neutral-950 p-3.5 font-mono text-xs leading-relaxed text-neutral-100">
              {r.code}
            </pre>
          </section>
        ))}
      </div>
    </DocsShell>
  );
}
