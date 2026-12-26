"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { COLUMNS, show } from "@/lib/leads-sheet/columns";
import type { Lead } from "@/lib/leads-sheet/logic";
import { adminButton } from "../components/ui";

/** The menu behind the funnel: all entries of a column with their number, like the filter in Excel. */
export function FilterMenu({ column, at, leads, today, chosen, onChange, onClose }: { column: string; at: { left: number; top: number }; leads: Lead[]; today: string; chosen: string[] | undefined; onChange: (values: string[] | undefined) => void; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const col = COLUMNS.find((c) => c.key === column)!;
  const [find, setFind] = useState("");
  const entries = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of leads) { const t = show(l, col, today); m.set(t, (m.get(t) ?? 0) + 1); }
    return [...m].sort(([a, x], [b, y]) => Number(!a) - Number(!b) || (m.size > 40 ? a.localeCompare(b) : y - x));
  }, [col, leads, today]);
  const [marked, setMarked] = useState(() => new Set(chosen ?? entries.map(([t]) => t)));
  const visible = entries.filter(([t]) => t.toLowerCase().includes(find.trim().toLowerCase()));
  useEffect(() => {
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) onClose(); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("pointerdown", out);
    window.addEventListener("keydown", key);
    box.current?.querySelector("input")?.focus();
    return () => { window.removeEventListener("pointerdown", out); window.removeEventListener("keydown", key); };
  }, [onClose]);
  const all = visible.every(([t]) => marked.has(t));
  const apply = () => {
    const pick = find.trim() ? visible.filter(([t]) => marked.has(t)).map(([t]) => t) : [...marked];
    onChange(pick.length === entries.length ? undefined : pick);
    onClose();
  };
  return (
    <div ref={box} role="dialog" aria-label={`Filter: ${col.title}`} className="fixed z-[70] flex max-h-[min(440px,70vh)] w-[280px] flex-col rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] p-3 shadow-xl" style={{ left: Math.max(8, Math.min(at.left, (typeof window === "undefined" ? 1200 : window.innerWidth) - 292)), top: at.top }}>
      <p className="mb-2 text-xs font-bold text-[var(--lit-navy,#0B2545)]">{col.title}</p>
      <input value={find} onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") apply(); }} placeholder="Search" aria-label="Search in this list" className="h-9 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-transparent px-3 text-sm text-[var(--lit-navy,#0B2545)] outline-none focus:border-[#1565C0]" />
      <label className="mt-2 flex items-center gap-2 border-b border-[var(--lit-border-light,#DFE7EF)] pb-2 text-[13px] font-semibold text-[var(--lit-navy,#0B2545)]">
        <input type="checkbox" checked={all} onChange={(e) => setMarked((m) => { const n = new Set(m); for (const [t] of visible) if (e.target.checked) n.add(t); else n.delete(t); return n; })} className="h-4 w-4 accent-[#1565C0]" /> All
      </label>
      <ul className="min-h-0 flex-1 overflow-y-auto py-1">
        {visible.slice(0, 400).map(([t, n]) => (
          <li key={t}>
            <label className="flex items-center gap-2 rounded-lg px-1 py-1 text-[13px] text-[var(--lit-navy,#0B2545)] hover:bg-[var(--lit-cloud,#F1F5F9)]">
              <input type="checkbox" checked={marked.has(t)} onChange={(e) => setMarked((m) => { const s = new Set(m); if (e.target.checked) s.add(t); else s.delete(t); return s; })} className="h-4 w-4 shrink-0 accent-[#1565C0]" />
              <span className="min-w-0 flex-1 truncate">{t || <em className="not-italic text-[var(--lit-text-muted,#52677C)]">(empty)</em>}</span>
              <span className="text-xs tabular-nums text-[var(--lit-text-muted,#52677C)]">{n}</span>
            </label>
          </li>
        ))}
        {!visible.length ? <li className="px-1 py-2 text-xs text-[var(--lit-text-muted,#52677C)]">No entry contains “{find}”.</li> : null}
      </ul>
      <div className="mt-2 flex justify-end gap-2">
        <button type="button" onClick={() => { onChange(undefined); onClose(); }} className={adminButton("ghost", "sm")}>Remove filter</button>
        <button type="button" onClick={apply} className={adminButton("primary", "sm")}>Apply</button>
      </div>
    </div>
  );
}
