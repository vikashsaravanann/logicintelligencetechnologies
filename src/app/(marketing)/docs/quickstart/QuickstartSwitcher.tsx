"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

const TABS = [
  {
    id: "cli",
    label: "Option A · CLI / OAuth 2.1",
    steps: [
      {
        title: "1. Install Logic CLI globally (or run via npx)",
        code: "curl -fsSL https://www.logicintelligencetechnologies.in/install.sh | bash\n# or\nnpm install -g @logic-intelligence/cli",
      },
      {
        title: "2. Authenticate using OAuth 2.1 PKCE",
        code: "logic login\n# Opens browser consent at /oauth/authorize or paste API key from /console",
      },
      {
        title: "3. Start coding & researching in terminal",
        code: "logic \"Summarize Logic Intelligence Technologies service pricing in INR\"",
      },
    ],
  },
  {
    id: "sdk",
    label: "Option B · API Key + SDK",
    steps: [
      {
        title: "1. Export your scoped key from /console",
        code: "export LOGIC_API_KEY=\"lit_sk_your_key_here\"",
      },
      {
        title: "2. Call with TypeScript (@logic-intelligence/sdk)",
        code: `import { LogicClient } from "@logic-intelligence/sdk";

const client = new LogicClient({ apiKey: process.env.LOGIC_API_KEY });
const reply = await client.messages.create({
  model: "logic-opus-0.1",
  messages: [{ role: "user", content: "Compare Logic Opus 0.1 and Cadence 0.1." }],
});
console.log(reply.content[0]?.text);`,
      },
      {
        title: "3. Or call with Python (logic-intelligence)",
        code: `from logic_intelligence import LogicClient

client = LogicClient()
msg = client.messages.create(
    model="logic-opus-0.1",
    messages=[{"role": "user", "content": "Compare Logic Opus 0.1 and Cadence 0.1."}],
)
print(msg.text)`,
      },
    ],
  },
] as const;

export function QuickstartSwitcher() {
  const [active, setActive] = useState<(typeof TABS)[number]["id"]>("cli");
  const [copied, setCopied] = useState<string | null>(null);
  const current = TABS.find((t) => t.id === active)!;

  function copy(id: string, code: string) {
    void navigator.clipboard.writeText(code);
    setCopied(id);
    setTimeout(() => setCopied((c) => (c === id ? null : c)), 1500);
  }

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActive(t.id)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              active === t.id
                ? "bg-[var(--lit-btn-solid-bg,#0B2545)] text-[var(--lit-btn-solid-fg,#FFFFFF)]"
                : "text-neutral-600 hover:text-[var(--lit-ink)] dark:text-neutral-400"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {current.steps.map((st) => (
          <div
            key={st.title}
            className="rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-5"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--lit-ink)]">{st.title}</h2>
              <button
                type="button"
                onClick={() => copy(st.title, st.code)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--lit-border,#DFE7EF)] px-2.5 py-1 text-[11px] font-medium text-sky-600 dark:text-sky-400"
              >
                {copied === st.title ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied === st.title ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-neutral-950 p-3.5 font-mono text-xs leading-relaxed text-neutral-100">
              {st.code}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}
