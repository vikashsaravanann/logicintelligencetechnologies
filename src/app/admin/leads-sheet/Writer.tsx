"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, ExternalLink, ImagePlus, Loader2, Monitor, Pin, RotateCcw, Send, Smartphone, Square, X } from "lucide-react";
import { STEP_NAME, emailStep, isFresh, lastSeen, showDay, type Lead } from "@/lib/leads-sheet/logic";
import { SITE, TEMPLATES, letterBase, renderLetter, type Picture, type Slot, type TemplateId } from "@/lib/leads-sheet/letters";
import { drawSlot, fitPhoto, slotKey } from "@/lib/leads-sheet/letters/draw";
import { adminButton } from "../components/ui";
import type { LeadStore } from "./store";

interface Made extends Picture { blob: Blob; name: string }
type Texts = Record<string, string>;
const CHOSEN = "lit-letter-template", PINS = "lit-letter-pins";
const PAUSE = 25; // seconds between two letters when several go out one after the other
/** These texts belong to one business; everything else can be kept for all letters. */
const PERSONAL = new Set(["subject", "message", "for", "sub", "name", "fault", "pill", "f1b", "f2b", "c2s", "s1a", "s2a", "s3a", "d1s", "wtext", "button"]);
/** These texts stay when another template is chosen. */
const SHARED = new Set(["subject", "message", "button"]);
const slotOf = (id: string, step: number, template: string, key: string) => (SHARED.has(key) ? `${id}:${step}` : `${id}:${step}:${template}`);

function read<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
function write(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window */ }
}
/** What was typed stays while the sheet is open, also after going to another business and back. */
let kept: Record<string, Texts> = {};
const wait = (ms: number, signal: AbortSignal) => new Promise<void>((ok) => { const t = setTimeout(ok, ms); signal.addEventListener("abort", () => { clearTimeout(t); ok(); }, { once: true }); });

/**
 * Writes and sends letters. In the page of one business it is a part of that page (`embedded`); for several businesses
 * it is a window of its own that goes from one to the next. Every text and every picture can be changed.
 */
export function Writer({ store, ids, onClose, say, embedded = false }: { store: LeadStore; ids: string[]; onClose: () => void; say: (t: string) => void; embedded?: boolean }) {
  const { db, leads, today, save, take } = store;
  const [several] = useState(ids);
  const queue = embedded ? ids : several;
  const [index, setIndex] = useState(0);
  const [template, setTemplate] = useState<TemplateId>(() => { const t = read<string>(CHOSEN, "two"); return TEMPLATES.some((x) => x.id === t) ? (t as TemplateId) : "two"; });
  const [pins, setPins] = useState<Record<string, Texts>>(() => read(PINS, {}));
  const [typed, setTyped] = useState<Record<string, Texts>>(() => kept);
  const [photos, setPhotos] = useState<Record<string, Record<string, Made>>>({});
  const [drawn, setDrawn] = useState<Record<string, Made>>({});
  const [shot, setShot] = useState<{ id: string; url: string; blob: Blob } | null>(null);
  const [tanglish, setTanglish] = useState(false);
  const [phone, setPhone] = useState(false);
  const [side, setSide] = useState<"text" | "view">("text");
  const [busy, setBusy] = useState<"send" | "test" | "all" | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [sent, setSent] = useState<Record<string, true>>({});
  const run = useRef<AbortController | null>(null);
  const memory = useRef(new Map<string, Made>());

  const lead = leads?.find((l) => l.id === queue[index]) ?? null;
  const step = lead ? emailStep(lead) : null;
  const assets = typeof window === "undefined" ? `${SITE}/email-assets` : `${window.location.origin}/email-assets`;

  // The marked picture of the fault lies in a private folder; only the signed-in founder can load it.
  useEffect(() => {
    if (!lead?.shot) return;
    let stop = false;
    void db.storage.from("lead-shots").download(lead.shot).then(({ data }) => { if (!stop && data) setShot({ id: lead.id, blob: data, url: URL.createObjectURL(data) }); });
    return () => { stop = true; };
  }, [db, lead?.id, lead?.shot]);
  useEffect(() => () => { run.current?.abort(); }, []);
  useEffect(() => { kept = typed; }, [typed]);
  useEffect(() => {
    if (embedded) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onClose(); };
    window.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = ""; };
  }, [busy, embedded, onClose]);

  /** Everything that makes up the letter for one business. */
  const compose = useCallback((l: Lead, s: NonNullable<ReturnType<typeof emailStep>>, picture: string | null, pictures: Record<string, Picture>, folder = assets) => {
    const own = { ...typed[`${l.id}:${s}`], ...typed[`${l.id}:${s}:${template}`] };
    return renderLetter(template, { base: letterBase(l, s, tanglish && s === 1, picture), values: { ...pins[template], ...own }, pictures, assets: folder, unsubscribe: `${SITE}/unsubscribe` });
  }, [assets, pins, tanglish, template, typed]);

  const myShot = lead && shot?.id === lead.id ? shot : null;
  const place = lead && step ? `${lead.id}:${step}:${template}` : "";
  const mine = useMemo(() => photos[place] ?? {}, [photos, place]);
  const pictures = useMemo(() => ({ ...drawn, ...mine }), [drawn, mine]);
  const letter = useMemo(() => (lead && step ? compose(lead, step, myShot?.url ?? null, pictures) : null), [compose, lead, myShot, pictures, step]);

  /** Draws headlines and cards; what was drawn before comes from memory. */
  const draw = useCallback(async (slots: Slot[]): Promise<Record<string, Made>> => {
    const out: Record<string, Made> = {};
    await Promise.all(slots.map(async (s) => {
      if (!s.art || !s.value.trim()) return;
      const name = `${await slotKey(s)}`;
      let m = memory.current.get(name);
      if (!m) {
        const d = await drawSlot(s, assets);
        if (!d) return;
        m = { blob: d.blob, w: d.w, h: d.h, url: URL.createObjectURL(d.blob), name: `${name}.${d.blob.type === "image/jpeg" ? "jpg" : "png"}` };
        memory.current.set(name, m);
      }
      out[s.key] = m;
    }));
    return out;
  }, [assets]);

  const wanted = JSON.stringify(letter?.slots.filter((s) => s.art).map((s) => [s.key, s.value, s.art]) ?? []);
  useEffect(() => {
    if (!letter) return;
    let stop = false;
    const t = setTimeout(() => { void draw(letter.slots).then((d) => { if (!stop) setDrawn(d); }).catch(() => { if (!stop) setProblem("The headlines could not be drawn. Check your connection and open the letter again."); }); }, 160);
    return () => { stop = true; clearTimeout(t); };
    // Only the drawn parts matter here, not every letter that is typed elsewhere.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, draw]);

  const at = (key: string) => (lead && step ? slotOf(lead.id, step, template, key) : "");
  const set = (key: string, value: string) => { setProblem(null); setTyped((t) => ({ ...t, [at(key)]: { ...t[at(key)], [key]: value } })); };
  const reset = (key: string) => setTyped((t) => { const n = { ...t[at(key)] }; delete n[key]; return { ...t, [at(key)]: n }; });
  const pin = (key: string, value: string | null) => setPins((p) => { const n = { ...p[template] }; if (value === null) delete n[key]; else n[key] = value; const all = { ...p, [template]: n }; write(PINS, all); return all; });
  const choosePhoto = async (slot: Slot, file: File | undefined) => {
    if (!file || !slot.size) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) { setProblem("Please choose a JPG, PNG or WebP picture."); return; }
    try {
      const f = await fitPhoto(file, ...slot.size);
      const id = [...new Uint8Array(await crypto.subtle.digest("SHA-256", await f.blob.arrayBuffer()))].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
      setPhotos((p) => ({ ...p, [place]: { ...p[place], [slot.key]: { blob: f.blob, w: f.w, h: f.h, url: URL.createObjectURL(f.blob), name: `${id}.jpg` } } }));
      setProblem(null);
    } catch { setProblem("This picture could not be opened. Please choose another one."); }
  };

  /** Puts a picture into the public folder for emails. The same picture is stored only once. */
  const upload = useCallback(async (m: { blob: Blob; name: string }): Promise<string> => {
    const { error } = await db.storage.from("email-media").upload(m.name, m.blob, { contentType: m.blob.type, cacheControl: "31536000", upsert: false });
    if (error && !/exist|duplicate/i.test(error.message)) throw new Error("A picture could not be uploaded. Nothing was sent.");
    return db.storage.from("email-media").getPublicUrl(m.name).data.publicUrl;
  }, [db]);

  const deliver = useCallback(async (l: Lead, test: boolean): Promise<{ ok: boolean; error?: string }> => {
    const s = emailStep(l);
    if (!s) return { ok: false, error: "This business gets no email at the moment." };
    try {
      let picture = shot?.id === l.id ? shot : null;
      if (l.shot && !picture) {
        const { data } = await db.storage.from("lead-shots").download(l.shot);
        if (data) picture = { id: l.id, blob: data, url: URL.createObjectURL(data) };
      }
      const own = photos[`${l.id}:${s}:${template}`] ?? {};
      const first = compose(l, s, picture?.url ?? null, own);
      const all: Record<string, Made> = { ...(await draw(first.slots)), ...own };
      const second = compose(l, s, picture?.url ?? null, all);
      if (picture && (second.slots.some((x) => x.key === "shot") && !all.shot)) all.shot = { blob: picture.blob, w: 300, h: 650, url: picture.url, name: `shot-${[...new Uint8Array(await crypto.subtle.digest("SHA-256", await picture.blob.arrayBuffer()))].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("")}.jpg` };
      const urls: Record<string, Picture> = {};
      await Promise.all(Object.entries(all).map(async ([k, m]) => { urls[k] = { url: await upload(m), w: Math.round(m.w), h: Math.round(m.h) }; }));
      const values = Object.fromEntries(second.slots.filter((x) => x.kind !== "picture" && x.value !== x.standard).map((x) => [x.key, x.value]));
      const subject = typed[`${l.id}:${s}`]?.subject;
      const res = await fetch("/api/admin/leads-sheet/send", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ leadId: l.id, step: s, template, tanglish: tanglish && s === 1, values: subject === undefined ? values : { ...values, subject }, pictures: urls, test }) });
      const json = (await res.json().catch(() => null)) as { ok: boolean; error?: string; to?: string; lead?: Lead } | null;
      if (!res.ok || !json?.ok) return { ok: false, error: json?.error ?? "The server did not answer. Look into the sheet before you try again." };
      if (json.lead) take(json.lead);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error && e.message.endsWith("sent.") ? e.message : "The connection was interrupted. Look into the sheet before you try again." };
    }
  }, [compose, db, draw, photos, shot, take, tanglish, template, typed, upload]);

  const next = () => { setProblem(null); if (embedded) return; if (index < queue.length - 1) setIndex(index + 1); else onClose(); };
  const sendOne = async () => {
    if (!lead) return;
    setBusy("send"); setProblem(null);
    const r = await deliver(lead, false);
    setBusy(null);
    if (!r.ok) { setProblem(r.error ?? null); return; }
    setSent((x) => ({ ...x, [lead.id]: true }));
    say(`Sent to ${lead.name}.`);
    next();
  };
  const sendTest = async () => {
    if (!lead) return;
    setBusy("test"); setProblem(null);
    const r = await deliver(lead, true);
    setBusy(null);
    if (r.ok) say("The test is on its way to your own mailbox."); else setProblem(r.error ?? null);
  };
  const ready = (l: Lead | undefined): l is Lead => !!l && !!emailStep(l) && (emailStep(l) !== 1 || isFresh(l, today));
  const rest = queue.slice(index).map((id) => leads?.find((l) => l.id === id)).filter((l): l is Lead => ready(l) && !sent[l.id]);
  const sendAll = async () => {
    const ctl = new AbortController();
    run.current = ctl;
    setBusy("all"); setProblem(null);
    let done = 0;
    for (const [i, l] of rest.entries()) {
      if (ctl.signal.aborted) break;
      setIndex(queue.indexOf(l.id));
      setProgress(`${i + 1} of ${rest.length}: ${l.name}`);
      const r = await deliver(l, false);
      if (!r.ok) { setProblem(`${l.name}: ${r.error} ${done} letters went out before.`); break; }
      done++;
      setSent((x) => ({ ...x, [l.id]: true }));
      if (i < rest.length - 1) { setProgress(`${i + 1} of ${rest.length} sent. The next one goes out in ${PAUSE} seconds.`); await wait(PAUSE * 1000, ctl.signal); }
    }
    run.current = null;
    setBusy(null); setProgress(null);
    if (done) say(`${done} ${done === 1 ? "letter" : "letters"} sent.`);
    if (done === rest.length) onClose();
  };

  const field = (s: Slot) => {
    const own = typed[at(s.key)]?.[s.key], pinned = pins[template]?.[s.key];
    const long = s.kind === "text" || s.kind === "drawing" || s.value.includes("\n") || s.value.length > 90;
    const look = "w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] px-3 py-2 text-sm leading-relaxed text-[var(--lit-navy,#0B2545)] outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/15";
    return (
      <div key={s.key}>
        <div className="mb-1 flex items-center justify-between gap-2">
          <label htmlFor={`f-${s.key}`} className="text-xs font-semibold text-[var(--lit-navy,#0B2545)]">{s.label}</label>
          <span className="flex items-center gap-1">
            {own !== undefined && own !== s.standard ? <button type="button" onClick={() => reset(s.key)} title="Back to the prepared text" aria-label={`Back to the prepared text: ${s.label}`} className="rounded-md p-1 text-[var(--lit-text-muted,#52677C)] hover:bg-[var(--lit-cloud,#F1F5F9)]"><RotateCcw className="h-3.5 w-3.5" aria-hidden /></button> : null}
            {!PERSONAL.has(s.key) && s.kind !== "picture" ? <button type="button" aria-pressed={pinned !== undefined} onClick={() => pin(s.key, pinned === undefined ? s.value : null)} title={pinned === undefined ? "Use this text in all letters of this template" : "Kept for all letters. Press to stop."} aria-label={`Use in all letters: ${s.label}`} className={`rounded-md p-1 ${pinned === undefined ? "text-[var(--lit-text-muted,#52677C)] hover:bg-[var(--lit-cloud,#F1F5F9)]" : "bg-[#1565C0] text-white"}`}><Pin className="h-3.5 w-3.5" aria-hidden /></button> : null}
          </span>
        </div>
        {s.kind === "picture" ? (
          <label className={`${adminButton("secondary", "sm")} cursor-pointer`}><ImagePlus className="h-3.5 w-3.5" aria-hidden />{mine[s.key] ? "Choose another picture" : "Change picture"}<input id={`f-${s.key}`} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { void choosePhoto(s, e.target.files?.[0]); e.target.value = ""; }} /></label>
        ) : long ? (
          <textarea id={`f-${s.key}`} value={s.value} rows={s.key === "message" ? 11 : Math.min(6, Math.max(2, s.value.split("\n").length + 1))} onChange={(e) => set(s.key, e.target.value)} className={`${look} resize-y`} />
        ) : <input id={`f-${s.key}`} value={s.value} onChange={(e) => set(s.key, e.target.value)} className={look} />}
      </div>
    );
  };

  const slots = letter?.slots ?? [];
  const main = ["title", "message", "button"].map((k) => slots.find((s) => s.key === k)).filter((s): s is Slot => !!s);
  const texts = slots.filter((s) => !main.includes(s) && s.kind !== "picture"), places = slots.filter((s) => s.kind === "picture");
  const subject = lead && step ? typed[at("subject")]?.subject ?? letter?.subject ?? "" : "";
  const seen = lead ? lastSeen(lead) : null;
  const stale = !!lead && step === 1 && !isFresh(lead, today);

  return (
    <div role={embedded ? "group" : "dialog"} aria-modal={embedded ? undefined : true} aria-label="Write an email" className={embedded ? "overflow-hidden rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)]" : "fixed inset-0 z-[60] flex flex-col bg-[var(--lit-white,#FFFFFF)]"}>
      <header className={`flex flex-wrap items-center gap-2 border-b border-[var(--lit-border-light,#DFE7EF)] px-3 sm:px-5 ${embedded ? "py-4" : "py-2.5"}`}>
        {embedded ? (
          <div className="w-full text-center">
            <h3 className="text-base font-bold text-[var(--lit-navy,#0B2545)]">{step ? `Write the email: ${STEP_NAME[step].toLowerCase()}` : "Email"}</h3>
            {lead?.email ? <p className="mt-0.5 break-words text-[13px] text-[var(--lit-text-muted,#52677C)]">To {lead.email}</p> : null}
          </div>
        ) : (<>
        <button type="button" onClick={onClose} disabled={!!busy} aria-label="Close" className="rounded-xl p-2 text-[var(--lit-navy,#0B2545)] hover:bg-[var(--lit-cloud,#F1F5F9)] disabled:opacity-40"><X className="h-5 w-5" aria-hidden /></button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-bold text-[var(--lit-navy,#0B2545)]">{lead?.name ?? "Leads"}</h2>
          <p className="truncate text-xs text-[var(--lit-text-muted,#52677C)]">{lead ? [step ? STEP_NAME[step] : null, lead.email, lead.town].filter(Boolean).join(" · ") : ""}</p>
        </div>
        {queue.length > 1 ? (
          <span className="flex items-center gap-1 text-xs font-semibold text-[var(--lit-navy,#0B2545)]">
            <button type="button" aria-label="Previous business" disabled={!index || !!busy} onClick={() => { setProblem(null); setIndex(index - 1); }} className="rounded-lg p-1.5 hover:bg-[var(--lit-cloud,#F1F5F9)] disabled:opacity-30"><ChevronLeft className="h-4 w-4" aria-hidden /></button>
            {index + 1} of {queue.length}
            <button type="button" aria-label="Next business" disabled={index === queue.length - 1 || !!busy} onClick={() => { setProblem(null); setIndex(index + 1); }} className="rounded-lg p-1.5 hover:bg-[var(--lit-cloud,#F1F5F9)] disabled:opacity-30"><ChevronRight className="h-4 w-4" aria-hidden /></button>
          </span>
        ) : null}
        </>)}
        <div className={`w-full gap-1 rounded-xl bg-[var(--lit-cloud,#F1F5F9)] p-1 lg:hidden ${embedded && !letter ? "hidden" : "flex"}`}>
          {(["text", "view"] as const).map((t) => <button key={t} type="button" aria-pressed={side === t} onClick={() => setSide(t)} className={`h-9 flex-1 rounded-lg text-xs font-semibold ${side === t ? "bg-[var(--lit-white,#FFFFFF)] text-[var(--lit-navy,#0B2545)] shadow-sm" : "text-[var(--lit-text-muted,#52677C)]"}`}>{t === "text" ? "Text" : "Preview"}</button>)}
        </div>
      </header>

      {!lead || !step || !letter ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
          <p className="max-w-md text-sm text-[var(--lit-navy,#0B2545)]">{lead ? (lead.email ? `${lead.name} gets no email at the moment: the last step is done, or the business has already answered.` : `${lead.name} has no email address. Use the phone or the form on the website.`) : "This business is no longer in the sheet."}</p>
          {embedded ? null : <button type="button" onClick={next} className={adminButton("primary")}>{index < queue.length - 1 ? "Next business" : "Close"}</button>}
        </div>
      ) : (
        <div className={embedded ? "flex min-h-0 lg:h-[800px]" : "flex min-h-0 flex-1"}>
          <div className={`${side === "text" ? "flex" : "hidden"} min-h-0 w-full flex-col lg:flex lg:w-[440px] lg:shrink-0 lg:border-r lg:border-[var(--lit-border-light,#DFE7EF)]`}>
            <div className={`min-h-0 flex-1 space-y-4 px-4 py-4 sm:px-5 ${embedded ? "lg:overflow-y-auto" : "overflow-y-auto"}`}>
              <fieldset disabled={!!busy} className="space-y-4">
                <div role="radiogroup" aria-label="Template" className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {TEMPLATES.map((t) => (
                    <button key={t.id} type="button" role="radio" aria-checked={template === t.id} onClick={() => { setTemplate(t.id); write(CHOSEN, t.id); }} className={`rounded-xl border px-3 py-2 text-left ${template === t.id ? "border-[#1565C0] bg-[#1565C0]/[0.07] ring-1 ring-[#1565C0]" : "border-[var(--lit-border-light,#DFE7EF)] hover:border-[#1565C0]"}`}>
                      <span className="block text-[13px] font-semibold text-[var(--lit-navy,#0B2545)]">{t.name}</span>
                      <span className="block text-[11px] leading-snug text-[var(--lit-text-muted,#52677C)]">{t.note}</span>
                    </button>
                  ))}
                </div>
                {step === 1 && lead.tanglish.length ? (
                  <label className="flex items-center gap-2 text-sm text-[var(--lit-navy,#0B2545)]"><input type="checkbox" checked={tanglish} onChange={(e) => { setTanglish(e.target.checked); reset("message"); reset("subject"); }} className="h-4 w-4 accent-[#1565C0]" />Write the message in Tanglish</label>
                ) : null}
                <div>
                  <label htmlFor="f-subject" className="mb-1 block text-xs font-semibold text-[var(--lit-navy,#0B2545)]">Subject</label>
                  <input id="f-subject" value={subject} maxLength={150} onChange={(e) => set("subject", e.target.value)} className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] px-3 py-2 text-sm text-[var(--lit-navy,#0B2545)] outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/15" />
                </div>
                {main.map(field)}
                {texts.length ? <details className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-3 py-2"><summary className="cursor-pointer text-sm font-semibold text-[var(--lit-navy,#0B2545)]">All other texts ({texts.length})</summary><div className="space-y-4 py-3">{texts.map(field)}</div></details> : null}
                {places.length ? <details className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-3 py-2"><summary className="cursor-pointer text-sm font-semibold text-[var(--lit-navy,#0B2545)]">Pictures ({places.length})</summary><div className="space-y-4 py-3">{places.map(field)}<p className="text-xs text-[var(--lit-text-muted,#52677C)]">Use only pictures that belong to you or that you may use.</p></div></details> : null}
              </fieldset>
            </div>
            <footer className="space-y-2 border-t border-[var(--lit-border-light,#DFE7EF)] px-4 py-3 sm:px-5">
              {stale ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
                  <p>{seen ? `The fault was last seen on ${showDay(seen)}.` : "Nobody has looked at this website yet."} Please open it before you write.</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {lead.url || lead.website ? <a href={lead.url ?? `https://${lead.website}`} target="_blank" rel="noopener noreferrer nofollow" className={adminButton("secondary", "sm")}><ExternalLink className="h-3.5 w-3.5" aria-hidden />Open website</a> : null}
                    <button type="button" onClick={() => void save([{ id: lead.id, patch: { looked_on: today, still_there: true } }])} className={adminButton("success", "sm")}><Check className="h-3.5 w-3.5" aria-hidden />Still there</button>
                    <button type="button" onClick={() => { void save([{ id: lead.id, patch: { looked_on: today, still_there: false } }]); }} className={adminButton("secondary", "sm")}>It is repaired</button>
                  </div>
                </div>
              ) : null}
              {problem ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800">{problem}</p> : null}
              {progress ? <p role="status" className="flex items-center gap-2 text-[13px] text-[var(--lit-navy,#0B2545)]"><Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />{progress}</p> : null}
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void sendOne()} disabled={!!busy || stale || !subject.trim()} className={adminButton("primary", "md", "flex-1")}>{busy === "send" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}{index < queue.length - 1 ? "Send and open the next" : "Send"}</button>
                <button type="button" onClick={() => void sendTest()} disabled={!!busy} className={adminButton("secondary")}>{busy === "test" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}Test to me</button>
              </div>
              {busy === "all" ? <button type="button" onClick={() => run.current?.abort()} className={adminButton("danger", "md", "w-full")}><Square className="h-3.5 w-3.5" aria-hidden />Stop after this letter</button>
                : rest.length > 1 ? <button type="button" onClick={() => void sendAll()} disabled={!!busy} className={adminButton("info", "md", "w-full")}><Send className="h-4 w-4" aria-hidden />Send all {rest.length}, one every {PAUSE} seconds</button> : null}
            </footer>
          </div>
          <div className={`${side === "view" ? "flex" : "hidden"} min-h-0 min-w-0 flex-1 flex-col bg-[var(--lit-cloud,#F1F5F9)] lg:flex`}>
            <div className="hidden items-center justify-between gap-2 px-4 py-2 lg:flex">
              <p className="min-w-0 truncate text-xs text-[var(--lit-text-muted,#52677C)]">Subject: <strong className="font-semibold text-[var(--lit-navy,#0B2545)]">{subject}</strong></p>
              <span className="flex gap-1 rounded-xl bg-[var(--lit-white,#FFFFFF)] p-1">
                <button type="button" aria-pressed={!phone} aria-label="Preview on a computer" onClick={() => setPhone(false)} className={`rounded-lg p-1.5 ${phone ? "text-[var(--lit-text-muted,#52677C)]" : "bg-[var(--lit-cloud,#F1F5F9)] text-[#1565C0]"}`}><Monitor className="h-4 w-4" aria-hidden /></button>
                <button type="button" aria-pressed={phone} aria-label="Preview on a phone" onClick={() => setPhone(true)} className={`rounded-lg p-1.5 ${phone ? "bg-[var(--lit-cloud,#F1F5F9)] text-[#1565C0]" : "text-[var(--lit-text-muted,#52677C)]"}`}><Smartphone className="h-4 w-4" aria-hidden /></button>
              </span>
            </div>
            <iframe title="Preview of the letter" sandbox="allow-same-origin" srcDoc={letter.html} className={`mx-auto min-h-0 w-full flex-1 border-0 bg-white ${embedded ? "h-[72vh] flex-none lg:h-auto lg:flex-1" : ""}`} style={{ maxWidth: phone ? 390 : undefined }} />
          </div>
        </div>
      )}
    </div>
  );
}
