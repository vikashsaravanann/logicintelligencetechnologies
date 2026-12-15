"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, X } from "lucide-react";
import { calculateMilestones, formatPaiseToINR } from "@/lib/quotations/pricing";
import type { QuotationLineItem } from "@/types/quotations";
import { updateQuotationLinePrices } from "./actions";

type Row = { code: string; title: string; qty: string; unit: string; noCharge: boolean };

/** Inline price editing for a draft quotation, with live totals and 50/50 milestones. */
export function LinePriceEditor({ quotationId, lines, discountPaise, taxPaise }: { quotationId: string; lines: QuotationLineItem[]; discountPaise: number; taxPaise: number }) {
  const router = useRouter();
  const selected = lines.filter((l) => l.is_selected);
  const initial = (): Row[] =>
    selected.map((l) => ({
      code: l.service_code,
      title: l.title,
      qty: String(l.quantity || 1),
      unit: l.quoted_unit_price_paise != null && !l.included_at_no_additional_charge ? String(l.quoted_unit_price_paise / 100) : "",
      noCharge: l.included_at_no_additional_charge,
    }));
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const totals = useMemo(() => {
    let subtotal = 0;
    let missing = 0;
    for (const r of rows) {
      if (r.noCharge) continue;
      const unit = Number(r.unit);
      const qty = Math.max(1, Math.floor(Number(r.qty) || 1));
      if (!r.unit.trim() || !Number.isFinite(unit) || unit <= 0) {
        missing++;
        continue;
      }
      subtotal += Math.round(unit * 100) * qty;
    }
    const total = Math.max(0, subtotal - Math.min(discountPaise, subtotal) + taxPaise);
    return { subtotal, total, missing, ...calculateMilestones(total) };
  }, [rows, discountPaise, taxPaise]);

  const set = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const save = () =>
    start(async () => {
      setError(null);
      const res = await updateQuotationLinePrices({
        quotationId,
        lines: rows.map((r) => ({
          service_code: r.code,
          quantity: Math.max(1, Math.floor(Number(r.qty) || 1)),
          unitRupees: r.noCharge || !r.unit.trim() ? null : Number(r.unit),
          noCharge: r.noCharge,
        })),
      });
      if (!res.ok) return setError(res.error);
      setOpen(false);
      router.refresh();
    });

  if (!open) {
    return (
      <button type="button" onClick={() => { setRows(initial()); setOpen(true); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
        <Pencil className="h-3.5 w-3.5" /> Edit prices
      </button>
    );
  }

  const input = "rounded-md border border-slate-200 px-2 py-1 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500";
  return (
    <div className="mt-3 w-full basis-full rounded-xl border border-blue-200 bg-blue-50/40 p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-bold text-slate-900">Edit line prices</p>
        <button type="button" onClick={() => setOpen(false)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-white" aria-label="Cancel editing">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="text-[11px] uppercase text-slate-500">
            <tr>
              <th className="py-2 pr-2">Service</th>
              <th className="py-2 px-2 text-center">Qty</th>
              <th className="py-2 px-2">Unit price (₹)</th>
              <th className="py-2 px-2 text-center">No charge</th>
              <th className="py-2 pl-2 text-right">Line total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blue-100">
            {rows.map((r, i) => {
              const line = r.noCharge ? 0 : Math.round((Number(r.unit) || 0) * 100) * Math.max(1, Math.floor(Number(r.qty) || 1));
              return (
                <tr key={r.code}>
                  <td className="py-2 pr-2"><span className="font-mono font-bold">{r.code}</span> <span className="text-slate-600">{r.title}</span></td>
                  <td className="py-2 px-2 text-center"><input type="number" min={1} value={r.qty} onChange={(e) => set(i, { qty: e.target.value })} className={`${input} w-16 text-center`} aria-label={`Quantity for ${r.code}`} /></td>
                  <td className="py-2 px-2"><input type="number" min={0} step="0.01" value={r.unit} disabled={r.noCharge} onChange={(e) => set(i, { unit: e.target.value })} placeholder="Enter price" className={`${input} w-32 font-semibold disabled:bg-slate-100`} aria-label={`Unit price for ${r.code}`} /></td>
                  <td className="py-2 px-2 text-center"><input type="checkbox" checked={r.noCharge} onChange={(e) => set(i, { noCharge: e.target.checked })} aria-label={`No charge for ${r.code}`} /></td>
                  <td className="py-2 pl-2 text-right font-mono font-semibold">{formatPaiseToINR(line)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-4 grid gap-1 text-xs sm:ml-auto sm:max-w-xs">
        <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span className="font-mono">{formatPaiseToINR(totals.subtotal)}</span></div>
        {discountPaise ? <div className="flex justify-between"><span className="text-slate-500">Discount</span><span className="font-mono">− {formatPaiseToINR(Math.min(discountPaise, totals.subtotal))}</span></div> : null}
        <div className="flex justify-between border-t border-blue-100 pt-1 text-sm font-bold"><span>Total payable</span><span className="font-mono">{formatPaiseToINR(totals.total)}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Milestone 1 (50%)</span><span className="font-mono">{formatPaiseToINR(totals.milestone1Paise)}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Milestone 2 (50%)</span><span className="font-mono">{formatPaiseToINR(totals.milestone2Paise)}</span></div>
      </div>
      {totals.missing ? <p className="mt-3 text-xs text-amber-700">{totals.missing} line{totals.missing > 1 ? "s need" : " needs"} a price or “No charge” before the quotation can be published.</p> : null}
      {error ? <p role="alert" className="mt-3 text-xs text-red-600">{error}</p> : null}
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">Cancel</button>
        <button type="button" onClick={save} disabled={pending} className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--lit-navy,#0B2545)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Save prices
        </button>
      </div>
    </div>
  );
}
