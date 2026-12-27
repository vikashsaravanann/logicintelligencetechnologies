import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Building2, Layers3, Lightbulb, ShieldCheck } from "lucide-react";

import { AppHeader } from "@/features/groundline/components/layout/AppHeader";
import { ButtonLink } from "@/features/groundline/components/design/Button";
import { Reveal } from "@/features/groundline/components/design/Reveal";
import { companyProfile as profile } from "@/features/groundline/content/creator";
import { oneLineText } from "@/lib/brand-name";

export const metadata: Metadata = {
  title: "About Groundline",
  description: "Groundline is a Logic Intelligence Technologies product: human-guided vision-to-action AI that keeps you in control.",
  alternates: { canonical: "/groundline/about" },
};

export default function AboutPage() {
  return (
    <>
      <AppHeader />
      <main className="px-4 pb-24 pt-12 sm:pt-16">
        <div className="mx-auto max-w-5xl">
          <Link href="/groundline" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-gl-ink-soft hover:text-gl-ink">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to Groundline
          </Link>
          <Reveal>
            <section className="glass-panel grid gap-8 rounded-[32px] p-7 text-center sm:p-10 md:grid-cols-[220px_1fr] md:items-center md:text-left">
              <div className="mx-auto flex aspect-square w-full max-w-[200px] items-center justify-center rounded-[42px] bg-gradient-to-br from-gl-blue-light via-gl-purple-light to-gl-pink-light text-gl-navy md:mx-0">
                <Building2 className="h-16 w-16" aria-hidden="true" />
              </div>
              <div className="flex flex-col items-center gap-4 md:items-start">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gl-purple-accent">A Logic&nbsp;Intelligence&nbsp;Technologies product</span>
                <h1 className="text-balance text-4xl font-extrabold tracking-tight text-gl-ink sm:text-5xl">About Groundline</h1>
                <p className="text-lg font-semibold text-gl-navy">Built by {oneLineText(profile.company)}</p>
                <p className="max-w-2xl text-base leading-relaxed text-gl-ink-soft">{oneLineText(profile.introduction)}</p>
                <p className="text-sm text-gl-muted">{profile.location} · Founded by {profile.founder}, {profile.founderTitle}.</p>
                <div className="flex flex-wrap justify-center gap-3 md:justify-start">
                  <Link href="/about" className="inline-flex items-center gap-2 rounded-full border border-gl-line bg-white px-4 py-2 text-sm font-semibold text-gl-ink hover:bg-gl-cloud">
                    About the company
                  </Link>
                  <Link href="/about/founder" className="rounded-full border border-gl-line bg-white px-4 py-2 text-sm font-semibold text-gl-ink hover:bg-gl-cloud">Founder profile</Link>
                  <Link href="/contact" className="rounded-full border border-gl-line bg-white px-4 py-2 text-sm font-semibold text-gl-ink hover:bg-gl-cloud">Contact us</Link>
                </div>
              </div>
            </section>
          </Reveal>

          <section className="mt-16 grid gap-5 md:grid-cols-2">
            <Reveal>
              <article className="surface flex h-full flex-col items-center gap-4 rounded-[28px] p-7 text-center">
                <Lightbulb className="h-7 w-7 text-gl-gold-accent" aria-hidden="true" />
                <h2 className="text-xl font-bold text-gl-ink">Why we built Groundline</h2>
                <p className="text-sm leading-relaxed text-gl-ink-soft">{profile.projectMotivation}</p>
              </article>
            </Reveal>
            <Reveal delay={0.06}>
              <article className="surface flex h-full flex-col items-center gap-4 rounded-[28px] p-7 text-center">
                <Layers3 className="h-7 w-7 text-gl-purple-accent" aria-hidden="true" />
                <h2 className="text-xl font-bold text-gl-ink">Product vision</h2>
                <p className="text-sm leading-relaxed text-gl-ink-soft">
                  Groundline explores a human-guided bridge between physical product information and digital tasks: capture a still, state a goal, review visible facts, and keep any future action under human control. Grounding and action preparation are planned capabilities, not current features.
                </p>
              </article>
            </Reveal>
          </section>

          <Reveal className="mt-5">
            <section className="glass-panel rounded-[28px] p-7 sm:p-9">
              <div className="flex flex-col items-center gap-3 text-center">
                <ShieldCheck className="h-7 w-7 text-gl-blue-accent" aria-hidden="true" />
                <h2 className="text-xl font-bold text-gl-ink">Technical and product focus</h2>
                <p className="max-w-2xl text-sm leading-relaxed text-gl-ink-soft">
                  What Groundline does today, as built and running on this site.
                </p>
              </div>
              <ul className="mx-auto mt-6 grid max-w-3xl gap-3 sm:grid-cols-2">
                {profile.technicalFocus.map((item) => (
                  <li key={item} className="rounded-2xl bg-white/80 p-4 text-sm leading-relaxed text-gl-ink-soft">{oneLineText(item)}</li>
                ))}
              </ul>
            </section>
          </Reveal>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <ButtonLink href="/groundline/studio" size="lg">Open Groundline Studio <ArrowRight className="h-4 w-4" aria-hidden="true" /></ButtonLink>
            <ButtonLink href="/groundline/how-it-works" variant="secondary" size="lg">Explore the workflow</ButtonLink>
          </div>
        </div>
      </main>
    </>
  );
}
