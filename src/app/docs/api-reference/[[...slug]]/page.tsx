import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocsShell } from "@/app/docs/components/DocsShell";
import { API_REF_DOCS } from "@/app/docs/data/docs-catalog";

export function generateStaticParams() {
  return [{ slug: [] }, ...API_REF_DOCS.map((d) => ({ slug: [d.slug] }))];
}

export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }): Promise<Metadata> {
  const { slug } = await params;
  const key = slug?.[0];
  const doc = key ? API_REF_DOCS.find((d) => d.slug === key) : null;
  return {
    title: doc ? `${doc.title} | API Reference | Logic Intelligence Technologies` : "API Reference | Logic Intelligence Technologies",
    description: doc?.summary ?? "Complete REST API reference for https://api.logicintelligencetechnologies.in/v1.",
    alternates: { canonical: doc ? `/docs/api-reference/${doc.slug}` : "/docs/api-reference" },
  };
}

export default async function ApiReferenceCatchAllPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  if (slug && slug.length > 1) notFound();

  const key = slug?.[0];
  if (!key) {
    return (
      <DocsShell
        eyebrow="API Reference"
        title="Unified Groq-Backed LIT API Gateway"
        subtitle="Base URL: https://api.logicintelligencetechnologies.in/v1"
      >
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {API_REF_DOCS.map((d) => (
              <Link
                key={d.slug}
                href={`/docs/api-reference/${d.slug}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#0B94DE]"
              >
                <div className="font-semibold text-[#0D1B3E]">{d.title}</div>
                <p className="mt-1 text-xs text-slate-600">{d.summary}</p>
              </Link>
            ))}
          </div>
        </div>
      </DocsShell>
    );
  }

  const doc = API_REF_DOCS.find((d) => d.slug === key);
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
      </div>
    </DocsShell>
  );
}
