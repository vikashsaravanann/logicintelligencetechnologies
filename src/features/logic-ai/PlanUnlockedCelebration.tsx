"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Crown, Gem, Rocket, Sparkles, Building2 } from "lucide-react";

type Tier = "plus" | "pro" | "max" | "enterprise";

const THEMES: Record<Tier, { name: string; colors: string[]; gradient: string; icon: typeof Crown; unlocked: string[]; line: string }> = {
  plus: {
    name: "Plus",
    colors: ["#38BDF8", "#7DD3FC", "#0EA5E9", "#E0F2FE"],
    gradient: "linear-gradient(135deg,#7DD3FC 0%,#0EA5E9 100%)",
    icon: Sparkles,
    line: "More room for everyday writing, planning and questions.",
    unlocked: ["Logic Cadence 0.1", "4× more usage", "Up to 5 custom assistants", "Faster session resets"],
  },
  pro: {
    name: "Pro",
    colors: ["#3B82F6", "#6366F1", "#818CF8", "#38BDF8"],
    gradient: "linear-gradient(135deg,#38BDF8 0%,#6366F1 100%)",
    icon: Rocket,
    line: "The full Logic Super Intelligence toolkit is yours.",
    unlocked: ["Logic Symphony 0.1", "Personal Intelligence and memory", "Deep Research", "Voice, Task and Browser settings", "10× more usage"],
  },
  max: {
    name: "Max",
    colors: ["#8B5CF6", "#A855F7", "#F59E0B", "#FCD34D", "#6366F1"],
    gradient: "linear-gradient(135deg,#6366F1 0%,#A855F7 50%,#F59E0B 100%)",
    icon: Crown,
    line: "Everything in Logic Super Intelligence, unlocked at the highest limits.",
    unlocked: ["All three models, including Logic Symphony 0.1", "Personal Intelligence and memory", "Deep Research and Canvas", "Voice, Task and Browser settings", "Unlimited custom assistants", "Highest usage limits"],
  },
  enterprise: {
    name: "Enterprise",
    colors: ["#0B2545", "#94A3B8", "#CBD5E1", "#38BDF8"],
    gradient: "linear-gradient(135deg,#0B2545 0%,#64748B 100%)",
    icon: Building2,
    line: "Your organisation's Logic Super Intelligence is ready.",
    unlocked: ["All three models", "Personal Intelligence and memory", "Deep Research and Canvas", "Agreed organisation limits"],
  },
};

/**
 * Full-screen "plan unlocked" moment: the badge pops in, a burst in the plan's
 * colours, confetti, then each unlocked feature ticks in.
 */
export function PlanUnlockedCelebration({ planId, onDone }: { planId: string; onDone: () => void }) {
  const tier = (["plus", "pro", "max", "enterprise"].includes(planId) ? planId : "pro") as Tier;
  const t = THEMES[tier];
  const Icon = t.icon;
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onDone();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onDone]);

  const pieces = useMemo(
    () =>
      Array.from({ length: tier === "max" ? 90 : tier === "enterprise" ? 36 : 60 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 15) * 0.09,
        dur: 2.4 + ((i * 13) % 10) / 6,
        dx: ((i * 53) % 160) - 80,
        rot: 360 + ((i * 97) % 540),
        color: t.colors[i % t.colors.length],
        w: 6 + (i % 4) * 2,
        round: i % 3 === 0,
      })),
    [tier, t.colors],
  );

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-hidden p-4" role="dialog" aria-modal="true" aria-label={`Welcome to ${t.name}`}>
      <div className="lit-fade absolute inset-0 bg-[#0B1220]/55 backdrop-blur-md" onClick={onDone} aria-hidden />
      {!reduced ? (
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {pieces.map((p, i) => (
            <span
              key={i}
              className="absolute top-0 block"
              style={{
                left: `${p.left}%`,
                width: p.w,
                height: p.round ? p.w : p.w * 1.8,
                borderRadius: p.round ? 999 : 2,
                background: p.color,
                animation: `lit-ws-fall ${p.dur}s cubic-bezier(.2,.6,.4,1) ${p.delay}s both`,
                ["--dx" as string]: `${p.dx}px`,
                ["--rot" as string]: `${p.rot}deg`,
              }}
            />
          ))}
        </div>
      ) : null}

      <div className="lit-sheet relative w-full max-w-md overflow-hidden rounded-[32px] bg-white p-7 text-center shadow-[0_40px_120px_-30px_rgba(0,0,0,0.6)] sm:p-9">
        <div className="pointer-events-none absolute inset-x-0 -top-24 h-64 opacity-25 blur-3xl" style={{ background: t.gradient }} aria-hidden />
        <div className="relative mx-auto grid h-24 w-24 place-items-center">
          {!reduced ? (
            <>
              <span className="absolute inset-0 rounded-full" style={{ background: t.gradient, animation: "lit-ws-burst 1.4s ease-out 0.15s both" }} aria-hidden />
              <span className="absolute inset-0 rounded-full" style={{ background: t.gradient, animation: "lit-ws-burst 1.4s ease-out 0.55s both" }} aria-hidden />
            </>
          ) : null}
          <span className="relative grid h-24 w-24 place-items-center rounded-[28px] text-white shadow-xl" style={{ background: t.gradient, animation: reduced ? undefined : "lit-ws-badge 700ms cubic-bezier(.2,.9,.3,1.3) both" }}>
            <Icon className="h-11 w-11" />
            {tier === "max" ? (
              <span className="pointer-events-none absolute inset-0 rounded-[28px] bg-[linear-gradient(110deg,transparent_30%,rgba(255,255,255,0.55)_50%,transparent_70%)] bg-[length:200%_100%] motion-safe:animate-[lit-ws-shimmer_2.4s_linear_infinite]" aria-hidden />
            ) : null}
          </span>
        </div>
        <p className="relative mt-6 text-[12px] font-bold uppercase tracking-[0.18em] text-[var(--lit-text-muted,#52677C)]">Payment confirmed · Plan active</p>
        <h2 className="relative mt-1.5 text-[clamp(1.7rem,6vw,2.2rem)] font-bold tracking-tight text-[var(--lit-ink,#0F172A)]">
          Welcome to <span className="bg-clip-text text-transparent" style={{ backgroundImage: t.gradient }}>{t.name}</span>
        </h2>
        <p className="relative mt-2 text-[15px] text-[var(--lit-text-muted,#52677C)]">{t.line}</p>
        <ul className="relative mx-auto mt-6 max-w-xs space-y-2.5 text-left">
          {t.unlocked.map((u, i) => (
            <li key={u} className="flex items-center gap-3 text-[14.5px] text-[var(--lit-ink,#0F172A)]" style={{ animation: reduced ? undefined : `lit-ws-row 380ms ease-out ${0.7 + i * 0.16}s both` }}>
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-white" style={{ background: t.gradient }}>
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
              <span>{u} <span className="text-[12px] font-semibold text-emerald-600">unlocked</span></span>
            </li>
          ))}
        </ul>
        <button type="button" onClick={onDone} autoFocus className="relative mt-7 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15.5px] font-semibold text-white shadow-lg transition-transform hover:scale-[1.02]" style={{ background: t.gradient }}>
          <Gem className="h-4 w-4" /> Start exploring
        </button>
      </div>
    </div>
  );
}
