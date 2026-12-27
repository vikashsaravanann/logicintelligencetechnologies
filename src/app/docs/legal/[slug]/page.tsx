import { clampDescription, pageTitle } from "@/lib/seo/metadata";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocsShell } from "@/app/docs/components/DocsShell";
import { oneLineText } from "@/lib/brand-name";

const LEGAL: Record<string, { title: string; body: string }> = {
  "refund-policy": {
    title: "API Wallet & Subscription Refund Policy",
    body: "Prepaid API wallet balances and 30-day Logic Super Intelligence subscriptions follow the official Logic Intelligence Technologies Refund Policy.",
  },
  sla: {
    title: "Service Availability & Upstream Disclosure",
    body: "Logic Intelligence Technologies owns gateway auth, credit reservation/settlement, routing, and telemetry. Model and speech availability follow the LIT status page (status.logicintelligencetechnologies.in); custom commercial terms are scoped only inside signed Enterprise agreements.",
  },
};

export function generateStaticParams() {
  return Object.keys(LEGAL).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = LEGAL[slug];
  return item
    ? { title: pageTitle(item.title), description: clampDescription(item.body), alternates: { canonical: `/docs/legal/${slug}` } }
    : { title: "Legal | Logic Intelligence Technologies", robots: { index: false } };
}

export default async function DocsLegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = LEGAL[slug];
  if (!item) notFound();

  return (
    <DocsShell eyebrow="Legal & Disclosures" title={item.title} subtitle="Transparent API & platform commercial terms.">
      <div className="mx-auto max-w-3xl space-y-6">
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700">{oneLineText(item.body)}</p>
        <Link href="/refund-policy" className="inline-block text-xs font-semibold text-[#0B94DE] hover:underline">
          View Company Refund Policy →
        </Link>
      </div>
    </DocsShell>
  );
}
