import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";

/** Shared building blocks for the Logic Voice pages, in LIT design. */

export function LvHero({
  eyebrow,
  title,
  intro,
  primary = { href: "/logic/new", label: "Try Logic AI" },
  secondary,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  primary?: { href: string; label: string };
  secondary?: { href: string; label: string };
}) {
  return (
    <section className="mx-auto flex max-w-3xl flex-col items-center gap-4 pt-10 text-center sm:pt-16">
      <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1565C0] sm:text-xs">
        <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
        {eyebrow}
        <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
      </span>
      <h1 className="text-balance text-3xl font-extrabold leading-[1.1] tracking-tight text-[#121826] sm:text-5xl">{title}</h1>
      <p className="max-w-2xl text-pretty text-sm leading-relaxed text-[#52677C] sm:text-base">{intro}</p>
      <div className="flex w-full flex-col items-center justify-center gap-3 pt-2 sm:w-auto sm:flex-row">
        <Link
          href={primary.href}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--lit-navy,#0B2545)] px-7 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-[#1565C0] sm:w-auto"
        >
          <Sparkles className="h-4 w-4 text-[#45D9D2]" aria-hidden />
          {primary.label}
        </Link>
        {secondary && (
          <Link
            href={secondary.href}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-7 text-xs font-bold uppercase tracking-wider text-[#121826] transition-colors hover:bg-slate-50 sm:w-auto"
          >
            {secondary.label}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        )}
      </div>
    </section>
  );
}

export function LvSectionHeading({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: string }) {
  return (
    <div className="mx-auto mb-8 flex max-w-2xl flex-col items-center gap-2 text-center sm:mb-10">
      {eyebrow && <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1565C0]">{eyebrow}</span>}
      <h2 className="text-balance text-2xl font-extrabold tracking-tight text-[#121826] sm:text-3xl">{title}</h2>
      {intro && <p className="text-pretty text-sm leading-relaxed text-[#52677C] sm:text-base">{intro}</p>}
    </div>
  );
}

export type LvCard = { icon: LucideIcon; title: string; body: string; points?: string[]; tag?: string };

export function LvCardGrid({ cards, columns = 3 }: { cards: LvCard[]; columns?: 2 | 3 | 4 }) {
  const cols =
    columns === 4 ? "sm:grid-cols-2 xl:grid-cols-4" : columns === 2 ? "md:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <div className={`grid grid-cols-1 gap-4 sm:gap-5 ${cols}`}>
      {cards.map(({ icon: Icon, title, body, points, tag }) => (
        <article
          key={title}
          className="lit-liquid-glass flex h-full flex-col items-center gap-3 rounded-2xl border border-[#DFE7EF] bg-white p-6 text-center shadow-sm"
        >
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#E7F3FF] text-[#1565C0]">
            <Icon className="h-5 w-5" aria-hidden />
          </span>
          <h3 className="text-base font-bold text-[#121826] sm:text-lg">{title}</h3>
          <p className="text-sm leading-relaxed text-[#52677C]">{body}</p>
          {points && points.length > 0 && (
            <ul className="mt-1 w-full space-y-2 text-left">
              {points.map((p) => (
                <li key={p} className="flex items-start gap-2 text-[13px] leading-relaxed text-[#334155]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1FA9A2]" aria-hidden />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          )}
          {tag && (
            <span className="mt-auto inline-flex rounded-full border border-[#BFDBFE] bg-[#E7F3FF] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#1565C0]">
              {tag}
            </span>
          )}
        </article>
      ))}
    </div>
  );
}

export function LvSteps({ steps }: { steps: { title: string; body: string; tag?: string }[] }) {
  return (
    <ol className="mx-auto flex max-w-3xl flex-col gap-4">
      {steps.map((s, i) => (
        <li key={s.title} className="flex gap-4 rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-sm sm:p-6">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--lit-navy,#0B2545)] font-mono text-sm font-bold text-white">
            {i + 1}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-[#121826] sm:text-lg">{s.title}</h3>
              {s.tag && (
                <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#059669]">
                  {s.tag}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-[#52677C]">{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function LvCta({ title, body }: { title: string; body: string }) {
  return (
    <section className="rounded-3xl bg-[var(--lit-navy,#0B2545)] px-6 py-10 text-center text-white sm:px-10 sm:py-14">
      <h2 className="text-balance text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
      <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">{body}</p>
      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link href="/logic/new" className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-white px-7 text-xs font-bold uppercase tracking-wider text-[#0B2545] hover:bg-[#E7F3FF] sm:w-auto">
          <Sparkles className="h-4 w-4 text-[#1565C0]" aria-hidden /> Try Logic AI
        </Link>
        <Link href="/book-consultation?topic=Logic%20Voice" className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-white/30 px-7 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/10 sm:w-auto">
          Book Consultation — ₹49
        </Link>
      </div>
    </section>
  );
}

export function LvPage({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-6xl space-y-16 px-4 pb-20 sm:space-y-20 sm:px-6 lg:px-8">{children}</div>;
}
