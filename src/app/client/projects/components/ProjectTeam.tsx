import { CARD, HEAD } from "@/components/glass/style";
import { getDeliveryTeamForClientProject } from "@/lib/collaboration/project-collaboration-service";

/** Who works on this project. Nothing is shown until somebody is assigned. */
export async function ProjectTeam({ projectId }: { projectId: string }) {
  const team = await getDeliveryTeamForClientProject(projectId);
  if (!team.length) return null;
  return (
    <section className={CARD}>
      <h2 className={HEAD}>Who works for you</h2>
      <ul className="mt-4 grid auto-rows-fr gap-3 sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2">
        {team.map((person) => {
          const photo = person.portraitUrl || person.avatarUrl;
          return (
            <li key={person.userId} className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/60 p-4">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element -- a picture of our own storage
                <img src={photo} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-full border border-[var(--lit-border-light,#DFE7EF)] object-cover" />
              ) : <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#E3F2FD] text-base font-bold text-[#1565C0]">{person.name.slice(0, 1).toUpperCase()}</span>}
              <div className="min-w-0 [overflow-wrap:anywhere]"><p className="text-[15px] font-semibold leading-snug text-[var(--lit-navy,#0B2545)]">{person.name}</p><p className="mt-0.5 text-sm leading-snug text-slate-600">{person.role}</p></div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
