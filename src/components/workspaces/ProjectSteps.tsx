import { AdminPill } from "@/components/portal/ui";
import { STEPS, stateOf, type StepState } from "@/lib/projects/steps";

const WORD: Readonly<Record<StepState, string>> = { open: "The client's turn", change: "The client's turn", waiting: "Our turn", done: "Finished", not_needed: "Not needed", locked: "Later" };
const TONE = { open: "blue", change: "blue", waiting: "amber", done: "green", not_needed: "neutral", locked: "neutral" } as const;

/** The nine steps of a project for staff: only where it stands, without prices, answers or contract. */
export function ProjectSteps({ rows }: { rows: ReadonlyArray<{ key: string; status: string }> }) {
  return (
    <ol className="grid auto-rows-fr gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {STEPS.map((s) => {
        const state = stateOf(rows.find((r) => r.key === s.key)?.status ?? "locked", s.key), money = s.key === "initial-invoice" || s.key === "final-payment";
        return (
          <li key={s.key} className="flex min-w-0 flex-col gap-2 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 break-words text-sm font-bold text-[var(--lit-navy,#0B2545)]">{s.number}. {s.title}</p>
              <AdminPill tone={TONE[state]}>{WORD[state]}</AdminPill>
            </div>
            <p className="text-xs text-[var(--lit-text-muted,#52677C)]">{money ? "Prices and payments are only for the founder." : s.sentence}</p>
          </li>
        );
      })}
    </ol>
  );
}
