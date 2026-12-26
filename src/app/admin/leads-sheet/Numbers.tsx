"use client";

import { useMemo } from "react";
import { showDay, tally, tallyBy, weeks, type Lead, type Tally } from "@/lib/leads-sheet/logic";
import { AdminCard, AdminStat } from "../components/ui";

const money = (paise: number) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
const share = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "–");
const TH = "whitespace-nowrap px-3 py-2 text-right text-[11px] font-semibold uppercase tracking-wider first:sticky first:left-0 first:bg-[var(--lit-cloud,#F7F9FC)] first:text-left";
const TD = "whitespace-nowrap px-3 py-2 text-right tabular-nums first:sticky first:left-0 first:bg-[var(--lit-white,#FFFFFF)] first:text-left";

function Table({ head, rows }: { head: string[]; rows: Array<{ key: string; cells: string[] }> }) {
  return (
    <div className="-m-4 overflow-x-auto sm:-m-5">
      <table className="w-full min-w-[640px] text-sm text-[var(--lit-navy,#0B2545)]">
        <thead className="border-b border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] text-[var(--lit-text-muted,#52677C)]"><tr>{head.map((h) => <th key={h} scope="col" className={TH}>{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">{rows.map((r) => <tr key={r.key}>{r.cells.map((c, i) => <td key={i} className={TD}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
const HEAD = ["Leads", "Written to", "Replies", "Reply rate", "Quotations", "Clients", "Received"];
const cells = (t: Tally) => [String(t.leads), String(t.written), String(t.replies), share(t.replies, t.written), String(t.quoted), String(t.clients), money(t.received)];

/** Trades with one, two or three leads and no message yet share one row, so that the table stays short. */
function joinRare(rows: Array<Tally & { name: string }>) {
  const rare = rows.filter((r) => r.leads < 4 && !r.written);
  if (rare.length < 4) return rows;
  return [...rows.filter((r) => !rare.includes(r)), { ...rare[0], name: `${rare.length} other trades`, leads: rare.reduce((n, r) => n + r.leads, 0) }];
}

/** The Friday numbers, and which region, fault and trade bring clients. */
export function Numbers({ leads, today }: { leads: Lead[]; today: string }) {
  const all = useMemo(() => tally(leads), [leads]);
  const list = useMemo(() => weeks(leads, today), [leads, today]);
  const groups = useMemo(() => [["Which region brings clients?", "Region", tallyBy(leads, (l) => l.region)], ["Which fault brings clients?", "Fault", tallyBy(leads, (l) => l.fault)], ["Which trade brings clients?", "Trade", joinRare(tallyBy(leads, (l) => l.trade))]] as const, [leads]);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <AdminStat label="Written to" value={all.written} hint={`of ${all.leads} businesses`} />
        <AdminStat label="Replies" value={all.replies} hint={all.written ? `${share(all.replies, all.written)} of all first messages` : "About 3 in 100 is normal"} />
        <AdminStat label="Quotations" value={all.quoted} hint={`${all.sendIt} answered “Send it”`} />
        <AdminStat label="Received" value={money(all.received)} hint={`${all.clients} ${all.clients === 1 ? "client" : "clients"}`} tone={all.received ? "good" : "default"} />
      </div>
      <AdminCard title="Week by week">
        <Table head={["Week from", "Looked again", "Messages", "Came back", "Replies", "“Send it”", "Quotations", "Clients", "Received"]} rows={list.map((w) => ({ key: w.from, cells: [showDay(w.from), String(w.looked), String(w.sent), String(w.cameBack), String(w.replies), String(w.sendIt), String(w.quotes), String(w.clients), money(w.received)] }))} />
      </AdminCard>
      {groups.map(([title, name, rows]) => (
        <AdminCard key={name} title={title}><Table head={[name, ...HEAD]} rows={rows.map((r) => ({ key: r.name, cells: [r.name, ...cells(r)] }))} /></AdminCard>
      ))}
    </div>
  );
}
