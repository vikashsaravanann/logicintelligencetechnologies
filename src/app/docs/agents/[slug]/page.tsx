import { pageTitle } from "@/lib/seo/metadata";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocsShell } from "@/app/docs/components/DocsShell";
import { AGENT_DOCS } from "@/app/docs/data/docs-catalog";

export function generateStaticParams() {
  return AGENT_DOCS.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const doc = AGENT_DOCS.find((d) => d.slug === slug);
  if (!doc) return { title: "Agent SDK Docs | Logic Intelligence Technologies" };
  return { title: pageTitle(doc.title), description: doc.summary, alternates: { canonical: `/docs/agents/${slug}` } };
}

export default async function AgentDocPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = AGENT_DOCS.find((d) => d.slug === slug);
  if (!doc) notFound();

  return (
    <DocsShell eyebrow={doc.category} title={doc.title} subtitle={doc.summary}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 text-slate-100">
          <div className="border-b border-slate-800 px-4 py-2 text-xs text-slate-400">{doc.codeTitle}</div>
          <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed">{doc.code}</pre>
        </div>
        <ul className="space-y-2 text-sm text-slate-700">
          {doc.notes.map((n) => (
            <li key={n}>• {n}</li>
          ))}
        </ul>
        <div className="pt-4 flex flex-wrap gap-3 text-xs font-semibold">
          <Link href="/console" className="rounded-full bg-[#0D1B3E] px-4 py-2 text-white">Get API Key</Link>
          <Link href="/docs/mcp" className="rounded-full border border-slate-300 px-4 py-2 text-[#0D1B3E]">Universal MCP</Link>
        </div>
      </div>
    </DocsShell>
  );
}
