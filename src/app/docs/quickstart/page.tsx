import type { Metadata } from "next";
import Link from "next/link";
import { DocsShell } from "../components/DocsShell";
import { QuickstartSwitcher } from "./QuickstartSwitcher";

export const metadata: Metadata = {
  title: "Developer Quickstart | Logic Intelligence Technologies",
  description:
    "Install Logic CLI, sign in with OAuth 2.1, or call /api/v1/messages with TypeScript and Python SDKs.",
  alternates: { canonical: "/docs/quickstart" },
};

export default function QuickstartPage() {
  return (
    <DocsShell
      activeHref="/docs/quickstart"
      eyebrow="Documentation · Quickstart"
      title="Make Your First Call in 60 Seconds"
      subtitle="Switch between interactive OAuth 2.1 CLI setup or scoped API keys for server-side TypeScript, Python, and REST workflows."
    >
      <QuickstartSwitcher />

      <div className="rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
        Need scoped API keys or usage telemetry? Open the{" "}
        <Link href="/console" className="font-semibold text-sky-600 underline dark:text-sky-400">
          Developer Console
        </Link>{" "}
        or explore{" "}
        <Link href="/docs/mcp" className="font-semibold text-sky-600 underline dark:text-sky-400">
          Universal MCP Setup
        </Link>
        .
      </div>
    </DocsShell>
  );
}
