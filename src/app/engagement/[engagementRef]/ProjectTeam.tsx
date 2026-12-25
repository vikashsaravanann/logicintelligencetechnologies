import { getDeliveryTeamForClientProject } from "@/lib/collaboration/project-collaboration-service";

/** Who works on this project. Nothing is shown until someone is assigned. */
export async function ProjectTeam({ engagementId }: { engagementId: string }) {
  const team = await getDeliveryTeamForClientProject(engagementId);
  if (!team.length) return null;
  return (
    <section aria-labelledby="project-team" className="rounded-3xl border border-[#DFE7EF] bg-white p-5 shadow-2xs sm:p-6">
      <h2 id="project-team" className="text-base font-bold text-[#0B2545]">Your project team</h2>
      <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {team.map((person) => {
          const photo = person.portraitUrl || person.avatarUrl;
          return (
            <li key={person.userId} className="flex items-start gap-3.5 rounded-2xl border border-[#DFE7EF] bg-[#F7F9FC] p-4">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="" width={48} height={60} className="aspect-[4/5] w-12 shrink-0 rounded-lg border border-[#DFE7EF] object-cover" />
              ) : (
                <span aria-hidden className="grid aspect-[4/5] w-12 shrink-0 place-items-center rounded-lg bg-slate-200 text-sm font-bold text-[#0B2545]">{person.name.slice(0, 1).toUpperCase()}</span>
              )}
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0B2545]">{person.name}</p>
                <p className="text-xs text-[#52677C]">{person.role}{person.isPrimaryLead ? " (team lead)" : ""}</p>
                {person.skills.length ? <p className="mt-1.5 text-xs leading-relaxed text-[#52677C]">{person.skills.join(", ")}</p> : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
