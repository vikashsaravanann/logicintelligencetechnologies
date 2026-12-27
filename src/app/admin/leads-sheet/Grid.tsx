"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ListFilter, Mail, PanelRightOpen } from "lucide-react";
import { COLUMNS, editText, letter, parse, show, type Column } from "@/lib/leads-sheet/columns";
import { emailStep, nextStep, type Lead } from "@/lib/leads-sheet/logic";
import type { LeadStore, Patch } from "./store";

export interface Sort { key: string; down: boolean }
export type Filters = Record<string, string[]>;
interface Cell { r: number; c: number }
interface Editing extends Cell { text: string; typed: boolean }

const ROW = 34, HEAD = 54, OVER = 8;
const LINE = "border-[var(--lit-border-light,#DFE7EF)]";
const WIDTHS = "lit-leads-widths";

function readWidths(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(WIDTHS) || "{}") as Record<string, number>; } catch { return {}; }
}

function keep(w: Record<string, number>): Record<string, number> {
  try { localStorage.setItem(WIDTHS, JSON.stringify(w)); } catch { /* private window */ }
  return w;
}

function layOut(widths: Record<string, number>, lead: number): Array<Column & { width: number; left: number }> {
  const out: Array<Column & { width: number; left: number }> = [];
  for (const c of COLUMNS) {
    const before = out.at(-1);
    out.push({ ...c, width: widths[c.key] ?? c.width, left: before ? before.left + before.width : lead });
  }
  return out;
}

/** A sheet that works like Excel: select, type, copy, paste, fill, undo, sort, filter. */
export function Grid({ store, rows, checked, onCheck, onOpen, onWrite, sort, onSort, filters, onFilter, say }: {
  store: LeadStore; rows: Lead[]; checked: ReadonlySet<string>; onCheck: (ids: string[], on: boolean) => void;
  onOpen: (id: string) => void; onWrite: (id: string) => void;
  sort: Sort | null; onSort: (s: Sort | null) => void; filters: Filters; onFilter: (key: string, at: DOMRect) => void; say: (text: string) => void;
}) {
  const { today, save, undo, redo } = store;
  const box = useRef<HTMLDivElement>(null);
  // Holds the keyboard focus: with it, copy and paste work in every browser and with every keyboard.
  const keys = useRef<HTMLTextAreaElement>(null);
  const focus = useCallback(() => { const k = keys.current; if (k) { k.focus({ preventScroll: true }); k.select(); } }, []);
  const [top, setTop] = useState(0);
  const [high, setHigh] = useState(600);
  const [narrow, setNarrow] = useState(false);
  // The sheet is drawn only after the leads have arrived in the browser, so the saved widths can be read at once.
  const [widths, setWidths] = useState<Record<string, number>>(readWidths);
  const last = rows.length - 1;
  const [atState, setAt] = useState<Cell>({ r: 0, c: 1 });
  const [fromState, setFrom] = useState<Cell>({ r: 0, c: 1 });
  // Fewer rows after filtering: the selection stays inside.
  const at = useMemo(() => ({ r: Math.max(0, Math.min(atState.r, last)), c: atState.c }), [atState, last]);
  const from = useMemo(() => ({ r: Math.max(0, Math.min(fromState.r, last)), c: fromState.c }), [fromState, last]);
  const [edit, setEdit] = useState<Editing | null>(null);
  const [fill, setFill] = useState<number | null>(null);
  const dragging = useRef<"cells" | "fill" | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => { setHigh(el.clientHeight); setNarrow(el.clientWidth < 720); };
    measure();
    const o = new ResizeObserver(measure);
    o.observe(el);
    return () => o.disconnect();
  }, []);

  const lead = narrow ? 76 : 92;
  const cols = useMemo(() => layOut(widths, lead), [widths, lead]);
  const total = cols.at(-1)!.left + cols.at(-1)!.width;
  const frozen = narrow ? 0 : 2;

  const r0 = Math.min(at.r, from.r), r1 = Math.min(Math.max(at.r, from.r), last), c0 = Math.min(at.c, from.c), c1 = Math.max(at.c, from.c);
  const first = Math.max(0, Math.floor(top / ROW) - OVER), end = Math.min(rows.length, Math.ceil((top + high) / ROW) + OVER);

  const reveal = useCallback((p: Cell) => {
    const el = box.current, col = cols[p.c];
    if (!el || !col) return;
    const y = p.r * ROW;
    if (y < el.scrollTop) el.scrollTop = y;
    else if (y + ROW + HEAD > el.scrollTop + el.clientHeight - 12) el.scrollTop = y + ROW + HEAD - el.clientHeight + 12;
    if (p.c >= frozen) {
      const edge = frozen ? cols[frozen - 1].left + cols[frozen - 1].width : lead;
      if (col.left - edge < el.scrollLeft) el.scrollLeft = col.left - edge;
      else if (col.left + col.width > el.scrollLeft + el.clientWidth - 12) el.scrollLeft = Math.min(col.left - edge, col.left + col.width - el.clientWidth + 12);
    }
  }, [cols, frozen, lead]);

  const go = useCallback((r: number, c: number, extend = false) => {
    const p = { r: Math.max(0, Math.min(last, r)), c: Math.max(0, Math.min(cols.length - 1, c)) };
    setAt(p);
    if (!extend) setFrom(p);
    reveal(p);
  }, [cols.length, last, reveal]);

  const begin = useCallback((p: Cell, typed?: string) => {
    const l = rows[p.r], c = cols[p.c];
    if (!l || !c) return;
    if (c.kind === "auto") { say(`“${c.title}” is calculated from the other columns.`); return; }
    setEdit({ ...p, text: typed ?? editText(l, c), typed: typed !== undefined });
  }, [cols, rows, say]);

  const finish = useCallback((text: string, move: [number, number] | null) => {
    if (!edit) return;
    const l = rows[edit.r], c = cols[edit.c];
    setEdit(null);
    focus();
    if (l && c?.field && text !== editText(l, c)) {
      const p = parse(c, text, today);
      if (!p.ok) { say(p.why); return; }
      void save([{ id: l.id, patch: { [c.field]: p.value } }]);
    }
    if (move) go(edit.r + move[0], edit.c + move[1]);
  }, [cols, edit, focus, go, rows, save, say, today]);

  /** Puts a block of texts into the sheet, from the clipboard or from the fill handle. */
  const place = useCallback((block: string[][], r: number, c: number) => {
    const edits: Array<{ id: string; patch: Patch }> = [];
    let refused = 0, why = "";
    block.forEach((line, i) => {
      const l = rows[r + i];
      if (!l) return;
      const patch: Patch = {};
      line.forEach((text, j) => {
        const col = cols[c + j];
        if (!col) return;
        const p = parse(col, text, today);
        if (p.ok && col.field) patch[col.field] = p.value;
        else if (!p.ok && !(col.kind === "auto" && line.length > 1)) { refused++; why = p.why; }
      });
      if (Object.keys(patch).length) edits.push({ id: l.id, patch });
    });
    if (edits.length) void save(edits);
    if (refused) say(refused === 1 ? why : `${refused} cells stayed as they were. ${why}`);
  }, [cols, rows, save, say, today]);

  const block = useCallback((): string[][] => rows.slice(r0, r1 + 1).map((l) => cols.slice(c0, c1 + 1).map((c) => (c.kind === "money" ? editText(l, c) : show(l, c, today)))), [c0, c1, cols, r0, r1, rows, today]);
  const clear = useCallback(() => place(rows.slice(r0, r1 + 1).map(() => cols.slice(c0, c1 + 1).map(() => "")), r0, c0), [c0, c1, cols, place, r0, r1, rows]);

  const onKey = (e: React.KeyboardEvent) => {
    if (edit || e.nativeEvent.isComposing || e.key === "Process") return;
    const mod = e.ctrlKey || e.metaKey, page = Math.max(1, Math.floor((high - HEAD) / ROW) - 1);
    const step = (dr: number, dc: number) => { e.preventDefault(); go(mod && dr ? (dr > 0 ? last : 0) : at.r + dr, mod && dc ? (dc > 0 ? cols.length - 1 : 0) : at.c + dc, e.shiftKey); };
    switch (e.key) {
      case "ArrowDown": return step(1, 0);
      case "ArrowUp": return step(-1, 0);
      case "ArrowRight": return step(0, 1);
      case "ArrowLeft": return step(0, -1);
      case "Tab": if ((e.shiftKey && at.c === 0) || (!e.shiftKey && at.c === cols.length - 1)) return; e.preventDefault(); return go(at.r, at.c + (e.shiftKey ? -1 : 1));
      case "PageDown": e.preventDefault(); return go(at.r + page, at.c, e.shiftKey);
      case "PageUp": e.preventDefault(); return go(at.r - page, at.c, e.shiftKey);
      case "Home": e.preventDefault(); return go(mod ? 0 : at.r, 0, e.shiftKey);
      case "End": e.preventDefault(); return go(mod ? last : at.r, cols.length - 1, e.shiftKey);
      case "Enter": case "F2": e.preventDefault(); return begin(at);
      case "Escape": setFrom(at); return;
      case "Delete": case "Backspace": e.preventDefault(); return clear();
      case " ": if (!mod) { e.preventDefault(); const l = rows[at.r]; if (l) onCheck([l.id], !checked.has(l.id)); } return;
    }
    if (mod) {
      const k = e.key.toLowerCase();
      if (k === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if (k === "y") { e.preventDefault(); redo(); }
      else if (k === "a") { e.preventDefault(); setFrom({ r: 0, c: 0 }); setAt({ r: last, c: cols.length - 1 }); }
      else if (k === "d" && r1 > r0) { e.preventDefault(); const line = block()[0]; place(Array.from({ length: r1 - r0 }, () => line), r0 + 1, c0); }
      else if (e.key === ";") { e.preventDefault(); place(rows.slice(r0, r1 + 1).map(() => ["today"]), r0, at.c); }
      return;
    }
    if (e.key.length === 1 && !e.altKey) { e.preventDefault(); begin(at, e.key); }
  };
  const onCopy = (e: React.ClipboardEvent) => {
    if (edit) return;
    e.preventDefault();
    e.clipboardData.setData("text/plain", block().map((l) => l.map((t) => (/[\t\n"]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t)).join("\t")).join("\n"));
    if (e.type === "cut") clear();
  };
  const onPaste = (e: React.ClipboardEvent) => {
    if (edit) return;
    e.preventDefault();
    const b = readTable(e.clipboardData.getData("text/plain"));
    if (!b.length) return;
    // One value and a larger selection: the value goes into every cell, as in Excel.
    if (b.length === 1 && b[0].length === 1 && (r1 > r0 || c1 > c0)) place(rows.slice(r0, r1 + 1).map(() => cols.slice(c0, c1 + 1).map(() => b[0][0])), r0, c0);
    else { place(b, r0, c0); setFrom({ r: r0, c: c0 }); setAt({ r: Math.min(last, r0 + b.length - 1), c: Math.min(cols.length - 1, c0 + b[0].length - 1) }); }
  };

  useEffect(() => {
    const up = () => {
      if (dragging.current === "fill" && fill !== null && fill > r1) {
        const src = block();
        place(Array.from({ length: fill - r1 }, (_, i) => src[i % src.length]), r1 + 1, c0);
        setFrom({ r: r0, c: c0 }); setAt({ r: fill, c: c1 });
      }
      dragging.current = null;
      setFill(null);
    };
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, [block, c0, c1, fill, place, r0, r1]);

  const resize = (e: React.PointerEvent, c: Column & { width: number }) => {
    e.preventDefault(); e.stopPropagation();
    const x = e.clientX, w = c.width;
    const move = (m: PointerEvent) => setWidths((q) => ({ ...q, [c.key]: Math.max(52, Math.min(720, w + m.clientX - x)) }));
    const stop = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", stop); setWidths(keep); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  };

  const active = rows[at.r], activeCol = cols[at.c];
  const cellsSelected = rows.length ? (r1 - r0 + 1) * (c1 - c0 + 1) : 0;
  const sum = cellsSelected > 1 ? rows.slice(r0, r1 + 1).reduce((s, l) => s + cols.slice(c0, c1 + 1).reduce((t, c) => t + (c.kind === "money" && c.field ? Number(l[c.field] ?? 0) : 0), 0), 0) : 0;
  const everyChecked = rows.length > 0 && rows.every((l) => checked.has(l.id));

  return (
    <div className={`flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-[var(--lit-white,#FFFFFF)] ${LINE}`}>
      {/* The address of the cell and its whole content, like the formula bar in Excel. */}
      <div className={`flex items-center gap-2 border-b px-2 py-1.5 ${LINE}`}>
        <span className={`min-w-[52px] rounded-lg border px-2 py-1 text-center font-mono text-xs text-[var(--lit-text-muted,#52677C)] ${LINE}`}>{rows.length ? `${letter(at.c)}${at.r + 1}` : "–"}</span>
        <button type="button" disabled={!active || activeCol?.kind === "auto"} onClick={() => begin(at)} title="Change this cell" className="min-w-0 flex-1 truncate rounded-lg px-2 py-1 text-left text-[13px] text-[var(--lit-navy,#0B2545)] hover:bg-[var(--lit-cloud,#F1F5F9)] disabled:hover:bg-transparent">
          {active && activeCol ? show(active, activeCol, today) || <span className="text-[var(--lit-text-muted,#52677C)]">{activeCol.kind === "auto" ? "Calculated" : `${activeCol.title}: empty`}</span> : null}
        </button>
      </div>
      <div ref={box} role="grid" aria-label="Leads" aria-rowcount={rows.length + 1} aria-colcount={cols.length} onScroll={(e) => setTop(e.currentTarget.scrollTop)}
        className="relative min-h-0 flex-1 overflow-auto overscroll-contain outline-none">
        <div style={{ width: total, height: HEAD + rows.length * ROW + 6, position: "relative" }}>
          <textarea ref={keys} value=" " inputMode="none" autoComplete="off" spellCheck={false} aria-label={active && activeCol ? `${activeCol.title}, ${active.name}: ${show(active, activeCol, today) || "empty"}` : "Leads"}
            onChange={(e) => { const t = e.target.value.trim(); if (t) begin(at, t); }} onCompositionEnd={(e) => { if (e.data) begin(at, e.data); }} onKeyDown={onKey} onCopy={onCopy} onCut={onCopy} onPaste={onPaste}
            className="absolute h-px w-px resize-none overflow-hidden border-0 p-0 opacity-0" style={{ top: HEAD + at.r * ROW + 8, left: (cols[at.c]?.left ?? 0) + 4 }} />
          <div role="row" className="sticky top-0 z-30 flex" style={{ width: total, height: HEAD }}>
            <div role="columnheader" className={`sticky left-0 z-20 flex shrink-0 items-end gap-2 border-b border-r bg-[var(--lit-cloud,#F1F5F9)] px-2 pb-2 ${LINE}`} style={{ width: lead }}>
              <input type="checkbox" aria-label="Choose all businesses in the list" checked={everyChecked} onChange={(e) => onCheck(rows.map((l) => l.id), e.target.checked)} className="h-4 w-4 accent-[#1565C0]" />
            </div>
            {cols.map((c, i) => {
              const on = sort?.key === c.key, inside = i >= c0 && i <= c1 && rows.length > 0;
              return (
                <div key={c.key} role="columnheader" aria-sort={on ? (sort.down ? "descending" : "ascending") : "none"} title={c.hint}
                  className={`group relative shrink-0 border-b border-r ${LINE} ${i < frozen ? "sticky z-10" : ""} ${c.daily ? "bg-[#FFF6D6] text-[#5B4300]" : "bg-[var(--lit-cloud,#F1F5F9)] text-[var(--lit-navy,#0B2545)]"} ${inside ? "shadow-[inset_0_-2px_0_#1565C0]" : ""}`} style={{ width: c.width, left: i < frozen ? c.left : undefined }}>
                  <span aria-hidden className="block pt-0.5 text-center font-mono text-[10px] leading-4 opacity-60">{letter(i)}</span>
                  <div className="flex h-[32px] items-center gap-1 pl-2 pr-1">
                    <button type="button" onClick={() => onSort(on ? (sort.down ? null : { key: c.key, down: true }) : { key: c.key, down: false })} className="flex min-w-0 flex-1 items-center gap-1 text-left text-xs font-semibold">
                      <span className="truncate">{c.title}</span>
                      {on ? sort.down ? <ArrowDown className="h-3 w-3 shrink-0" aria-hidden /> : <ArrowUp className="h-3 w-3 shrink-0" aria-hidden /> : null}
                    </button>
                    <button type="button" aria-label={`Filter: ${c.title}`} onClick={(e) => onFilter(c.key, e.currentTarget.getBoundingClientRect())} className={`shrink-0 rounded-md p-1 hover:bg-black/5 ${filters[c.key] ? "bg-[#1565C0] text-white hover:bg-[#1565C0]" : "opacity-45 group-hover:opacity-100"}`}><ListFilter className="h-3 w-3" aria-hidden /></button>
                  </div>
                  <span aria-hidden onPointerDown={(e) => resize(e, c)} onDoubleClick={() => setWidths((q) => { const n = { ...q }; delete n[c.key]; return keep(n); })} className="absolute -right-1 top-0 z-10 h-full w-2 cursor-col-resize touch-none hover:bg-[#1565C0]/30" />
                </div>
              );
            })}
          </div>
          {rows.slice(first, end).map((l, k) => {
            const r = first + k;
            return (
              <Line key={l.id} l={l} r={r} y={HEAD + r * ROW} width={total} lead={lead} cols={cols} frozen={frozen} today={today} checked={checked.has(l.id)}
                sel={r >= r0 && r <= r1 ? `${c0}-${c1}` : ""} active={at.r === r ? at.c : -1} fill={fill !== null && r > r1 && r <= fill ? `${c0}-${c1}` : ""}
                onDown={(c, e) => {
                  if (e.pointerType === "touch") { go(r, c); return; }
                  e.preventDefault(); focus(); dragging.current = "cells"; go(r, c, e.shiftKey);
                }}
                onOver={(c) => { if (dragging.current === "cells") setAt({ r, c }); else if (dragging.current === "fill") setFill(Math.max(r1, r)); }}
                onTwice={(c) => begin({ r, c })} onCheck={(on) => onCheck([l.id], on)} onOpen={() => onOpen(l.id)} onWrite={() => onWrite(l.id)} />
            );
          })}
          {/* Only for the daily columns: a name or an address must never slip into the next row by accident. */}
          {rows.length && !edit && cols.slice(c0, c1 + 1).every((c) => c.daily) ? (
            <span aria-hidden title="Pull down to fill the cells below" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); dragging.current = "fill"; setFill(r1); }}
              className="absolute z-20 h-2.5 w-2.5 cursor-crosshair touch-none rounded-[2px] border border-white bg-[#1565C0]" style={{ top: HEAD + (r1 + 1) * ROW - 6, left: cols[c1].left + cols[c1].width - 6 }} />
          ) : null}
          {edit && cols[edit.c] ? <Editor key={`${edit.r}-${edit.c}`} col={cols[edit.c]} start={edit} left={cols[edit.c].left} top={HEAD + edit.r * ROW} onDone={finish} onCancel={() => { setEdit(null); focus(); }} /> : null}
        </div>
      </div>
      <div className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t px-3 py-1.5 text-xs text-[var(--lit-text-muted,#52677C)] ${LINE}`}>
        <span>{rows.length.toLocaleString("en-IN")} businesses{checked.size ? ` · ${checked.size} chosen` : ""}</span>
        <span>{cellsSelected > 1 ? `${cellsSelected.toLocaleString("en-IN")} cells${sum ? ` · Sum ₹${(sum / 100).toLocaleString("en-IN")}` : ""}` : store.saving ? "Saving…" : "All changes are saved"}</span>
      </div>
    </div>
  );
}

const Line = memo(function Line({ l, r, y, width, lead, cols, frozen, today, checked, sel, active, fill, onDown, onOver, onTwice, onCheck, onOpen, onWrite }: {
  l: Lead; r: number; y: number; width: number; lead: number; cols: Array<Column & { width: number; left: number }>; frozen: number; today: string; checked: boolean; sel: string; active: number; fill: string;
  onDown: (c: number, e: React.PointerEvent) => void; onOver: (c: number) => void; onTwice: (c: number) => void; onCheck: (on: boolean) => void; onOpen: () => void; onWrite: () => void;
}) {
  const step = nextStep(l, today);
  const [s0, s1] = sel ? sel.split("-").map(Number) : [-1, -2];
  const [f0, f1] = fill ? fill.split("-").map(Number) : [-1, -2];
  const over = step.due && step.kind !== "client" ? (step.due < today ? "late" : step.due === today ? "now" : "") : "";
  const quiet = step.kind === "stop" || step.kind === "repaired";
  return (
    <div role="row" aria-rowindex={r + 2} className="absolute left-0 flex" style={{ top: y, height: ROW, width }}>
      <div className={`sticky left-0 z-[5] flex shrink-0 items-center gap-1.5 border-b border-r bg-[var(--lit-cloud,#F1F5F9)] px-2 ${LINE}`} style={{ width: lead }}>
        <input type="checkbox" aria-label={`Choose ${l.name}`} checked={checked} onChange={(e) => onCheck(e.target.checked)} className="h-4 w-4 shrink-0 accent-[#1565C0]" />
        <span className="hidden flex-1 text-right font-mono text-[10px] text-[var(--lit-text-muted,#52677C)] sm:block">{r + 1}</span>
        <button type="button" onClick={onOpen} aria-label={`Open ${l.name}`} title="Open" className="ml-auto rounded-md p-1 text-[#1565C0] hover:bg-[#1565C0]/10"><PanelRightOpen className="h-3.5 w-3.5" aria-hidden /></button>
      </div>
      {cols.map((c, i) => {
        const on = i >= s0 && i <= s1, here = i === active;
        const text = show(l, c, today);
        const tint = c.key === "due" || c.key === "step" ? (over === "late" ? "bg-[#FFE4E1]" : over === "now" ? "bg-[#DDF6E6]" : "") : "";
        return (
          <div key={c.key} role="gridcell" aria-colindex={i + 1} aria-selected={on} onPointerDown={(e) => onDown(i, e)} onPointerEnter={() => onOver(i)} onDoubleClick={() => onTwice(i)}
            className={`relative flex shrink-0 cursor-cell select-none items-center border-b border-r px-2 text-[13px] ${LINE} ${i < frozen ? "sticky z-[4]" : ""} ${on && !here ? "bg-[#E3EFFC] text-[#0B2545]" : tint ? `${tint} text-[#3A1D1D]` : i >= f0 && i <= f1 ? "bg-[#EEF5FD]" : "bg-[var(--lit-white,#FFFFFF)]"} ${here ? "z-[6] shadow-[inset_0_0_0_2px_#1565C0]" : ""} ${tint || (on && !here) ? "" : quiet ? "text-[var(--lit-text-muted,#52677C)]" : "text-[var(--lit-navy,#0B2545)]"} ${c.key === "name" ? "font-semibold" : ""} ${c.kind === "money" || c.key === "no" ? "justify-end tabular-nums" : ""}`}
            style={{ width: c.width, left: i < frozen ? c.left : undefined }}>
            <span className="truncate">{text}</span>
            {c.key === "step" && emailStep(l) && (step.kind === "first" || step.kind === "second" || step.kind === "third" || step.kind === "price" || step.kind === "look") ? (
              <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={onWrite} aria-label={`Write to ${l.name}`} title="Write the email" className="ml-auto shrink-0 rounded-md bg-[#1565C0] p-1 text-white hover:bg-[#0E4C92]"><Mail className="h-3 w-3" aria-hidden /></button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}, (a, b) => a.l === b.l && a.r === b.r && a.y === b.y && a.width === b.width && a.cols === b.cols && a.frozen === b.frozen && a.today === b.today && a.checked === b.checked && a.sel === b.sel && a.active === b.active && a.fill === b.fill && a.lead === b.lead && a.onDown === b.onDown);

function Editor({ col, start, left, top, onDone, onCancel }: { col: Column & { width: number }; start: Editing; left: number; top: number; onDone: (text: string, move: [number, number] | null) => void; onCancel: () => void }) {
  const [text, setText] = useState(start.text);
  const done = useRef(false);
  const ref = useRef<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>(null);
  const native = col.kind === "date" && !start.typed;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    if (col.options || native) { try { (el as HTMLInputElement).showPicker?.(); } catch { /* the browser opens it on the next click */ } }
    else if (start.typed) el.setSelectionRange(el.value.length, el.value.length);
    else el.select();
  }, [col.options, native, start.typed]);
  const end = (value: string, move: [number, number] | null) => { if (!done.current) { done.current = true; onDone(value, move); } };
  const onKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "Escape") { done.current = true; onCancel(); }
    else if (e.key === "Enter" && !(col.kind === "long" && (e.shiftKey || e.altKey))) { e.preventDefault(); end(text, [e.shiftKey ? -1 : 1, 0]); }
    else if (e.key === "Tab") { e.preventDefault(); end(text, [0, e.shiftKey ? -1 : 1]); }
  };
  const look = "block w-full bg-[var(--lit-white,#FFFFFF)] px-2 text-[13px] text-[var(--lit-navy,#0B2545)] outline-none";
  const common = { ref, value: text, onKeyDown, "aria-label": col.title };
  return (
    <div className="absolute z-40 rounded-[3px] shadow-lg ring-2 ring-[#1565C0]" style={{ left, top, width: col.kind === "long" ? Math.max(col.width, 360) : Math.max(col.width, 150) }} onPointerDown={(e) => e.stopPropagation()}>
      {col.options ? (
        <select {...common} onChange={(e) => { setText(e.target.value); end(e.target.value, [1, 0]); }} onBlur={() => end(text, null)} className={`${look} h-[34px]`}>
          <option value="">(empty)</option>
          {col.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : col.kind === "long" ? (
        <textarea {...common} rows={5} onChange={(e) => setText(e.target.value)} onBlur={() => end(text, null)} className={`${look} resize-y py-1.5`} />
      ) : (
        <input {...common} type={native ? "date" : "text"} inputMode={col.kind === "money" ? "decimal" : undefined} placeholder={col.kind === "date" ? "28 Dec 2026" : undefined} onChange={(e) => setText(e.target.value)} onBlur={() => end(text, null)} className={`${look} h-[34px]`} />
      )}
    </div>
  );
}

/** Reads a table from the clipboard, also with line breaks inside "quoted" cells (Excel, Google Sheets). */
export function readTable(raw: string): string[][] {
  const text = raw.replace(/\r\n?/g, "\n").replace(/\n$/, "");
  if (!text) return [];
  const out: string[][] = [[]];
  let cell = "", quoted = false, start = true;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += ch; continue; }
    if (ch === '"' && start) { quoted = true; start = false; continue; }
    if (ch === "\t" || ch === "\n") { out.at(-1)!.push(cell); cell = ""; start = true; if (ch === "\n") out.push([]); continue; }
    cell += ch; start = false;
  }
  out.at(-1)!.push(cell);
  return out;
}
