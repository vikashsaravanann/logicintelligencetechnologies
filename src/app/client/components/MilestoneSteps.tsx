import Link from "next/link";
import { ENGAGEMENT_STEPS, isStageDone, type EngagementStage, type EngagementStep } from "@/lib/engagements/types";

export type StepState = "done" | "action" | "team" | "later";

/** Where one of the client's steps stands, and the stage to open for it. */
export function stepState(step: EngagementStep, stages: ReadonlyArray<Pick<EngagementStage, "stage_key" | "status">>) {
  const own = step.stageKeys.map((key) => stages.find((s) => s.stage_key === key)).filter((s): s is Pick<EngagementStage, "stage_key" | "status"> => Boolean(s));
  const open = own.find((s) => !isStageDone(s.status));
  const state: StepState = own.length === step.stageKeys.length && !open
    ? "done"
    : !open || open.status === "locked"
      ? "later"
      : ["submitted", "under_review", "verification_pending", "customer_claimed_paid"].includes(open.status)
        ? "team"
        : "action";
  return { state, stageKey: (open ?? own[0])?.stage_key ?? step.stageKeys[0] };
}

const LOOK: Record<StepState, { label: string; pill: string; box: string }> = {
  done: { label: "Done", pill: "bg-emerald-50 text-emerald-800", box: "border-emerald-200 bg-white" },
  action: { label: "Your turn", pill: "bg-[#EFF6FF] text-[#1565C0]", box: "border-[#1565C0] bg-white" },
  team: { label: "With our team", pill: "bg-amber-50 text-amber-800", box: "border-amber-200 bg-white" },
  later: { label: "Later", pill: "bg-slate-100 text-slate-600", box: "border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)]" },
};

/** The nine steps as boxes of one size. Without a project they are a preview and cannot be opened. */
export function MilestoneSteps({ engagementRef, stages = [] }: { engagementRef?: string; stages?: ReadonlyArray<Pick<EngagementStage, "stage_key" | "status">> }) {
  return (
    <ol className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {ENGAGEMENT_STEPS.map((step) => {
        const { state, stageKey } = stepState(step, stages);
        const look = LOOK[engagementRef ? state : "later"];
        const body = (
          <>
            <span className="flex items-center justify-between gap-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-white text-xs font-bold text-[var(--lit-navy,#0B2545)]">{step.step}</span>
              {engagementRef ? <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${look.pill}`}>{look.label}</span> : null}
            </span>
            <span className="mt-3 block break-words text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{step.title}</span>
            <span className="mt-1 block text-xs leading-relaxed text-[var(--lit-text-muted,#52677C)]">{step.summary}</span>
          </>
        );
        const box = `flex h-full min-w-0 flex-col rounded-2xl border p-4 ${look.box}`;
        return (
          <li key={step.step} className="min-w-0">
            {engagementRef ? (
              <Link href={`/engagement/${engagementRef}/${stageKey}`} className={`${box} transition hover:shadow-sm`}>{body}</Link>
            ) : (
              <div className={box}>{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
