import type { Metadata } from "next";
import PageShell from "@/components/layout/page-shell";
import { DownloadsClient } from "./DownloadsClient";

export const metadata: Metadata = {
  title: "Downloads — Desktop App, Logic CLI & MCP Bridge | Logic Intelligence Technologies",
  description:
    "Install Logic Super Intelligence CLI, connect Universal MCP, install as a Web App, or request Beta access for macOS, Windows, iOS, and Android.",
  alternates: { canonical: "/downloads" },
};

export default function DownloadsPage() {
  return (
    <PageShell>
      <main id="main-content" tabIndex={-1} className="min-h-screen bg-[var(--lit-bg,#FFFFFF)] text-[var(--lit-ink,#121826)]">
        <DownloadsClient />
      </main>
    </PageShell>
  );
}
