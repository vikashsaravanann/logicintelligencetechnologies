"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CircleMinus, Clock, Lock } from "lucide-react";
import { CARD } from "@/components/glass/style";
import { stepOfSlug, type StepSlug } from "@/lib/projects/steps";
import type { ProjectView } from "@/lib/projects/view";
import { getClientSupabase } from "@/lib/supabase/client";
import { dayText, looksForNews, newsFrom, screenOf, type Screen, type StageRow } from "../logic";
import { AgreementStep, PaymentStep, QuotationStep } from "./ContractSteps";
import { OnboardingForm, OnboardingRead, PlanStep } from "./OnboardingStep";
import { Notice, TEXT } from "./parts";
import { BackToToday, Slide, useProject } from "./ProjectFrame";
import { RequirementsForm, RequirementsRead } from "./RequirementsStep";
import { DeliveryStep, DevelopmentStep, HandoverStep } from "./WorkSteps";

const EVERY = 20_000;
/** While something can happen without the client, the page looks for news every 20 seconds and moves on by itself. */
function useNews(view: ProjectView, slug: StepSlug, on: boolean) {
  const { go, leaving } = useProject();
  const before = useRef<string | null>(null);
  useEffect(() => {
    if (!on || leaving) return;
    let gone = false, last = 0, running = false;
    const lookAt = async () => {
      if (document.visibilityState !== "visible" || running) return;
      running = true; last = Date.now();
      const { data } = await getClientSupabase().from("engagement_stages").select("stage_key, status, updated_at").eq("engagement_id", view.id);
      running = false;
      if (gone) return;
      const news = newsFrom((data ?? []) as StageRow[], view.steps, slug, before.current);
      before.current = news.mark || null;
      if (news.act !== "none") go(news.act === "again" ? slug : news.act);
    };
    const timer = setInterval(() => void lookAt(), EVERY);
    // Back in this tab, for example after a payment: look at once.
    const back = () => { if (Date.now() - last > 3_000) void lookAt(); };
    document.addEventListener("visibilitychange", back);
    return () => { gone = true; clearInterval(timer); document.removeEventListener("visibilitychange", back); };
  }, [go, leaving, on, slug, view.id, view.steps]);
}

const HEADING: Partial<Record<Screen, string>> = { waiting: "We are working on it", plan: "The plan of the work" };
/** team: the people who work on the project, made on the server. */
export function StepScreen({ view, slug, team }: { view: ProjectView; slug: StepSlug; team?: ReactNode }) {
  const { setSteps } = useProject();
  useEffect(() => setSteps(view.steps), [setSteps, view.steps]);
  const screen = screenOf(view, slug), step = view.steps.find((s) => s.slug === slug) ?? { ...stepOfSlug(slug)!, state: "locked" as const, note: null, doneAt: null };
  const isToday = view.today.slug === slug;
  useNews(view, slug, isToday && looksForNews(screen, slug));
  const sentence = screen === "waiting" ? "You do not have to do anything now."
    : screen === "locked" ? "This step opens later. We tell you by email when it is your turn."
      : screen === "not_needed" ? "This step is not needed for your project."
        : screen === "private" ? "Prices and contracts are only for the client and for the Admin."
          : screen === "done" ? (step.doneAt ? `This step was finished on ${dayText(step.doneAt)}.` : "This step is finished.")
            : screen === "plan" ? "What we build, in which order, and until when." : step.sentence;
  return (
    <Slide key={`${slug}-${screen}`} kicker={`Step ${step.number} of 9${HEADING[screen] ? `: ${step.title}` : ""}`} title={HEADING[screen] ?? step.title} sentence={sentence}>
      {screen === "form" && step.state === "change" && step.note ? <Notice tone="wait" title="We need something more from you">{step.note}</Notice> : null}
      <Content view={view} slug={slug} screen={screen} waiting={step.waiting} team={team} />
      {isToday ? null : <BackToToday />}
    </Slide>
  );
}

function Content({ view, slug, screen, waiting, team }: { view: ProjectView; slug: StepSlug; screen: Screen; waiting: string; team?: ReactNode }) {
  if (screen === "locked" || screen === "not_needed" || screen === "private") return <div className={`${CARD} flex justify-center py-12`}>{screen === "not_needed" ? <CircleMinus className="h-10 w-10 text-[#1565C0]/60" aria-hidden /> : <Lock className="h-10 w-10 text-[#1565C0]/60" aria-hidden />}</div>;
  if (screen === "waiting") return <Waiting text={waiting} />;
  if (screen === "plan") return <PlanStep view={view} />;
  const read = screen === "done";
  switch (slug) {
    case "requirements": return read ? <RequirementsRead view={view} /> : <RequirementsForm view={view} />;
    case "quotation": return <QuotationStep view={view} read={read} />;
    case "agreement": return <AgreementStep view={view} read={read} />;
    case "advance-payment": return <PaymentStep view={view} half="first" />;
    case "onboarding": return read ? <OnboardingRead view={view} /> : <OnboardingForm view={view} />;
    case "development": return <DevelopmentStep view={view} read={read} team={team} />;
    case "delivery": return <DeliveryStep view={view} read={read} />;
    case "final-payment": return <PaymentStep view={view} half="second" />;
    case "handover": return <HandoverStep view={view} read={read} />;
  }
}

function Waiting({ text }: { text: string }) {
  return (
    <section role="status" className={`${CARD} flex min-h-[320px] flex-col items-center justify-center text-center`}>
      <span aria-hidden className="relative flex h-24 w-24 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-[#1565C0]/10 motion-safe:animate-[ping_2.6s_ease-out_infinite]" />
        <span className="relative flex h-20 w-20 items-center justify-center rounded-full border border-white/80 bg-white text-[#1565C0] shadow-[0_8px_30px_rgba(11,37,69,0.08)]"><Clock className="h-8 w-8" /></span>
      </span>
      <h2 className="mt-6 text-lg font-bold text-[var(--lit-navy,#0B2545)]">What happens next</h2>
      <p className={`mx-auto mt-2 max-w-lg text-pretty ${TEXT}`}>{text}</p>
      <p className="mt-4 text-xs text-slate-600">You can close this page. It also goes on by itself.</p>
    </section>
  );
}
