"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Check, ChevronDown, LayoutDashboard, LifeBuoy, Loader2, Menu, PencilLine, X } from "lucide-react";
import { GLASS } from "@/components/glass/style";
import { stepOfSlug, todayOf, type StepSlug } from "@/lib/projects/steps";
import type { ProjectView } from "@/lib/projects/view";
import { stateWord } from "../logic";

type Steps = ProjectView["steps"];
export type Place = StepSlug | "correction" | "support";
interface Frame {
  /** The address of this project. */
  base: string;
  reference: string;
  viewer: ProjectView["viewer"];
  today: StepSlug;
  /** Leaves the present screen with a calm movement and opens the next one. */
  go: (to: Place) => void;
  /** The present screen is on its way out. */
  leaving: boolean;
  setSteps: (steps: Steps) => void;
}
const Context = createContext<Frame | null>(null);
export function useProject(): Frame {
  const frame = useContext(Context);
  if (!frame) throw new Error("useProject needs a ProjectFrame");
  return frame;
}

const TOP = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-semibold text-[var(--lit-navy,#0B2545)] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1565C0]";
const EXIT_MS = 220;
/** The website makes its base size smaller on phones. Here every field, button, margin and text keeps its size on every screen. */
const SAME_SIZE = "[--spacing:4px] [--text-xs:12px] [--text-sm:14px] [--text-base:16px] [--text-lg:18px] [--text-2xl:24px] [--text-4xl:36px] [&_.lit-btn-pay]:!text-[14px] [&_.lit-btn-consult]:!text-[14px] [&_.lit-btn-secondary]:!h-auto [&_.lit-btn-secondary]:!min-h-[48px] [&_.lit-btn-secondary]:!normal-case [&_.lit-btn-secondary]:!tracking-normal [&_.lit-btn-secondary]:!rounded-[12px] [&_.lit-btn-secondary_.truncate]:!whitespace-normal [&_.lit-btn-secondary_.truncate]:[overflow-wrap:anywhere]";
/** "Open in a new tab" stays possible; a normal tap moves calmly. */
const plain = (e: React.MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);

export function ProjectFrame({ base, reference, title, viewer, steps: first, children }: { base: string; reference: string; title: string; viewer: ProjectView["viewer"]; steps: Steps; children: ReactNode }) {
  const router = useRouter();
  const place = useSelectedLayoutSegment();
  const [steps, setSteps] = useState(first);
  const [leaving, setLeaving] = useState(false);
  const [pending, start] = useTransition();
  const [open, setOpen] = useState<"menu" | "steps" | null>(null);
  const top = useRef<HTMLElement>(null);
  const today = todayOf(steps);
  const here = stepOfSlug(place ?? "");
  const shown = here ?? today;
  const finished = steps.filter((s) => s.state === "done" || s.state === "not_needed").length;
  const said = here ? `Step ${here.number} of 9: ${here.title}` : place === "support" ? "Support" : "Request a correction";

  const go = useCallback((to: Place) => {
    setOpen(null);
    setLeaving(true);
    window.setTimeout(() => start(() => {
      if (to === place) router.refresh();
      else router.push(`${base}/${to}`, { scroll: false });
    }), EXIT_MS);
  }, [base, place, router]);

  // The next screen is there, or the old one is still right: show it.
  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending) setLeaving(false);
    wasPending.current = pending;
  }, [pending]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    const tap = (e: PointerEvent) => { if (!top.current?.contains(e.target as Node)) setOpen(null); };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", tap);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", tap); };
  }, [open]);

  const frame = useMemo<Frame>(() => ({ base, reference, viewer, today: today.slug, go, leaving, setSteps }), [base, go, leaving, reference, today.slug, viewer]);
  const move = (to: Place) => (e: React.MouseEvent) => {
    if (!plain(e)) return;
    e.preventDefault();
    if (to !== place) go(to); else setOpen(null);
  };
  const pages = [
    { to: "correction" as const, label: "Request a correction", icon: PencilLine },
    { to: "support" as const, label: "Support", icon: LifeBuoy },
  ];
  const links = (row: string) => (
    <>
      {pages.map((p) => <Link key={p.to} href={`${base}/${p.to}`} prefetch={false} onClick={move(p.to)} aria-current={place === p.to ? "page" : undefined} className={`${TOP} ${row} ${place === p.to ? "bg-white" : ""}`}><p.icon className="h-4 w-4 text-[#1565C0]" aria-hidden />{p.label}</Link>)}
      <Link href="/client/dashboard" prefetch={false} className={`${TOP} ${row}`}><LayoutDashboard className="h-4 w-4 text-[#1565C0]" aria-hidden />My workspace</Link>
    </>
  );

  return (
    <Context.Provider value={frame}>
      <div className={`relative min-h-dvh overflow-hidden bg-[#EEF4FB] text-slate-900 [color-scheme:light] ${SAME_SIZE}`}>
        <div aria-hidden className="pointer-events-none absolute inset-0"><div className="absolute -left-32 -top-24 h-96 w-96 rounded-full bg-[#8EC5FF]/45 blur-3xl" /><div className="absolute -right-32 top-1/3 h-[28rem] w-[28rem] rounded-full bg-[#C4B5FD]/40 blur-3xl" /><div className="absolute -bottom-32 left-1/4 h-96 w-96 rounded-full bg-[#A7F3D0]/35 blur-3xl" /></div>
        {viewer !== "client" ? <p className="relative z-20 bg-[#0B2545] px-4 py-1.5 text-center text-xs font-semibold text-white">{viewer === "admin" ? "You look at this as Admin" : "You look at this as staff"}</p> : null}

        <header ref={top} className={`relative z-20 !border-x-0 !border-t-0 ${GLASS}`}>
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6">
            <div className="flex min-h-[68px] items-center gap-3 py-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- the round company logo, the same file as in our documents */}
              <img src="/images/logos/circular/lit-company-uploaded.png" alt="Logic Intelligence Technologies" width={44} height={44} className="h-11 w-11 shrink-0 rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-white object-cover" />
              <p className="line-clamp-2 min-w-0 flex-1 text-[15px] font-bold leading-snug text-[var(--lit-navy,#0B2545)] [overflow-wrap:anywhere]" title={title}>{title}</p>
              <nav aria-label="Project" className="hidden shrink-0 items-center gap-1 lg:flex">{links("")}</nav>
              <button type="button" onClick={() => setOpen(open === "menu" ? null : "menu")} aria-expanded={open === "menu"} aria-label={open === "menu" ? "Close the menu" : "Open the menu"} className={`${TOP} w-11 shrink-0 border border-[var(--lit-border-light,#DFE7EF)] bg-white/80 !px-0 lg:hidden`}>{open === "menu" ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}</button>
            </div>
            {open === "menu" ? <nav aria-label="Project" className="grid gap-1 border-t border-[#0B2545]/10 py-2 lg:hidden">{links("min-h-12 !justify-start")}</nav> : null}

            {/* Tablet and wider: the line from 1 to 9 */}
            <ol aria-label="The nine steps" className="hidden grid-cols-9 border-t border-[#0B2545]/10 pb-3 pt-3 md:grid">
              {steps.map((s, i) => {
                const done = s.state === "done" || s.state === "not_needed", now = s.key === today.key && !done, on = s.slug === place;
                const inner = (
                  <>
                    <span className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition-colors duration-300 ${s.state === "done" ? "bg-emerald-600 text-white" : done ? "bg-slate-300 text-slate-700" : now ? "bg-[#1565C0] text-white" : "border border-slate-300 bg-white text-slate-500"} ${on ? "ring-4 ring-[#1565C0]/25" : ""}`}>{s.state === "done" ? <Check className="h-4 w-4" aria-hidden /> : s.number}</span>
                    <span className={`mt-1.5 block text-[11px] leading-tight tracking-tight lg:text-xs lg:tracking-normal ${on || now ? "font-bold text-[var(--lit-navy,#0B2545)]" : "font-medium text-slate-600"}`}>{s.title}</span>
                    <span className="sr-only">{`, step ${s.number}, ${stateWord(s.state)}`}</span>
                  </>
                );
                const box = "relative flex min-h-[72px] flex-col items-center rounded-xl px-1 text-center";
                return (
                  <li key={s.key} className="relative">
                    {i ? <span aria-hidden className={`absolute right-1/2 top-[15px] h-0.5 w-full transition-colors duration-300 ${done || now ? "bg-emerald-500" : "bg-slate-300"}`} /> : null}
                    {s.state === "locked" ? <span className={box}>{inner}</span> : <Link href={`${base}/${s.slug}`} prefetch={false} onClick={move(s.slug)} aria-current={on ? "step" : undefined} className={`${box} focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1565C0]`}>{inner}</Link>}
                  </li>
                );
              })}
            </ol>

            {/* Phone: one line of text and a thin bar. A tap shows all nine steps. */}
            <div className="border-t border-[#0B2545]/10 md:hidden">
              <button type="button" onClick={() => setOpen(open === "steps" ? null : "steps")} aria-expanded={open === "steps"} className="flex min-h-11 w-full items-center justify-between gap-2 py-1.5 text-left text-sm font-semibold text-[var(--lit-navy,#0B2545)] focus-visible:outline-2 focus-visible:outline-[#1565C0]">
                <span>{`Step ${shown.number} of 9: ${shown.title}`}</span><ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open === "steps" ? "rotate-180" : ""}`} aria-hidden />
              </button>
              <div role="progressbar" aria-label="Finished steps" aria-valuemin={0} aria-valuemax={9} aria-valuenow={finished} className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-300/70"><div className="h-full rounded-full bg-[#1565C0] transition-[width] duration-300" style={{ width: `${(finished / 9) * 100}%` }} /></div>
              {open === "steps" ? (
                <ol className="grid gap-1 pb-3">
                  {steps.map((s) => {
                    const row = (
                      <>
                        <span aria-hidden className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.state === "done" ? "bg-emerald-600 text-white" : s.key === today.key ? "bg-[#1565C0] text-white" : "border border-slate-300 bg-white text-slate-500"}`}>{s.state === "done" ? <Check className="h-3.5 w-3.5" /> : s.number}</span>
                        <span className="min-w-0 flex-1">{s.title}</span>
                        <span className="shrink-0 text-xs font-medium text-slate-500">{s.state === "waiting" ? "Our turn" : stateWord(s.state)}</span>
                      </>
                    );
                    const box = "flex min-h-11 items-center gap-3 rounded-xl px-2 text-sm font-semibold text-[var(--lit-navy,#0B2545)]";
                    return <li key={s.key}>{s.state === "locked" ? <span className={box}>{row}</span> : <Link href={`${base}/${s.slug}`} prefetch={false} onClick={move(s.slug)} aria-current={s.slug === place ? "step" : undefined} className={`${box} ${s.slug === place ? "bg-white" : "hover:bg-white/70"}`}>{row}</Link>}</li>;
                  })}
                </ol>
              ) : null}
            </div>
          </div>
        </header>
        <p aria-live="polite" className="sr-only">{said}</p>

        <main id="main-content" className="relative z-10 px-4 pb-14 pt-8 sm:px-6 sm:pt-12">
          {leaving && pending ? <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="absolute inset-x-0 top-24 flex justify-center"><Loader2 className="h-7 w-7 animate-spin text-[#1565C0]" aria-label="The next page is opening" /></motion.div> : null}
          <div className="mx-auto w-full max-w-[760px]">{children}</div>
        </main>
      </div>
    </Context.Provider>
  );
}

/**
 * One screen: the heading, one sentence and the content. After an action it goes out to the left and the next one
 * comes in from the right, and the heading of the new screen gets the focus. The header stands still.
 */
export function Slide({ kicker, title, sentence, children }: { kicker?: string; title: string; sentence: ReactNode; children: ReactNode }) {
  const { leaving } = useProject();
  const calm = useReducedMotion();
  /** This screen came after an action. While the old one is still marked as leaving, the new one is already on its way in. */
  const [moved] = useState(leaving);
  const [settled, setSettled] = useState(!leaving);
  if (!leaving && !settled) setSettled(true);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!moved) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [moved]);
  const out = leaving && settled;
  return (
    <motion.div
      initial={moved ? { opacity: 0, x: calm ? 0 : 56 } : false}
      animate={out ? { opacity: 0, x: calm ? 0 : -56 } : { opacity: 1, x: 0 }}
      transition={{ duration: out ? EXIT_MS / 1000 : 0.28, ease: "easeOut" }}
      inert={out}
    >
      <div className="text-center">
        {kicker ? <p className="hidden text-sm font-semibold text-[#1565C0] md:block">{kicker}</p> : null}
        <h1 ref={heading} tabIndex={-1} className="mt-1 text-balance text-[28px] font-bold leading-tight text-[var(--lit-navy,#0B2545)] outline-none [overflow-wrap:anywhere] sm:text-[34px]">{title}</h1>
        <p className="mx-auto mt-2 max-w-xl text-pretty text-[15px] leading-relaxed text-slate-700">{sentence}</p>
      </div>
      <div className="mt-6 space-y-4 sm:mt-8 sm:space-y-5">{children}</div>
    </motion.div>
  );
}

export function BackToToday() {
  const { base, today, go } = useProject();
  return <div className="flex justify-center"><Link href={`${base}/${today}`} prefetch={false} onClick={(e) => { if (plain(e)) { e.preventDefault(); go(today); } }} className="lit-btn-consult w-full sm:w-auto"><ArrowLeft className="h-4 w-4" aria-hidden />Back to today’s step</Link></div>;
}
