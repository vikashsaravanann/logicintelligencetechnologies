import Link from "next/link";
import { AdminEmpty, AdminPageHeader, AdminPill, AdminSearch, AdminStat, AdminTabs, adminButton } from "../components/ui";
import { DeleteButton } from "../components/DeleteButton";
import { AdminBackLink } from "../components/AdminBackLink";
import { formatPaise } from "@/config/catalog";
import { formatIST } from "@/lib/format/datetime";
import { adminProjectPath } from "@/lib/projects/steps";
import { doneShare, filterProjects, sinceText, stepLabel, turnText, type ProjectFilter, type ProjectRow } from "@/lib/admin/projects-pure";

const BOX = "rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)]";
const MUTED = "text-[var(--lit-text-muted,#52677C)]", NAVY = "text-[var(--lit-navy,#0B2545)]";
const TONE = { mine: "amber", client: "blue", finished: "green", stopped: "neutral" } as const;
const WORD = { mine: "Your turn", client: "Client's turn", finished: "Finished", stopped: "Stopped" } as const;

/** The step with a thin line that shows how much is done. */
const Progress = ({ p }: { p: ProjectRow }) => (
  <div className="min-w-0">
    <p className={`break-words text-xs font-medium ${NAVY}`}>{p.turn === "finished" ? "All 9 steps are done" : stepLabel(p.step)}</p>
    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--lit-border-light,#DFE7EF)]" role="progressbar" aria-label="Finished steps" aria-valuemin={0} aria-valuemax={100} aria-valuenow={doneShare(p)}>
      <div className={`h-full rounded-full ${p.turn === "finished" ? "bg-emerald-500" : "bg-[#1565C0]"}`} style={{ width: `${doneShare(p)}%` }} />
    </div>
  </div>
);
const Who = ({ p }: { p: ProjectRow }) => (
  <div className="min-w-0">
    <Link href={adminProjectPath(p.id)} className={`block break-words font-semibold hover:text-[#1565C0] ${NAVY}`}>{p.business}</Link>
    <p className={`mt-0.5 break-words text-xs ${MUTED}`}>{p.title}</p>
  </div>
);
const Waiting = ({ p, now }: { p: ProjectRow; now: Date }) => (
  <div className="min-w-0">
    <AdminPill tone={TONE[p.turn]}>{WORD[p.turn]}</AdminPill>
    {p.turn === "mine" || p.turn === "client" ? <p className={`mt-1 break-words text-xs ${MUTED}`}>{turnText(p).replace(/^[^:]+: /, "").replace(/^./, (c) => c.toUpperCase())}, {sinceText(p.since, now)}</p> : null}
  </div>
);
const price = (p: ProjectRow) => (p.paise === null ? "Not agreed yet" : formatPaise(p.paise));

const TABS: ReadonlyArray<{ id: ProjectFilter; label: string }> = [{ id: "all", label: "All" }, { id: "mine", label: "My turn" }, { id: "client", label: "Client's turn" }, { id: "finished", label: "Finished" }];

/** The whole list page. */
export function ProjectsList({ rows, filter, search, now }: { rows: ProjectRow[]; filter: ProjectFilter; search: string; now: Date }) {
  const shown = filterProjects(rows, filter, search), count = (f: ProjectFilter) => filterProjects(rows, f, "").length;
  const running = rows.filter((r) => r.turn === "mine" || r.turn === "client"), worth = running.reduce((n, r) => n + (r.paise ?? 0), 0);
  const create = <Link href="/admin/projects/new" className={adminButton("primary")}>New project</Link>;
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader back={<AdminBackLink href="/admin/command-center" label="Dashboard" />} title="Projects" description="Every project, the step it is on, and what waits for you." actions={create} />

      <div className="grid auto-rows-fr grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat label="Your turn" value={count("mine")} hint="These wait for you" href="/admin/projects?show=mine" tone={count("mine") ? "warn" : "default"} />
        <AdminStat label="Client's turn" value={count("client")} hint="We wait for them" href="/admin/projects?show=client" />
        <AdminStat label="Finished" value={count("finished")} hint={`of ${rows.length} in total`} href="/admin/projects?show=finished" tone={count("finished") ? "good" : "default"} />
        <AdminStat label="Running now" value={formatPaise(worth)} hint={`${running.length} ${running.length === 1 ? "project" : "projects"}, agreed prices`} href="/admin/projects" />
      </div>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <AdminTabs active={filter} tabs={TABS.map((t) => ({ ...t, href: `/admin/projects?show=${t.id}${search ? `&q=${encodeURIComponent(search)}` : ""}`, count: count(t.id) }))} />
        <AdminSearch placeholder="Search name, business or email" defaultValue={search} keep={{ show: filter }} />
      </div>

      {!shown.length ? (
        rows.length ? <AdminEmpty title="No project fits" body="Try another word, or choose All." /> : <AdminEmpty title="No projects yet" body="A project appears here when a client asks for a website or software, when a quotation is accepted, or when you open one yourself." action={create} />
      ) : (
        <>
          <div className={`hidden overflow-hidden xl:block ${BOX}`}>
            <table className="w-full table-fixed text-left text-sm">
              <thead className={`border-b border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] text-[11px] font-semibold uppercase tracking-wider ${MUTED}`}>
                <tr>
                  <th scope="col" className="w-[22%] px-4 py-3">Project</th>
                  <th scope="col" className="w-[21%] px-4 py-3">Step</th>
                  <th scope="col" className="w-[24%] px-4 py-3">Waiting</th>
                  <th scope="col" className="w-[11%] px-3 py-3 text-right">Price</th>
                  <th scope="col" className="w-[10%] px-3 py-3">Last change</th>
                  <th scope="col" className="w-[12%] px-4 py-3 text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
                {shown.map((p) => (
                  <tr key={p.id} className="h-[84px] align-middle hover:bg-[var(--lit-cloud,#F7F9FC)]/70">
                    <td className="px-4 py-3"><Who p={p} /></td>
                    <td className="px-4 py-3"><Progress p={p} /></td>
                    <td className="px-4 py-3"><Waiting p={p} now={now} /></td>
                    <td className={`px-3 py-3 text-right text-xs tabular-nums ${NAVY}`}>{price(p)}</td>
                    <td className={`px-3 py-3 text-xs ${MUTED}`}>{formatIST(p.updatedAt, "date")}</td>
                    <td className="px-4 py-3"><div className="flex flex-col items-end gap-1.5"><Link href={adminProjectPath(p.id)} className={adminButton(p.turn === "mine" ? "primary" : "secondary", "sm", "w-[92px]")}>Open</Link><DeleteButton kind="project" id={p.id} name={`${p.business}, ${p.title}`} /></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="grid auto-rows-fr grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
            {shown.map((p) => (
              <li key={p.id} className={`flex min-w-0 flex-col gap-3 p-4 ${BOX}`}>
                <Who p={p} />
                <Progress p={p} />
                <Waiting p={p} now={now} />
                <dl className="mt-auto space-y-1.5 text-xs">
                  <div className="flex justify-between gap-3"><dt className={MUTED}>Price</dt><dd className={`tabular-nums ${NAVY}`}>{price(p)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className={MUTED}>Last change</dt><dd className={NAVY}>{formatIST(p.updatedAt, "date")}</dd></div>
                </dl>
                <div className="flex gap-2"><Link href={adminProjectPath(p.id)} className={adminButton(p.turn === "mine" ? "primary" : "secondary", "sm", "min-w-0 flex-1 max-md:min-h-11")}>Open</Link><DeleteButton kind="project" id={p.id} name={`${p.business}, ${p.title}`} /></div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
