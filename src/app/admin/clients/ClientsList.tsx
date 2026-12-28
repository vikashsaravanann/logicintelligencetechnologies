import Link from "next/link";
import type { ReactNode } from "react";
import { adminButton, AdminEmpty, AdminPill, statusTone } from "@/components/portal/ui";
import { formatPaise } from "@/config/catalog";
import { formatIST } from "@/lib/format/datetime";
import { DeleteButton } from "../components/DeleteButton";
import type { ClientRow } from "./overview";

const BOX = "rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white";
const MUTED = "text-[var(--lit-text-muted,#52677C)]";
const NAVY = "text-[var(--lit-navy,#0B2545)]";

const Who = ({ c }: { c: ClientRow }) => (
  <div className="min-w-0">
    <Link href={`/admin/clients/${c.id}`} className={`block break-words font-semibold hover:text-[#1565C0] ${NAVY}`}>{c.name}</Link>
    <p className={`mt-0.5 break-words text-xs ${MUTED}`}>{c.business}</p>
  </div>
);

const Contact = ({ c }: { c: ClientRow }) => (
  <div className={`min-w-0 text-xs ${MUTED}`}>
    {c.email ? <a href={`mailto:${c.email}`} className="block break-all hover:text-[#1565C0]">{c.email}</a> : <span className="block">No email</span>}
    {c.phone ? <a href={`tel:${c.phone.replace(/[^+0-9]/g, "")}`} className="mt-0.5 block whitespace-nowrap hover:text-[#1565C0]">{c.phone}</a> : <span className="mt-0.5 block">No phone</span>}
  </div>
);

const Open = ({ c, className = "" }: { c: ClientRow; className?: string }) =>
  c.current ? (
    <Link href={`/admin/projects/${c.current.projectId}`} className={adminButton("secondary", "sm", className)}>Open project</Link>
  ) : (
    <Link href={`/admin/clients/${c.id}`} className={adminButton("secondary", "sm", className)}>Open client</Link>
  );

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-start justify-between gap-3">
    <dt className={`shrink-0 ${MUTED}`}>{label}</dt>
    <dd className={`min-w-0 break-words text-right ${NAVY}`}>{children}</dd>
  </div>
);

const Remove = ({ c }: { c: ClientRow }) => (c.paidPaise && c.status === "closed" ? null : <DeleteButton kind="client" id={c.id} name={c.name} keep={c.paidPaise ? "paid" : null} />);

/** A table from 1280px, equal cards below it (phone, tablet and small laptop). */
export function ClientsList({ rows, empty }: { rows: ClientRow[]; empty: { title: string; body: string; action?: ReactNode } }) {
  if (!rows.length) return <AdminEmpty {...empty} />;
  const money = (c: ClientRow) => (c.paidPaise ? formatPaise(c.paidPaise) : formatPaise(0));
  return (
    <>
      <div className={`hidden overflow-hidden xl:block ${BOX}`}>
        <table className="w-full table-fixed text-left text-sm">
          <thead className={`border-b border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] text-[11px] font-semibold uppercase tracking-wider ${MUTED}`}>
            <tr>
              <th scope="col" className="w-[17%] px-4 py-3">Client</th>
              <th scope="col" className="w-[18%] px-4 py-3">Contact</th>
              <th scope="col" className="w-[8%] px-2 py-3 text-center">Projects</th>
              <th scope="col" className="w-[14%] px-4 py-3">Current step</th>
              <th scope="col" className="w-[10%] px-2 py-3 text-right">Paid</th>
              <th scope="col" className="w-[11%] px-4 py-3">Last activity</th>
              <th scope="col" className="w-[22%] px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
            {rows.map((c) => (
              <tr key={c.id} className="align-middle hover:bg-[var(--lit-cloud,#F7F9FC)]/70">
                <td className="px-4 py-3"><Who c={c} /></td>
                <td className="px-4 py-3"><Contact c={c} /></td>
                <td className={`px-2 py-3 text-center tabular-nums ${NAVY}`}>{c.projects}</td>
                <td className={`break-words px-4 py-3 text-xs ${NAVY}`}>{c.current?.label ?? "No project"}</td>
                <td className={`px-2 py-3 text-right text-xs tabular-nums ${NAVY}`}>{money(c)}</td>
                <td className={`px-4 py-3 text-xs ${MUTED}`}>{formatIST(c.lastActivity, "date")}</td>
                <td className="px-4 py-3"><div className="flex items-center justify-end gap-2"><Open c={c} /><Remove c={c} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
        {rows.map((c) => (
          <li key={c.id} className={`flex min-w-0 flex-col gap-3 p-4 ${BOX}`}>
            <div className="flex items-start justify-between gap-3">
              <Who c={c} />
              <AdminPill tone={statusTone(c.status)}>{c.status}</AdminPill>
            </div>
            <Contact c={c} />
            <dl className="space-y-1.5 text-xs">
              <Fact label="Projects">{c.projects}</Fact>
              <Fact label="Current step">{c.current?.label ?? "No project"}</Fact>
              <Fact label="Paid">{money(c)}</Fact>
              <Fact label="Last activity">{formatIST(c.lastActivity, "date")}</Fact>
            </dl>
            <div className="mt-auto flex items-center gap-2"><Open c={c} className="flex-1 max-md:min-h-[44px]" /><Remove c={c} /></div>
          </li>
        ))}
      </ul>
    </>
  );
}
