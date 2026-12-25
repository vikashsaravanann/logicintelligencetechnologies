import React from "react";
import type { AgreementClauseSection } from "@/lib/agreements/agreement-catalog";
import { clauseItems, sectionNumber, tableFirst } from "@/lib/agreements/clause-items";
import { emphasise, splitClause } from "@/lib/pdf/branded/emphasis";

function Rich({ text, names }: { text: string; names: string[] }) {
  return (
    <>
      {emphasise(text, names).map((run, i) => (run.strong ? <strong key={i} className="font-bold text-[#0B2545]">{run.text}</strong> : <React.Fragment key={i}>{run.text}</React.Fragment>))}
    </>
  );
}

function Point({ text, names }: { text: string; names: string[] }) {
  const { number, title, body } = splitClause(text);
  return (
    <div className="agreement-subclause flex items-start gap-3 rounded-xl border border-[#DFE7EF] bg-white p-3.5 transition-colors hover:border-sky-300 hover:bg-sky-50/40">
      {number ? (
        <span className="mt-0.5 inline-flex shrink-0 items-center justify-center rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-700">{number}</span>
      ) : (
        <span aria-hidden className="mt-2 h-2 w-2 shrink-0 rounded-full bg-sky-500" />
      )}
      <p className="min-w-0 flex-1 text-[13px] leading-relaxed text-[#334155] [overflow-wrap:anywhere] sm:text-sm">
        {number && title ? <strong className="mr-1 font-bold text-[#0B2545]">{title}</strong> : null}
        <Rich text={number && title ? body : text.slice(number.length).trim()} names={names} />
      </p>
    </div>
  );
}

/** One section of an agreement. `names` are the people and organisations that are shown in bold. */
export function AgreementSection({ clause, names }: { clause: AgreementClauseSection; names: string[] }) {
  const points = clauseItems(clause);
  const count = points.length || (clause.table?.rows.length ?? 0);
  const unit = points.length ? (count === 1 ? "Clause" : "Clauses") : count === 1 ? "Entry" : "Entries";
  const table = clause.table ? (
    <div className="agreement-table overflow-hidden rounded-xl border border-[#DFE7EF]">
      <table className="w-full text-left text-[13px]">
        <thead className="hidden bg-[#0B2545] text-white sm:table-header-group print:table-header-group">
          <tr>{clause.table.headers.map((header) => <th key={header} scope="col" className="px-3.5 py-2.5 text-xs font-semibold">{header}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-[#DFE7EF] bg-white text-[#334155]">
          {clause.table.rows.map((row, r) => (
            <tr key={r} className="block px-3.5 py-3 sm:table-row sm:p-0 print:table-row">
              {row.map((cell, i) => (
                <td key={i} className={`block py-0.5 align-top [overflow-wrap:anywhere] sm:table-cell sm:px-3.5 sm:py-2.5 print:table-cell ${i === 0 ? "font-semibold text-[#0B2545]" : ""}`}>
                  {i > 0 ? <span className="block text-[11px] font-semibold text-[#52677C] sm:hidden print:hidden">{clause.table!.headers[i]}</span> : null}
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : null;
  return (
    <>
      <div className="agreement-clause-title flex items-center justify-between gap-3 rounded-lg border border-sky-100 bg-sky-50/70 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span aria-hidden className="h-4 w-1 shrink-0 rounded-full bg-sky-500" />
          <h2 className="min-w-0 text-xs font-bold uppercase tracking-wider text-[#0B2545] [overflow-wrap:anywhere] sm:text-[13px]">{sectionNumber(clause)}. {clause.title}</h2>
        </div>
        {count ? <span className="shrink-0 whitespace-nowrap rounded-full border border-sky-200 bg-white px-2 py-0.5 text-[11px] font-medium text-[#52677C]">{count} {unit}</span> : null}
      </div>
      <div className="flex flex-col gap-2 sm:pl-2">
        <Point text={clause.body} names={names} />
        {tableFirst(clause) ? table : null}
        {points.map((item, i) => <Point key={i} text={item} names={names} />)}
        {tableFirst(clause) ? null : table}
      </div>
    </>
  );
}
