"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Download, Loader2, Mail, Plus, Redo2, RotateCw, Search, Undo2, X } from "lucide-react";
import { COLUMNS, csv, show, sortValue } from "@/lib/leads-sheet/columns";
import { doubles, emailStep, todayList } from "@/lib/leads-sheet/logic";
import { DeleteChosen } from "../components/DeleteButton";
import { AdminEmpty, adminButton } from "../components/ui";
import { FilterMenu } from "./FilterMenu";
import { Grid, type Filters, type Sort } from "./Grid";
import { LeadPage } from "./LeadPage";
import { Numbers } from "./Numbers";
import { TestRun } from "./TestRun";
import { Today } from "./Today";
import { Writer } from "./Writer";
import { useOrders } from "./orders";
import { useLeads } from "./store";

type Tab = "today" | "all" | "numbers";
const TABS: ReadonlyArray<[Tab, string]> = [["today", "Today"], ["all", "All leads"], ["numbers", "Numbers"]];

export function LeadsSheet() {
  const store = useLeads();
  const { leads, today, error, setError, load, add, undo, redo } = store;
  const [tab, setTab] = useState<Tab>("today");
  const [find, setFind] = useState("");
  const query = useDeferredValue(find.trim().toLowerCase());
  const [sort, setSort] = useState<Sort | null>(null);
  const [filters, setFilters] = useState<Filters>({});
  const [menu, setMenu] = useState<{ key: string; at: { left: number; top: number } } | null>(null);
  const [aside, setAside] = useState(false);
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  // The open business stands in the address (?lead=12), so that the Back button of the browser closes the page.
  const number = useSearchParams().get("lead"), open = number ? leads?.find((l) => String(l.no) === number)?.id ?? null : null;
  const [trip, setTrip] = useState<{ ids: string[]; letter: boolean }>({ ids: [], letter: false });
  const pushed = useRef(false);
  const orderStore = useOrders(store.db);
  const [writing, setWriting] = useState<string[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const say = useCallback((text: string) => {
    setNote(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setNote(null), Math.max(4000, text.length * 70));
  }, []);
  useEffect(() => {
    // Ctrl+F searches in the sheet, because the browser only finds the rows that are drawn.
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f" && search.current) { e.preventDefault(); search.current.focus(); search.current.select(); } };
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); if (timer.current) clearTimeout(timer.current); };
  }, []);

  // Answers from the mailbox come in when the sheet opens, and every ten minutes while it is on the screen.
  const [answers, setAnswers] = useState<"reading" | "failed" | string | null>(null);
  useEffect(() => {
    let stop = false;
    const read = async () => {
      if (document.visibilityState !== "visible") return;
      setAnswers((a) => a ?? "reading");
      const ok = await fetch("/api/admin/leads-sheet/refresh", { method: "POST" }).then((r) => r.ok, () => false);
      if (!stop) setAnswers(ok ? new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "failed");
    };
    const first = setTimeout(() => void read(), 1500), every = setInterval(() => void read(), 10 * 60_000);
    return () => { stop = true; clearTimeout(first); clearInterval(every); };
  }, []);
  const twice = useMemo(() => doubles(leads ?? []), [leads]);

  const here = useMemo(() => (leads ?? []).filter((l) => l.archived === aside), [aside, leads]);
  const rows = useMemo(() => {
    const active = Object.entries(filters).map(([k, v]) => [COLUMNS.find((c) => c.key === k)!, new Set(v)] as const);
    const words = query.split(/\s+/).filter(Boolean);
    const out = here.filter((l) => {
      if (!active.every(([c, v]) => v.has(show(l, c, today)))) return false;
      if (!words.length) return true;
      const text = [l.no, l.name, l.town, l.region, l.trade, l.website, l.email, l.phone, l.phone?.replace(/\D/g, ""), l.contact, l.fault, l.notes, l.answer].join(" ").toLowerCase();
      return words.every((w) => text.includes(w));
    });
    if (!sort) return out;
    const c = COLUMNS.find((x) => x.key === sort.key)!;
    return out.map((l) => [sortValue(l, c, today), l] as const).sort(([a, x], [b, y]) => {
      if (a === b) return x.no - y.no;
      if (a === null) return 1;
      if (b === null) return -1;
      return (typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b))) * (sort.down ? -1 : 1);
    }).map(([, l]) => l);
  }, [filters, here, query, sort, today]);

  const onCheck = useCallback((ids: string[], on: boolean) => setChecked((s) => { const n = new Set(s); for (const id of ids) if (on) n.add(id); else n.delete(id); return n; }), []);
  const show1 = useCallback((id: string | null) => {
    const no = id ? leads?.find((l) => l.id === id)?.no : null, q = new URLSearchParams(window.location.search);
    if (no) q.set("lead", String(no)); else q.delete("lead");
    return `${window.location.pathname}${q.size ? `?${q}` : ""}`;
  }, [leads]);
  /** Opens the page of a business. "Next" goes on in the list where it was opened. */
  const openLead = useCallback((id: string, ids?: string[], letter = false) => {
    setTrip({ ids: ids?.includes(id) ? ids : [...new Set([id, ...(leads ?? []).filter((l) => !l.archived).map((l) => l.id)])], letter });
    pushed.current = true;
    window.history.pushState(null, "", show1(id));
  }, [leads, show1]);
  const go = useCallback((id: string) => { setTrip((t) => ({ ...t, letter: false })); window.history.replaceState(null, "", show1(id)); }, [show1]);
  const closeLead = useCallback(() => { if (pushed.current) { pushed.current = false; window.history.back(); } else window.history.replaceState(null, "", show1(null)); }, [show1]);
  const chosen = useMemo(() => (leads ?? []).filter((l) => checked.has(l.id)), [checked, leads]);
  const letters = chosen.filter((l) => emailStep(l)).map((l) => l.id);
  const list = useMemo(() => rows.map((l) => l.id), [rows]);
  const openRow = useCallback((id: string) => openLead(id, list), [list, openLead]), writeRow = useCallback((id: string) => openLead(id, list, true), [list, openLead]);
  const mine = useMemo(() => orderStore.orders.filter((o) => ["ask", "held", "accepted", "repaired"].includes(o.status)), [orderStore.orders]);
  const due = useMemo(() => (leads ? todayList(leads, today).due.length : 0) + mine.length, [leads, mine, today]);
  const all = useMemo(() => (leads ?? []).filter((l) => !l.archived).map((l) => l.id), [leads]);
  const closeMenu = useCallback(() => setMenu(null), []);
  const closeWriter = useCallback(() => setWriting(null), []);

  const download = () => {
    const url = URL.createObjectURL(new Blob([csv(rows, COLUMNS, today)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `LIT-leads-${today}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  return (
    <div className={tab === "all" ? "flex h-[calc(100dvh-150px)] min-h-[460px] flex-col gap-3" : "space-y-4"}>
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Views" className="flex gap-1 rounded-2xl bg-[var(--lit-cloud,#F1F5F9)] p-1">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`h-9 rounded-xl px-3.5 text-[13px] font-semibold ${tab === id ? "bg-[var(--lit-white,#FFFFFF)] text-[var(--lit-navy,#0B2545)] shadow-sm" : "text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-navy,#0B2545)]"}`}>
              {label}{id === "today" && due ? <span className="ml-1.5 rounded-full bg-[#1565C0] px-1.5 py-0.5 text-[10px] text-white">{due}</span> : null}
            </button>
          ))}
        </div>
        {tab === "all" && leads ? (
          <>
            <label className="relative min-w-[180px] flex-1 sm:max-w-xs"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--lit-text-muted,#52677C)]" aria-hidden /><input ref={search} value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search" aria-label="Search in all leads" className="h-10 w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] pl-9 pr-3 text-sm text-[var(--lit-navy,#0B2545)] outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/15" /></label>
            <span className="flex items-center gap-1">
              <button type="button" onClick={undo} disabled={!store.canUndo} aria-label="Undo" title="Undo (Ctrl+Z)" className={adminButton("ghost", "md", "px-2.5")}><Undo2 className="h-4 w-4" aria-hidden /></button>
              <button type="button" onClick={redo} disabled={!store.canRedo} aria-label="Redo" title="Redo (Ctrl+Y)" className={adminButton("ghost", "md", "px-2.5")}><Redo2 className="h-4 w-4" aria-hidden /></button>
              <button type="button" onClick={download} aria-label="Download this list for Excel" title="Download this list for Excel" className={adminButton("ghost", "md", "px-2.5")}><Download className="h-4 w-4" aria-hidden /></button>
              <button type="button" onClick={() => setAdding(true)} className={adminButton("secondary")}><Plus className="h-4 w-4" aria-hidden />New row</button>
            </span>
            {letters.length ? <button type="button" onClick={() => setWriting(letters)} className={adminButton("primary")}><Mail className="h-4 w-4" aria-hidden />Write to {letters.length}</button> : null}
            {chosen.length ? <DeleteChosen things={chosen.map((l) => ({ kind: "lead", id: l.id, name: l.name }))} onDone={() => { setChecked(new Set()); void load(); }} /> : null}
          </>
        ) : null}
      </div>
      {tab === "all" && leads && (Object.keys(filters).length || checked.size || aside || here.length !== leads.length) ? (
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--lit-text-muted,#52677C)]">
          {Object.entries(filters).map(([k, v]) => <button key={k} type="button" onClick={() => setFilters((f) => { const n = { ...f }; delete n[k]; return n; })} className="inline-flex h-7 items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 font-semibold text-[#1565C0]">{COLUMNS.find((c) => c.key === k)?.title}: {v.length === 1 ? v[0] || "(empty)" : `${v.length} entries`}<X className="h-3 w-3" aria-hidden /><span className="sr-only">Remove this filter</span></button>)}
          {checked.size ? <button type="button" onClick={() => setChecked(new Set())} className="inline-flex h-7 items-center gap-1 rounded-full bg-slate-100 px-2.5 font-semibold text-slate-700">{checked.size} chosen<X className="h-3 w-3" aria-hidden /><span className="sr-only">Choose nothing</span></button> : null}
          <button type="button" onClick={() => setAside(!aside)} aria-pressed={aside} className="inline-flex h-7 items-center rounded-full px-2.5 font-semibold underline-offset-2 hover:underline">{aside ? "Back to all leads" : `Put aside (${leads.length - here.length})`}</button>
        </div>
      ) : null}
      {leads && answers ? <p role="status" className="text-xs text-[var(--lit-text-muted,#52677C)]">{answers === "reading" ? "Reading the mailbox for answers" : answers === "failed" ? "The mailbox could not be read just now. The next try is in ten minutes." : `Mailbox read at ${answers}. Answers by email and WhatsApp come into the sheet by themselves.`}</p> : null}
      {tab !== "numbers" && twice.length ? (
        <div role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
          <span className="min-w-0 flex-1">{twice.slice(0, 3).map((t) => `Rows ${t.rows.join(" and ")} have the same ${t.what} “${t.value}”.`).join(" ")} Was one of them changed by mistake?</span>
          <button type="button" onClick={() => { setTab("all"); setAside(false); setFilters({}); setFind(twice[0].value); }} className={adminButton("secondary", "sm")}>Show the rows</button>
        </div>
      ) : null}
      {error ? <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800"><span>{error}</span><span className="flex gap-1"><button type="button" onClick={() => void load()} className={adminButton("danger", "sm")}><RotateCw className="h-3.5 w-3.5" aria-hidden />Load again</button><button type="button" aria-label="Hide this message" onClick={() => setError(null)} className="rounded-lg p-2"><X className="h-3.5 w-3.5" aria-hidden /></button></span></div> : null}
      {!leads ? (error ? null : <p role="status" className="flex items-center justify-center gap-2 py-24 text-sm text-[var(--lit-text-muted,#52677C)]"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Loading the leads</p>)
        : !leads.length ? <AdminEmpty title="The sheet is empty" body="Add the first business with “New row” in the view “All leads”." />
          : tab === "today" ? <Today leads={leads} today={today} orders={mine} act={orderStore.act} say={say} onOpen={openLead} onWrite={(ids) => (ids.length === 1 ? openLead(ids[0], undefined, true) : setWriting(ids))} />
            : tab === "numbers" ? <div className="space-y-5"><Numbers leads={leads} today={today} /><TestRun store={orderStore} say={say} /></div>
              : <Grid store={store} rows={rows} checked={checked} onCheck={onCheck} onOpen={openRow} onWrite={writeRow} sort={sort} onSort={setSort} filters={filters} onFilter={(key, r) => setMenu({ key, at: { left: r.left, top: r.bottom + 6 } })} say={say} />}
      {menu && leads ? <FilterMenu key={menu.key} column={menu.key} at={menu.at} leads={here} today={today} chosen={filters[menu.key]} onClose={closeMenu} onChange={(v) => setFilters((f) => { const n = { ...f }; if (v) n[menu.key] = v; else delete n[menu.key]; return n; })} /> : null}
      {adding ? <NewRow onClose={() => setAdding(false)} onAdd={async (name) => { const id = await add(name); setAdding(false); if (id) { openLead(id); say("The row was added. Fill in the details at the bottom."); } }} /> : null}
      {open ? <LeadPage store={store} orderStore={orderStore} id={open} queue={trip.ids.includes(open) ? trip.ids : all} toLetter={trip.letter} onGo={go} onClose={closeLead} say={say} /> : null}
      {writing ? <Writer store={store} ids={writing} onClose={closeWriter} say={say} /> : null}
      {note ? <p role="status" className="pointer-events-none fixed bottom-5 left-1/2 z-[90] w-max max-w-[92vw] -translate-x-1/2 rounded-2xl bg-[#0B2545] px-4 py-2.5 text-[13px] font-medium text-white shadow-xl">{note}</p> : null}
    </div>
  );
}

function NewRow({ onClose, onAdd }: { onClose: () => void; onAdd: (name: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0B2545]/30 p-4" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form role="dialog" aria-modal="true" aria-label="New row" className="w-full max-w-sm rounded-3xl bg-[var(--lit-white,#FFFFFF)] p-5 shadow-2xl" onKeyDown={(e) => { if (e.key === "Escape") onClose(); }} onSubmit={(e) => { e.preventDefault(); if (!name.trim() || busy) return; setBusy(true); void onAdd(name.trim().slice(0, 200)); }}>
        <label className="block text-sm font-semibold text-[var(--lit-navy,#0B2545)]">Name of the business<input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-transparent px-3 text-sm font-normal outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/15" /></label>
        <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={onClose} className={adminButton("ghost")}>Cancel</button><button type="submit" disabled={!name.trim() || busy} className={adminButton("primary")}>Add row</button></div>
      </form>
    </div>
  );
}
