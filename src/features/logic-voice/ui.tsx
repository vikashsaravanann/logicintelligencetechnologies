import type { LucideIcon } from "lucide-react";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { ButtonLink } from "@/features/groundline/components/design/Button";
import { Reveal } from "@/features/groundline/components/design/Reveal";
import { StatusPill } from "@/features/groundline/components/design/StatusPill";
import { oneLineText } from "@/lib/brand-name";

/** Shared building blocks for the Logic Voice pages, in Groundline's design system. */

export function LvHero({
  eyebrow,
  title,
  intro,
  primary = { href: "/logic/new", label: "Try Logic Super Intelligence" },
  secondary,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  primary?: { href: string; label: string };
  secondary?: { href: string; label: string };
}) {
  return (
    <section className="pt-14 sm:pt-20">
      <Reveal className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
        <StatusPill tone="blue" className="w-fit">
          {oneLineText(eyebrow.toUpperCase())}
        </StatusPill>
        <h1 className="text-balance text-4xl font-extrabold leading-[1.05] tracking-tight text-gl-ink sm:text-5xl lg:text-6xl">{title}</h1>
        <p className="max-w-2xl text-pretty text-lg leading-relaxed text-gl-ink-soft">{intro}</p>
        <div className="flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
          <ButtonLink href={primary.href} size="lg" className="w-full sm:w-auto">
            <Sparkles className="h-4 w-4" aria-hidden />
            {primary.label}
          </ButtonLink>
          {secondary && (
            <ButtonLink href={secondary.href} variant="secondary" size="lg" className="w-full sm:w-auto">
              {secondary.label}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </ButtonLink>
          )}
        </div>
      </Reveal>
    </section>
  );
}

export function LvSectionHeading({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: string }) {
  return (
    <div className="mx-auto mb-10 flex max-w-2xl flex-col items-center gap-3 text-center">
      {eyebrow && <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gl-purple-accent">{eyebrow}</span>}
      <h2 className="text-balance text-3xl font-bold tracking-tight text-gl-ink sm:text-4xl">{title}</h2>
      {intro && <p className="max-w-2xl text-pretty text-base leading-relaxed text-gl-ink-soft">{intro}</p>}
    </div>
  );
}

export type LvCard = { icon: LucideIcon; title: string; body: string; points?: string[]; tag?: string };

const ICON_TONES = [
  "bg-gl-blue-light text-gl-blue-accent",
  "bg-gl-purple-light text-gl-purple-accent",
  "bg-gl-pink-light text-gl-pink-accent",
  "bg-gl-gold-light text-gl-gold-accent",
];

export function LvCardGrid({ cards, columns = 3 }: { cards: LvCard[]; columns?: 2 | 3 | 4 }) {
  const cols = columns === 4 ? "sm:grid-cols-2 xl:grid-cols-4" : columns === 2 ? "md:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <div className={`grid grid-cols-1 gap-5 ${cols}`}>
      {cards.map(({ icon: Icon, title, body, points, tag }, i) => (
        <Reveal key={title} delay={Math.min(i, 5) * 0.05} className="h-full">
          <article className="glass-panel flex h-full flex-col items-center gap-3 rounded-[28px] p-6 text-center sm:p-7">
            <span className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${ICON_TONES[i % ICON_TONES.length]}`}>
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <h3 className="text-lg font-semibold tracking-tight text-gl-ink">{title}</h3>
            <p className="text-sm leading-relaxed text-gl-ink-soft">{body}</p>
            {points && points.length > 0 && (
              <ul className="mt-1 w-full space-y-2 text-left">
                {points.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-[13px] leading-relaxed text-gl-ink-soft">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gl-success" aria-hidden />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            )}
            {tag && (
              <StatusPill tone="purple" className="mt-auto">
                {tag}
              </StatusPill>
            )}
          </article>
        </Reveal>
      ))}
    </div>
  );
}

export function LvSteps({ steps }: { steps: { title: string; body: string; tag?: string }[] }) {
  return (
    <ol className="mx-auto flex max-w-3xl flex-col gap-4">
      {steps.map((s, i) => (
        <li key={s.title}>
          <Reveal delay={Math.min(i, 5) * 0.05} className="surface flex gap-4 rounded-[24px] p-5 sm:p-6">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gl-navy font-mono text-sm font-medium text-white">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-semibold tracking-tight text-gl-ink">{s.title}</h3>
                {s.tag && <StatusPill tone="success">{s.tag}</StatusPill>}
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-gl-ink-soft">{s.body}</p>
            </div>
          </Reveal>
        </li>
      ))}
    </ol>
  );
}

export function LvCta({ title, body }: { title: string; body: string }) {
  return (
    <section>
      <Reveal className="glass-panel relative overflow-hidden rounded-[32px] px-6 py-12 text-center sm:px-12 sm:py-16">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_20%,rgba(231,243,255,0.9),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(241,236,255,0.9),transparent_45%)]" />
        <h2 className="text-balance text-3xl font-bold tracking-tight text-gl-ink sm:text-4xl">{title}</h2>
        <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-gl-ink-soft">{body}</p>
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <ButtonLink href="/logic/new" size="lg" className="w-full sm:w-auto">
            <Sparkles className="h-4 w-4" aria-hidden /> Try Logic Super Intelligence
          </ButtonLink>
          <ButtonLink href="/book-consultation?topic=Logic%20Voice" variant="secondary" size="lg" className="w-full sm:w-auto">
            Book Consultation — ₹49
          </ButtonLink>
        </div>
      </Reveal>
    </section>
  );
}

export function LvPage({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-6xl space-y-20 px-4 pb-24 sm:space-y-24 sm:px-6 lg:px-8">{children}</div>;
}
