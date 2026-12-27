"use client";

import { useEffect, useRef, useState } from "react";
import { Archive, Check, Copy, ExternalLink, Mail, MessageCircle, Phone, X } from "lucide-react";
import { COLUMNS, editText, parse } from "@/lib/leads-sheet/columns";
import { SIGN_OFF, STEP_NAME, callSentence, chatPatch, chatStep, draft, emailStep, nextStep, phoneDigits, showDay } from "@/lib/leads-sheet/logic";
import { AdminPill, adminButton } from "../components/ui";
import type { LeadStore } from "./store";

interface Sent { id: string; step: 1 | 2 | 3 | 4; template: string; subject: string; status: string; created_at: string }
const INPUT = "h-10 w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] px-3 text-sm text-[var(--lit-navy,#0B2545)] outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/15";
const DAILY = COLUMNS.filter((c) => c.daily);
const BASE = ["name", "email", "phone", "whatsapp", "contact", "website", "town", "region", "trade", "fault", "seen", "price_now", "duration"];

/** Everything about one business on one page: what is wrong, whom to ask for, what to say, what was sent. */
export function LeadPanel({ store, id, onClose, onWrite, say }: { store: LeadStore; id: string; onClose: () => void; onWrite: (id: string) => void; say: (t: string) => void }) {
  const { db, leads, today, save } = store;
  const lead = leads?.find((l) => l.id === id) ?? null;
  const [picture, setPicture] = useState<{ id: string; url: string } | null>(null);
  const [sent, setSent] = useState<Sent[]>([]);
  const [tanglish, setTanglish] = useState(false);
  const [chatted, setChatted] = useState<string | null>(null);
  const box = useRef<HTMLElement>(null);
  const shot = lead?.shot ?? null, changed = lead?.updated_at;

  useEffect(() => {
    let stop = false;
    if (shot) void db.storage.from("lead-shots").createSignedUrl(shot, 3600).then(({ data }) => { if (!stop && data) setPicture({ id, url: data.signedUrl }); });
    return () => { stop = true; };
  }, [db, id, shot]);
  useEffect(() => {
    let stop = false;
    void db.from("outreach_lead_messages").select("id, step, template, subject, status, created_at").eq("lead_id", id).order("created_at", { ascending: false }).limit(20).then(({ data }) => { if (!stop) setSent((data ?? []) as Sent[]); });
    return () => { stop = true; };
  }, [db, id, changed]);
  useEffect(() => {
    box.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !(e.target instanceof HTMLSelectElement)) onClose(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [id, onClose]);
  if (!lead) return null;

  const step = nextStep(lead, today), mail = emailStep(lead), india = lead.country === "IN";
  const sentence = callSentence(lead, tanglish);
  const d = draft(lead, mail ?? chatStep(lead) ?? 1, tanglish);
  // The message opens in WhatsApp with one tap; the sheet writes down the day, so that the next step comes by itself.
  const chat = () => {
    const patch = chatPatch(lead, today);
    if (!patch) return;
    void save([{ id: lead.id, patch }]);
    setChatted(lead.id);
    say("Noted: message on WhatsApp today. Did you not send it? Press “Not sent”.");
  };
  const letter = [...d.paragraphs, SIGN_OFF.join("\n")].join("\n\n");
  const copy = (text: string, what: string) => { void navigator.clipboard.writeText(text).then(() => say(`${what} copied.`), () => say("Copying is not allowed in this browser.")); };
  const put = (key: string, text: string) => {
    const c = COLUMNS.find((x) => x.key === key);
    if (!c?.field || text === editText(lead, c)) return;
    const p = parse(c, text, today);
    if (p.ok) void save([{ id: lead.id, patch: { [c.field]: p.value } }]); else say(p.why);
  };
  const input = (key: string) => {
    const c = COLUMNS.find((x) => x.key === key)!;
    const value = editText(lead, c), at = `${lead.id}-${key}-${value}`;
    return (
      <label key={key} className={c.kind === "long" ? "col-span-2" : ""}>
        <span className="mb-1 block text-xs font-semibold text-[var(--lit-navy,#0B2545)]">{c.title}</span>
        {c.options ? <select value={value} onChange={(e) => put(key, e.target.value)} className={INPUT}><option value="">(empty)</option>{c.options.map((o) => <option key={o}>{o}</option>)}</select>
          : c.kind === "long" ? <textarea key={at} defaultValue={value} rows={3} onBlur={(e) => put(key, e.target.value)} className={`${INPUT} h-auto resize-y py-2`} />
            : <input key={at} type={c.kind === "date" ? "date" : "text"} inputMode={c.kind === "money" ? "decimal" : undefined} defaultValue={value} onBlur={(e) => put(key, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} className={INPUT} />}
      </label>
    );
  };
  const part = (title: string, body: React.ReactNode, action?: React.ReactNode) => (
    <section className="border-t border-[var(--lit-border-light,#DFE7EF)] px-4 py-4 sm:px-6"><div className="mb-2 flex items-center justify-between gap-2"><h3 className="text-sm font-bold text-[var(--lit-navy,#0B2545)]">{title}</h3>{action}</div><div className="space-y-2 text-sm leading-relaxed text-[var(--lit-navy,#0B2545)]">{body}</div></section>
  );
  const facts = [["Ask for", lead.contact], ["Language", lead.language], ["Best time", india ? lead.best_time : null], ["Email", lead.email ? `${lead.email}${lead.email_source ? ` (${lead.email_source})` : ""}` : null], ["Phone", lead.phone ? `${lead.phone}${lead.phone_source ? ` (${lead.phone_source})` : ""}` : null], ["Way to reach them", lead.route], ["Book page", lead.page ? String(lead.page) : null]].filter((f): f is [string, string] => !!f[1]);

  return (
    <div className="fixed inset-0 z-[50] flex justify-end bg-[#0B2545]/30" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <aside ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={lead.name} className="flex h-full w-full max-w-[560px] flex-col overflow-y-auto overscroll-contain bg-[var(--lit-white,#FFFFFF)] shadow-2xl outline-none sm:rounded-l-3xl">
        <header className="sticky top-0 z-10 bg-[var(--lit-white,#FFFFFF)] px-4 pb-4 pt-4 sm:px-6">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-bold leading-tight text-[var(--lit-navy,#0B2545)]">{lead.name}</h2>
              <p className="mt-1 text-xs text-[var(--lit-text-muted,#52677C)]">{[lead.trade, lead.town, lead.region].filter(Boolean).join(" · ")}</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-xl p-2 text-[var(--lit-navy,#0B2545)] hover:bg-[var(--lit-cloud,#F1F5F9)]"><X className="h-5 w-5" aria-hidden /></button>
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{step.text}{step.due ? <AdminPill tone={step.due < today ? "red" : step.due === today ? "green" : "neutral"}>{showDay(step.due)}</AdminPill> : null}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {mail ? <button type="button" onClick={() => onWrite(lead.id)} className={adminButton("primary", "sm")}><Mail className="h-3.5 w-3.5" aria-hidden />{STEP_NAME[mail]}</button> : null}
            {lead.phone && india ? <a href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`} className={adminButton("secondary", "sm")}><Phone className="h-3.5 w-3.5" aria-hidden />Call</a> : null}
            {lead.whatsapp ? <a href={`https://wa.me/${phoneDigits(lead.whatsapp)}?text=${encodeURIComponent(letter)}`} target="_blank" rel="noopener noreferrer" onClick={chat} className={adminButton("secondary", "sm")}><MessageCircle className="h-3.5 w-3.5" aria-hidden />WhatsApp</a> : null}
            {chatted === lead.id ? <button type="button" onClick={() => { store.undo(); setChatted(null); say("The note was taken back."); }} className={adminButton("ghost", "sm")}>Not sent</button> : null}
            {lead.url || lead.website ? <a href={lead.url ?? `https://${lead.website}`} target="_blank" rel="noopener noreferrer nofollow" className={adminButton("secondary", "sm")}><ExternalLink className="h-3.5 w-3.5" aria-hidden />Website</a> : null}
            <button type="button" onClick={() => copy(`${d.subject}\n\n${letter}`, "The message was")} className={adminButton("secondary", "sm")}><Copy className="h-3.5 w-3.5" aria-hidden />Copy message</button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => { void save([{ id: lead.id, patch: { looked_on: today, still_there: true } }]); say("Noted: the fault is still there."); }} className={adminButton("success", "sm")}><Check className="h-3.5 w-3.5" aria-hidden />Looked today: still there</button>
            <button type="button" onClick={() => { void save([{ id: lead.id, patch: { looked_on: today, still_there: false } }]); say("Noted: no message for this business."); }} className={adminButton("secondary", "sm")}>It is repaired</button>
          </div>
        </header>
        {part("What is wrong", <>
          <p><strong>{lead.fault}</strong></p>
          {lead.seen ? <p>{lead.seen}</p> : null}
          {lead.effect ? <p className="text-[var(--lit-text-muted,#52677C)]">{lead.effect}</p> : null}
          {lead.see_it ? <p className="text-[13px]"><strong>See it yourself:</strong> {lead.see_it}</p> : null}
          {lead.recheck_on ? <p className="text-[13px]"><strong>Automatic check, {showDay(lead.recheck_on)}:</strong> {lead.recheck}{lead.recheck_note ? `. ${lead.recheck_note}` : ""}</p> : null}
          {picture?.id === lead.id ? (
            // eslint-disable-next-line @next/next/no-img-element -- a private picture behind a short-lived link
            <img src={picture.url} alt={`${lead.name} on a phone, the place is marked in red`} className="mt-3 max-h-[520px] rounded-2xl border border-[var(--lit-border-light,#DFE7EF)]" />
          ) : null}
        </>)}
        {part("Price", <><p>{lead.price_now ? <><strong>{lead.price_now}</strong>{lead.duration ? `, about ${lead.duration}` : ""}. {lead.work_now}.</> : "No price yet."}</p>{lead.price_all && lead.work_all ? <p className="text-[13px] text-[var(--lit-text-muted,#52677C)]">Everything together: {lead.price_all}. {lead.work_all}.</p> : null}</>)}
        {sentence && india ? part("Say this on the phone", <p>“{sentence}”</p>, lead.say_tanglish ? <button type="button" aria-pressed={tanglish} onClick={() => setTanglish(!tanglish)} className={adminButton(tanglish ? "info" : "secondary", "sm")}>Tanglish</button> : null) : null}
        {!india ? part("How to contact them", <p>Write first, do not call first. In this country a first call is not usual, and in some places not allowed.</p>) : null}
        {part("Whom to ask for", <>{lead.story ? <p>{lead.story}</p> : null}<dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-[13px]">{facts.map(([k, v]) => <div key={k} className="contents"><dt className="text-[var(--lit-text-muted,#52677C)]">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>)}</dl></>)}
        {part("Follow-up", <div className="grid grid-cols-2 gap-3">{DAILY.map((c) => input(c.key))}</div>)}
        {part("Letters", sent.length ? <ul className="space-y-1.5">{sent.map((m) => <li key={m.id} className="flex items-start justify-between gap-3 text-[13px]"><span className="min-w-0"><strong>{STEP_NAME[m.step]}</strong>: {m.subject}</span><span className="shrink-0 text-[var(--lit-text-muted,#52677C)]">{m.status === "failed" ? "not sent" : new Date(m.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" })}</span></li>)}</ul> : <p className="text-[13px] text-[var(--lit-text-muted,#52677C)]">No letter was sent from here yet.</p>)}
        {part("Change the details", <div className="grid grid-cols-2 gap-3">{BASE.map(input)}</div>, <button type="button" onClick={() => { void save([{ id: lead.id, patch: { archived: !lead.archived } }]); say(lead.archived ? "The business is back in the sheet." : "The business was put aside. You find it under “Put aside”."); if (!lead.archived) onClose(); }} className={adminButton("ghost", "sm")}><Archive className="h-3.5 w-3.5" aria-hidden />{lead.archived ? "Take back" : "Put aside"}</button>)}
      </aside>
    </div>
  );
}
