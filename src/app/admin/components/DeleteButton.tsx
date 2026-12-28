"use client";

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { Ban, Loader2, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { adminButton } from "@/components/portal/ui";
import { BIN_KINDS, TEST_SENTENCE, cancelSentence, deleteManySentence, deleteSentence, type BinCheck, type BinKind, type KeepReason } from "@/lib/admin/bin-rules";

export interface BinThing { kind: BinKind; id: string; name: string }
interface Answer { ok: boolean; error?: string; bin?: string | null; money?: boolean; filesLeft?: number; check?: BinCheck }
const OFFLINE = "There is no connection at the moment. Please try again.";

export async function askBin(body: { do: "delete" | "cancel" | "restore" | "forever"; kind: BinKind; id: string; test?: boolean }): Promise<Answer> {
  const res = await fetch("/api/admin/bin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  return ((await res?.json().catch(() => null)) as Answer | null) ?? { ok: false, error: OFFLINE };
}

/** The message after deleting, with "Undo" for ten seconds. */
function sayDeleted(text: string, bins: Array<{ kind: BinKind; bin: string }>, again: () => void) {
  toast.success(text, {
    duration: 10_000,
    action: bins.length ? {
      label: "Undo",
      onClick: () => void (async () => {
        let back = 0, why = "";
        for (const b of bins) { const r = await askBin({ do: "restore", kind: b.kind, id: b.bin }); if (r.ok) back++; else why = r.error ?? OFFLINE; }
        if (why) toast.error(why);
        else toast.success(back === 1 ? "It is back." : `${back} are back.`);
        again();
      })(),
    } : undefined,
  });
}

/** A small window in the middle of the screen. Tab stays inside, Escape closes it, the focus goes back to the button. */
export function BinDialog({ dialog, title, busy, onClose, children }: { dialog: RefObject<HTMLDialogElement | null>; title: string; busy: boolean; onClose: () => void; children: ReactNode }) {
  const id = useId();
  const onKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key !== "Tab") return;
    const all = [...(dialog.current?.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled)") ?? [])], first = all[0], last = all.at(-1);
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  return (
    <dialog ref={dialog} aria-labelledby={id} onKeyDown={onKeyDown} onCancel={(e) => { if (busy) e.preventDefault(); }} onClose={onClose}
      onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget && !busy) dialog.current?.close(); }}
      className="m-auto w-[min(92vw,26rem)] whitespace-normal rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] p-0 text-left font-sans normal-case tracking-normal shadow-xl backdrop:bg-slate-900/40">
      <div className="p-5 sm:p-6">
        <h2 id={id} className="break-words text-base font-bold leading-snug text-[var(--lit-navy,#0B2545)]">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
const TEXT = "mt-2 break-words text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)]";

/**
 * "Delete" on every row and page of Admin: one more question, then 30 days in the bin. Paid, invoiced and signed things get
 * "Cancel". `keep` is what the page knows already; the server is asked again when the question opens.
 */
export function DeleteButton({ kind, id, name, keep, backTo, onDone }: BinThing & { keep?: KeepReason | null; /** Where to go when the page of the thing is gone. */ backTo?: string; onDone?: () => void }) {
  const router = useRouter(), dialog = useRef<HTMLDialogElement>(null), stay = useRef<HTMLButtonElement>(null);
  const [check, setCheck] = useState<BinCheck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [test, setTest] = useState(false);
  const [busy, setBusy] = useState(false);

  const open = async () => {
    setCheck(null); setError(null); setTest(false);
    dialog.current?.showModal();
    stay.current?.focus();
    const res = await fetch(`/api/admin/bin?${new URLSearchParams({ kind, id })}`).catch(() => null);
    const json = (await res?.json().catch(() => null)) as Answer | null;
    if (json?.ok && json.check) setCheck(json.check); else setError(json?.error ?? OFFLINE);
  };
  const cancels = !!check?.keep && !test;
  const go = async () => {
    if (!check || busy) return;
    setBusy(true); setError(null);
    const r = await askBin(cancels ? { do: "cancel", kind, id } : { do: "delete", kind, id, ...(test ? { test: true } : {}) });
    setBusy(false);
    if (!r.ok) return setError(r.error ?? OFFLINE);
    dialog.current?.close();
    if (cancels) toast.success(r.money ? "It is cancelled. Please send the money back in Admin › Payments." : "It is cancelled.", { duration: r.money ? 10_000 : 5000 });
    else {
      sayDeleted(r.bin ? `${name} is in the bin.` : `${name} was a test and is gone.`, r.bin ? [{ kind, bin: r.bin }] : [], () => router.refresh());
      if (r.filesLeft) toast.warning("Some of its files could not be removed. This is noted under System Status.", { duration: 10_000 });
      if (backTo) router.push(backTo);
    }
    onDone?.();
    router.refresh();
  };
  const word = BIN_KINDS[kind].toLowerCase();

  return (
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={() => void open()} aria-label={`${keep ? "Cancel" : "Delete"}: ${name}`} className={adminButton("secondary", "sm", "w-[92px] shrink-0 hover:border-red-300! hover:text-red-700! max-md:min-h-[44px]")}>
        {keep ? <Ban aria-hidden className="h-3.5 w-3.5 shrink-0" /> : <Trash2 aria-hidden className="h-3.5 w-3.5 shrink-0" />}{keep ? "Cancel" : "Delete"}
      </button>
      <BinDialog dialog={dialog} busy={busy} onClose={() => setTest(false)} title={`${cancels ? "Cancel" : "Delete"} this ${word}: ${name}?`}>
        <div aria-live="polite">
          {check ? (
            <>
              {cancels && check.text ? <p className={TEXT}>{check.text}</p> : null}
              <p className={TEXT}>{test ? TEST_SENTENCE : cancels ? cancelSentence(kind, check.keep) : deleteSentence(kind)}</p>
            </>
          ) : error ? null : <p className={`${TEXT} flex items-center gap-2`}><Loader2 aria-hidden className="h-4 w-4 animate-spin" />One moment</p>}
          {error ? <p role="alert" className="mt-2 text-sm leading-relaxed text-red-700">{error}</p> : null}
        </div>
        {check?.test ? (
          <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-[var(--lit-navy,#0B2545)]">
            <input type="checkbox" checked={test} disabled={busy} onChange={(e) => setTest(e.target.checked)} className="h-5 w-5 shrink-0 accent-[#1565C0]" />This was only a test
          </label>
        ) : null}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button ref={stay} type="button" disabled={busy} onClick={() => dialog.current?.close()} className={adminButton("secondary", "md", "min-h-[44px] w-full")}>Keep it</button>
          <button type="button" disabled={!check || busy} aria-busy={busy} onClick={() => void go()} className={adminButton("danger", "md", "min-h-[44px] w-full")}>
            {busy ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null}{cancels ? "Cancel it" : "Delete"}
          </button>
        </div>
      </BinDialog>
    </span>
  );
}

/* Several rows together: boxes on the rows, and one bar that appears as soon as something is chosen. */

const Chosen = createContext<{ all: ReadonlyMap<string, BinThing>; set: (things: ReadonlyArray<BinThing>, on: boolean) => void; clear: () => void } | null>(null);
const keyOf = (t: BinThing) => `${t.kind}:${t.id}`;

export function ChooseRows({ children }: { children: ReactNode }) {
  const [all, setAll] = useState<ReadonlyMap<string, BinThing>>(new Map());
  const set = useCallback((things: ReadonlyArray<BinThing>, on: boolean) => setAll((m) => { const n = new Map(m); for (const t of things) if (on) n.set(keyOf(t), t); else n.delete(keyOf(t)); return n; }), []);
  const clear = useCallback(() => setAll(new Map()), []);
  return <Chosen.Provider value={useMemo(() => ({ all, set, clear }), [all, clear, set])}>{children}</Chosen.Provider>;
}

/** One thing: the box of its row. Several: the box that chooses the whole list. */
export function ChooseBox({ things, label }: { things: ReadonlyArray<BinThing>; label: string }) {
  const chosen = useContext(Chosen), box = useRef<HTMLInputElement>(null);
  const count = things.filter((t) => chosen?.all.has(keyOf(t))).length, every = things.length > 0 && count === things.length;
  useEffect(() => { if (box.current) box.current.indeterminate = count > 0 && !every; }, [count, every]);
  return (
    <label className="-m-3 inline-flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center" onClick={(e) => e.stopPropagation()}>
      <input ref={box} type="checkbox" aria-label={label} disabled={!things.length} checked={every} onChange={(e) => chosen?.set(things, e.target.checked)} className="h-4 w-4 accent-[#1565C0]" />
    </label>
  );
}

/** Only what is still on the screen can be deleted. */
export function ChosenBar({ shown }: { shown: ReadonlyArray<BinThing> }) {
  const chosen = useContext(Chosen);
  const things = shown.filter((t) => chosen?.all.has(keyOf(t)));
  if (!chosen || !things.length) return null;
  return (
    <div className="sticky top-2 z-20 flex items-center justify-between gap-3 rounded-2xl border border-[#1565C0]/30 bg-[var(--lit-white,#FFFFFF)] px-4 py-2.5 shadow-md">
      <span role="status" className="text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{things.length} chosen</span>
      <span className="flex items-center gap-2">
        <DeleteChosen things={things} onDone={chosen.clear} />
        <button type="button" onClick={chosen.clear} aria-label="Choose nothing" className={adminButton("ghost", "sm", "px-2.5 max-md:min-h-[44px] max-md:min-w-[44px]")}><X aria-hidden className="h-4 w-4" /></button>
      </span>
    </div>
  );
}

export function DeleteChosen({ things, onDone }: { things: ReadonlyArray<BinThing>; onDone: () => void }) {
  const router = useRouter(), dialog = useRef<HTMLDialogElement>(null), stay = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const count = things.length === 1 ? things[0].name : `${things.length} entries`;
  const go = async () => {
    setBusy(true);
    const bins: Array<{ kind: BinKind; bin: string }> = [], stayed: string[] = [];
    // One after the other: each one is checked on its own, and one that must stay does not stop the rest.
    for (const t of things) { const r = await askBin({ do: "delete", kind: t.kind, id: t.id }); if (r.ok && r.bin) bins.push({ kind: t.kind, bin: r.bin }); else stayed.push(`${t.name}: ${r.error ?? OFFLINE}`); }
    setBusy(false);
    dialog.current?.close();
    const again = () => router.refresh();
    if (bins.length) sayDeleted(bins.length === 1 ? "One entry is in the bin." : `${bins.length} entries are in the bin.`, bins, again);
    if (stayed.length) toast.error(stayed.length === 1 ? stayed[0] : `${stayed.length} entries stayed. ${stayed[0]}`, { duration: 10_000 });
    onDone();
    again();
  };
  return (
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={() => { dialog.current?.showModal(); stay.current?.focus(); }} className={adminButton("danger", "sm", "w-[92px] max-md:min-h-[44px]")}><Trash2 aria-hidden className="h-3.5 w-3.5 shrink-0" />Delete</button>
      <BinDialog dialog={dialog} busy={busy} onClose={() => undefined} title={`Delete ${count}?`}>
        <p className={TEXT}>{deleteManySentence()}</p>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button ref={stay} type="button" disabled={busy} onClick={() => dialog.current?.close()} className={adminButton("secondary", "md", "min-h-[44px] w-full")}>Keep {things.length === 1 ? "it" : "them"}</button>
          <button type="button" disabled={busy} aria-busy={busy} onClick={() => void go()} className={adminButton("danger", "md", "min-h-[44px] w-full")}>{busy ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null}Delete</button>
        </div>
      </BinDialog>
    </span>
  );
}
