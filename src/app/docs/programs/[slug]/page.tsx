import { pageTitle } from "@/lib/seo/metadata";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocsShell } from "@/app/docs/components/DocsShell";

const PROGRAMS: Record<string, { title: string; summary: string; details: string }> = {
  "startup-program": {
    title: "LIT Startup Program",
    summary: "No-fee application for early-stage engineering teams building on the LIT API gateway.",
    details: "Submit your organization details via our Console sales enquiry form. Credits and onboarding terms are reviewed case-by-case with zero guaranteed grants.",
  },
  "reseller-program": {
    title: "LIT Reseller & Agency Program",
    summary: "No-fee partner application for agencies and systems integrators deploying Logic Console, Logic Voice, and Groundline.",
    details: "Apply through our dedicated enquiry form to request partner API key provisioning and formal milestone invoicing.",
  },
};

export function generateStaticParams() {
  return Object.keys(PROGRAMS).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = PROGRAMS[slug];
  return item
    ? { title: pageTitle(item.title), description: item.summary, alternates: { canonical: `/docs/programs/${slug}` } }
    : { title: "Programs | Logic Intelligence Technologies", robots: { index: false } };
}

export default async function ProgramDocPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = PROGRAMS[slug];
  if (!item) notFound();

  return (
    <DocsShell eyebrow="Developer Programs" title={item.title} subtitle={item.summary}>
      <div className="mx-auto max-w-3xl space-y-6">
        <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700">{item.details}</p>
        <Link href="/console/contact-sales" className="inline-block rounded-full bg-[#0D1B3E] px-5 py-2.5 text-xs font-semibold text-white">
          Submit No-Fee Application
        </Link>
      </div>
    </DocsShell>
  );
}
