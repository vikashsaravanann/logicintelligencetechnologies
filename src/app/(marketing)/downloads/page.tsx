import type { Metadata } from "next";
import PageShell from "@/components/layout/page-shell";
import { DownloadsClient } from "./DownloadsClient";

export const metadata: Metadata = {
  title: "Download Logic Super Intelligence — Desktop, CLI & MCP | Logic Intelligence Technologies",
  description:
    "Download Logic Super Intelligence for macOS (.dmg) and Windows (.exe), install Logic CLI, connect Universal MCP, or request iOS & Android Beta.",
  alternates: { canonical: "/downloads" },
};

export default function DownloadsPage() {
  return (
    <PageShell>
      <main id="main-content" tabIndex={-1} className="min-h-screen w-full focus:outline-none">
        <DownloadsClient />
      </main>
    </PageShell>
  );
}
