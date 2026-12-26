"use client";

import { useMemo } from "react";
import { Mail, PanelRightOpen, Phone } from "lucide-react";
import { emailStep, nextStep, showDay, todayList, type Lead } from "@/lib/leads-sheet/logic";
import { AdminCard, AdminEmpty, AdminPill, adminButton } from "../components/ui";

/** What to do now: first everything that is due, then the best businesses that nobody has written to yet. */
export function Today({ leads, today, onOpen, onWrite }: { leads: Lead[]; today: string; onOpen: (id: string) => void; onWrite: (ids: string[]) => void }) {
  const { due, next } = useMemo(() => todayList(leads, today), [leads, today]);
  const mails = (list: Lead[]) => list.filter((l) => emailStep(l)).map((l) => l.id);
  const list = (rows: Lead[]) => (
    <ul className="-my-4 divide-y divide-[var(--lit-border-light,#DFE7EF)] sm:-my-5">
      {rows.map((l) => {
        const s = nextStep(l, today), can = emailStep(l);
        return (
          <li key={l.id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center">
            <button type="button" onClick={() => onOpen(l.id)} className="min-w-0 flex-1 text-left">
              <span className="flex flex-wrap items-center gap-2"><strong className="text-sm text-[var(--lit-navy,#0B2545)]">{l.name}</strong>{s.due ? <AdminPill tone={s.due < today ? "red" : "green"}>{s.due < today ? `Late: ${showDay(s.due)}` : "Today"}</AdminPill> : l.priority === "Top twenty" ? <AdminPill tone="blue">Top twenty</AdminPill> : null}</span>
              <span className="mt-0.5 block text-[13px] text-[var(--lit-navy,#0B2545)]">{s.text}</span>
              <span className="mt-0.5 block truncate text-xs text-[var(--lit-text-muted,#52677C)]">{[l.town, l.fault, l.price_now].filter(Boolean).join(" · ")}</span>
            </button>
            <span className="flex shrink-0 gap-2">
              {can ? <button type="button" onClick={() => onWrite([l.id])} className={adminButton("primary", "sm")}><Mail className="h-3.5 w-3.5" aria-hidden />Write</button>
                : l.phone && l.country === "IN" ? <a href={`tel:${l.phone.replace(/[^\d+]/g, "")}`} className={adminButton("secondary", "sm")}><Phone className="h-3.5 w-3.5" aria-hidden />Call</a> : null}
              <button type="button" onClick={() => onOpen(l.id)} className={adminButton("secondary", "sm")}><PanelRightOpen className="h-3.5 w-3.5" aria-hidden />Open</button>
            </span>
          </li>
        );
      })}
    </ul>
  );
  const all = (rows: Lead[]) => (mails(rows).length > 1 ? <button type="button" onClick={() => onWrite(mails(rows))} className={adminButton("info", "sm")}><Mail className="h-3.5 w-3.5" aria-hidden />Write to these {mails(rows).length}</button> : null);
  return (
    <div className="space-y-5">
      <AdminCard title={due.length ? `Due now: ${due.length}` : "Due now"} action={all(due)}>{due.length ? list(due) : <AdminEmpty title="Nothing is due today" body="Second and last messages appear here on the right day." />}</AdminCard>
      <AdminCard title="Next businesses to write to" action={all(next)}>{next.length ? list(next) : <AdminEmpty title="You have written to every business" />}</AdminCard>
    </div>
  );
}
