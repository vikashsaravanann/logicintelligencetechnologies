"use client";

import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Check, FileText, Loader2, Paperclip, Send, Trash2 } from "lucide-react";
import { CARD, HEAD, INPUT } from "@/components/glass/style";
import type { Answer } from "@/lib/projects/answers";
import type { StepSlug } from "@/lib/projects/steps";
import { useProject } from "./ProjectFrame";

export const TEXT = "text-[15px] leading-relaxed text-slate-700";
const LABEL = "block text-center text-xs font-semibold text-slate-700";
const NO_ANSWER = "There is no connection at the moment. Nothing was sent. Please try again.";

export function Card({ title, text, children, className = "" }: { title?: string; text?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <section className={`${CARD} ${className}`}>
      {title ? <h2 className={HEAD}>{title}</h2> : null}
      {text ? <p className="mx-auto mt-1 max-w-xl text-balance text-center text-sm leading-relaxed text-slate-600">{text}</p> : null}
      {children}
    </section>
  );
}
export const Problem = ({ text }: { text: string | null }) => (text ? <p role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-800">{text}</p> : null);
export const Good = ({ children }: { children: ReactNode }) => <p role="status" className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm text-emerald-950">{children}</p>;
export function Notice({ tone = "good", title, children }: { tone?: "good" | "wait"; title?: string; children?: ReactNode }) {
  return (
    <section role="status" className={`rounded-3xl border p-5 text-center text-sm leading-relaxed [overflow-wrap:anywhere] sm:p-6 ${tone === "good" ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-amber-200 bg-amber-50 text-amber-950"}`}>
      {title ? <p className="text-base font-bold">{title}</p> : null}
      {children ? <div className={`whitespace-pre-line ${title ? "mt-1" : ""}`}>{children}</div> : null}
    </section>
  );
}

export function Field({ label, wide, ...input }: { label: string; wide?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className={`${LABEL} ${wide ? "sm:col-span-2" : ""}`}>{label}<input maxLength={200} {...input} className={`${INPUT} placeholder:font-normal`} /></label>;
}
export function Area({ label, ...area }: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <label className={LABEL}>{label}<textarea rows={4} maxLength={3000} {...area} className={`${INPUT} placeholder:font-normal h-auto min-h-24 resize-y py-3 leading-relaxed`} /></label>;
}
/** One box to tick or to choose. All boxes of a group have the same size. */
export function Pick({ kind = "checkbox", name, checked, onChange, required, children }: { kind?: "checkbox" | "radio"; name?: string; checked: boolean; onChange: (v: boolean) => void; required?: boolean; children: ReactNode }) {
  return (
    <label className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-medium leading-snug text-[var(--lit-navy,#0B2545)] transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#1565C0] ${checked ? "border-[#1565C0] bg-[#F0F8FF]" : "border-[var(--lit-border-light,#DFE7EF)] bg-white/80 hover:border-[#1565C0]/50"}`}>
      <input type={kind} name={name} checked={checked} required={required} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 shrink-0 accent-[#1565C0]" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </label>
  );
}
export const Picks = ({ label, children, hidden, one }: { label: string; hidden?: boolean; one?: boolean; children: ReactNode }) => (
  <fieldset className="mt-5 min-w-0"><legend className={hidden ? "sr-only" : "mb-2 w-full text-center text-xs font-semibold text-slate-700"}>{label}</legend><div className={`grid auto-rows-fr gap-3 ${one ? "" : "sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2"}`}>{children}</div></fieldset>
);

/** The buttons of a card: the main button at the right, or first on a phone. Always the same height. */
export function Actions({ busy, icon, main, second, onSecond }: { busy?: boolean; icon?: ReactNode; main: string; second?: string; onSecond?: () => void }) {
  const { viewer } = useProject();
  const looking = viewer !== "client";
  return (
    <>
      <div className={`mt-6 grid gap-3 ${second ? "sm:grid-cols-2" : ""}`}>
        <button type="submit" disabled={busy || looking} aria-busy={busy} className="lit-btn-pay w-full disabled:!cursor-default disabled:opacity-60 sm:order-2">{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon ?? <Check className="h-4 w-4" aria-hidden />}<span>{main}</span></button>
        {second ? <button type="button" onClick={onSecond} disabled={busy || looking} className="lit-btn-consult w-full disabled:opacity-60 sm:order-1">{second}</button> : null}
      </div>
      {looking ? <p className="mt-3 text-center text-xs text-slate-600">Only the client can do this.</p> : null}
    </>
  );
}

export async function post(url: string, body: unknown): Promise<Answer> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const json = (await res?.json().catch(() => null)) as Answer | null;
  return json && typeof json.ok === "boolean" ? json : { ok: false, error: NO_ANSWER };
}
/** Sends one form of a step. A failure is always shown, and what was written stays. */
export function useAct(slug: StepSlug) {
  const { reference, go } = useProject();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const act = async (body: Record<string, unknown>, o: { stay?: boolean } = {}): Promise<boolean> => {
    if (busy) return false;
    setBusy(true); setProblem(null);
    const answer = await post(`/api/projects/${encodeURIComponent(reference)}/${slug}`, body);
    if (!answer.ok) setProblem(answer.error ?? "This did not work just now. Please try again.");
    else if (!o.stay) go(answer.next ?? slug);
    setBusy(false);
    return answer.ok;
  };
  return { busy, problem, setProblem, act };
}

/** A few words to us: a wish for a change, a question, a message. */
export function WriteCard({ slug, act: what = "message", title, text, label, button, onClose }: { slug: StepSlug; act?: "message" | "change"; title: string; text?: string; label: string; button: string; onClose?: () => void }) {
  const { busy, problem, act } = useAct(slug);
  const [words, setWords] = useState("");
  const [sent, setSent] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if ((await act({ do: what, text: words }, { stay: what === "message" })) && what === "message") { setSent(true); setWords(""); }
  };
  return (
    <form onSubmit={(e) => void submit(e)}>
      <Card title={title} text={text}>
        <div className="mt-5"><Area label={label} required minLength={2} value={words} autoFocus={Boolean(onClose)} onChange={(e) => { setWords(e.target.value); setSent(false); }} /></div>
        <Problem text={problem} />
        {sent ? <Good>Thank you. We have your message and answer you by email.</Good> : null}
        <Actions busy={busy} icon={<Send className="h-4 w-4" aria-hidden />} main={button} second={onClose ? "Go back" : undefined} onSecond={onClose} />
      </Card>
    </form>
  );
}

const KINDS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf", "application/zip": "zip", "application/x-zip-compressed": "zip", "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx", "video/mp4": "mp4" };
const MAX = 25 * 1024 * 1024;
export interface Sent { name: string; label: string }
export const asSent = (names: readonly string[] | undefined): Sent[] => (names ?? []).map((name, i) => ({ name, label: `File ${i + 1} (${name.split(".").pop()?.toUpperCase()})` }));
/** Files go straight from the browser into our private folder. */
export function Files({ label, hint, value, onChange, max }: { label: string; hint?: string; value: Sent[]; onChange: (v: Sent[]) => void; max: number }) {
  const { reference, viewer } = useProject();
  const id = useId();
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const off = Boolean(busy) || value.length >= max || viewer !== "client";
  const add = async (chosen: File[]) => {
    if (!chosen.length) return;
    setProblem(null);
    const now = [...value];
    for (const [i, f] of chosen.entries()) {
      if (now.length >= max) { setProblem(`Please choose at most ${max} ${max === 1 ? "file" : "files"}.`); break; }
      if (!KINDS[f.type] || f.size > MAX) { setProblem(`“${f.name}” does not fit. Please choose JPG, PNG, WEBP, PDF, ZIP, DOCX or MP4 up to 25 MB.`); continue; }
      setBusy(`Sending file ${i + 1} of ${chosen.length}`);
      const place = (await post(`/api/projects/${encodeURIComponent(reference)}/files`, { type: f.type, size: f.size })) as Answer & { name?: string; url?: string };
      const sent = place.ok && place.url ? await fetch(place.url, { method: "PUT", headers: { "content-type": f.type }, body: f }).catch(() => null) : null;
      if (!sent?.ok || !place.name) { setProblem(place.error ?? `“${f.name}” could not be sent. Please try again, or send the form without it.`); continue; }
      now.push({ name: place.name, label: f.name });
      onChange([...now]);
    }
    setBusy(null);
  };
  return (
    <div className="mt-5">
      <p id={id} className="mb-1.5 text-center text-xs font-semibold text-slate-700">{label}</p>
      <label className={`lit-btn-consult w-full cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#1565C0] ${off ? "pointer-events-none opacity-60" : ""}`}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Paperclip className="h-4 w-4" aria-hidden />}<span role="status">{busy ?? "Choose files"}</span>
        <input type="file" multiple={max > 1} accept={Object.keys(KINDS).join(",")} aria-labelledby={id} disabled={off} onChange={(e) => { const chosen = [...(e.target.files ?? [])]; e.target.value = ""; void add(chosen); }} className="sr-only" />
      </label>
      {hint ? <p className="mt-2 text-center text-xs text-slate-600">{hint}</p> : null}
      {value.length ? <ul className="mt-3 grid gap-2">{value.map((f) => <li key={f.name} className="flex min-h-12 items-center gap-3 rounded-xl border border-white/80 bg-white/70 pl-4 pr-1 text-sm text-[var(--lit-navy,#0B2545)]"><FileText className="h-4 w-4 shrink-0 text-[#1565C0]" aria-hidden /><span className="min-w-0 flex-1 truncate" title={f.label}>{f.label}</span><button type="button" onClick={() => onChange(value.filter((x) => x.name !== f.name))} aria-label={`Remove ${f.label}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-white hover:text-red-700"><Trash2 className="h-4 w-4" aria-hidden /></button></li>)}</ul> : null}
      <Problem text={problem} />
    </div>
  );
}

/** What was written stays in this browser until it is sent. */
export function useDraft<T extends object>(key: string, first: T): { value: T; set: (part: Partial<T>) => void; restored: boolean; clear: () => void } {
  const [value, setValue] = useState(first);
  const [restored, setRestored] = useState(false);
  const touched = useRef(false);
  useEffect(() => {
    // Read after the first paint: the server does not know this browser.
    const t = setTimeout(() => {
      try {
        const kept = JSON.parse(localStorage.getItem(key) ?? "null") as Partial<T> | null;
        if (kept && typeof kept === "object") { setValue((v) => ({ ...v, ...kept })); setRestored(true); }
      } catch { /* a browser without storage: the form works without a draft */ }
    }, 0);
    return () => clearTimeout(t);
  }, [key]);
  useEffect(() => {
    if (!touched.current) return;
    const t = setTimeout(() => { if (touched.current) try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* no storage */ } }, 300);
    return () => clearTimeout(t);
  }, [key, value]);
  const set = useCallback((part: Partial<T>) => { touched.current = true; setValue((v) => ({ ...v, ...part })); }, []);
  const clear = useCallback(() => { touched.current = false; try { localStorage.removeItem(key); } catch { /* no storage */ } }, [key]);
  return { value, set, restored, clear };
}

/** A word and its value, one pair below the other, as on the order page. */
export function Facts({ rows }: { rows: ReadonlyArray<readonly [string, ReactNode]> }) {
  const full = rows.filter(([, v]) => v);
  return full.length ? <dl className="mt-3 divide-y divide-[#0B2545]/10 text-center">{full.map(([k, v]) => <div key={k} className="py-3.5"><dt className="text-xs text-slate-600">{k}</dt><dd className="mx-auto mt-0.5 max-w-xl whitespace-pre-line text-[15px] font-semibold leading-relaxed text-[var(--lit-navy,#0B2545)] [overflow-wrap:anywhere]">{v}</dd></div>)}</dl> : null;
}
/** One to three buttons of the same size in one row, one below the other on a phone. */
export const Row = ({ children }: { children: ReactNode }) => <div className="mt-5 grid gap-3 sm:auto-cols-fr sm:grid-flow-col">{children}</div>;
export const Out = ({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) => <a href={href} target="_blank" rel="noopener noreferrer" className="lit-btn-consult w-full">{icon}{children}</a>;
/** Boxes of the same size, two in a row. A last box without a neighbour takes the full width. */
export const Boxes = ({ children }: { children: ReactNode }) => <ol className="mt-4 grid auto-rows-fr gap-3 sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2">{children}</ol>;
/** A web address as the client wrote it, as a link that works. */
export const webLink = (url: string): string => (/^https?:\/\//i.test(url) ? url : `https://${url}`);
