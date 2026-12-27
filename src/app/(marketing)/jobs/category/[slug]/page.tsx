import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  JOB_CATEGORIES,
  OPEN_ROLES,
  ROLE_LOCATION_NOTE,
  ROLE_WORK_MODE,
  getJobCategory,
} from "@/data/jobsRolesData";
import { clampDescription, pageMetadata, pageTitle } from "@/lib/seo/metadata";
import { jobPostings } from "@/lib/seo/schema";
import { getFilledRolesMap } from "@/lib/jobs/filled-roles";
import { RoleCard } from "@/components/jobs/role-card";
import { oneLineText } from "@/lib/brand-name";

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return JOB_CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = getJobCategory(slug);
  if (!c) return {};
  const n = OPEN_ROLES.filter((r) => r.tier === c.key).length;
  return pageMetadata({
    path: `/jobs/category/${c.slug}`,
    title: pageTitle(`${c.label} Jobs (${n} ${n === 1 ? "role" : "roles"})`),
    description: clampDescription(`${n} hybrid ${n === 1 ? "role" : "roles"} at Logic Intelligence Technologies, open to applicants across India and worldwide. ${c.blurb}`),
    image: "/og/jobs.jpg",
  });
}

export default async function JobCategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = getJobCategory(slug);
  if (!category || category.slug !== slug) notFound();

  const roles = OPEN_ROLES.filter((r) => r.tier === category.key);
  const filledRoles = await getFilledRolesMap();
  const others = JOB_CATEGORIES.filter((c) => c.key !== category.key);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": jobPostings(new Set(Object.keys(filledRoles)), category.key),
  };

  return (
    <main className="min-h-screen bg-white text-[#121826]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="border-b border-[#DFE7EF] bg-[#F8FAFC]">
        <div className="mx-auto max-w-4xl px-4 pb-14 pt-28 text-center sm:px-6 sm:pt-36">
          <Link href="/jobs#teams" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1565C0] hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            All teams
          </Link>
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#0B2545] sm:text-5xl">{category.label}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#475569] sm:text-lg">{oneLineText(category.blurb)}</p>
          <p className="mt-4 text-sm font-medium text-[#64748B]">
            {roles.length} {roles.length === 1 ? "role" : "roles"} · {ROLE_WORK_MODE} · {ROLE_LOCATION_NOTE}
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className={`grid items-stretch gap-6 ${roles.length === 1 ? "mx-auto max-w-md" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
            {roles.map((role) => (
              <RoleCard key={role.id} role={role} filled={filledRoles[role.id]} />
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[#DFE7EF] bg-[#F8FAFC] py-12">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <h2 className="text-lg font-bold text-[#0B2545]">Other teams</h2>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {others.map((c) => (
              <Link
                key={c.key}
                href={`/jobs/category/${c.slug}`}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-[#DFE7EF] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B2545] hover:border-[#6D4AFF]/50"
              >
                {c.label}
                <ArrowRight className="h-4 w-4 text-[#6D4AFF]" aria-hidden />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
