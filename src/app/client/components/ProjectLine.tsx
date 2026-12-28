/** The nine steps of a project as one thin line, for the workspace. */
export function ProjectLine({ number, title, finished }: { number: number; title: string; finished: boolean }) {
  const done = finished ? 9 : number - 1;
  return (
    <div className="mt-5">
      <p className="text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{finished ? "All nine steps are done" : `Step ${number} of 9: ${title}`}</p>
      <div role="img" aria-label={`${done} of 9 steps are done`} className="mt-2 grid grid-cols-9 gap-1.5">
        {Array.from({ length: 9 }, (_, i) => <span key={i} className={`h-2 rounded-full ${i < done ? "bg-emerald-600" : i === done ? "bg-[#1565C0]" : "bg-[var(--lit-border-light,#DFE7EF)]"}`} />)}
      </div>
    </div>
  );
}
