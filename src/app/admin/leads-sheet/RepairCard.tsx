"use client";

import { useEffect, useState } from "react";
import { Ban, Check, KeyRound, Loader2, Scale, Wrench } from "lucide-react";
import { workSteps, type Intake } from "@/config/website-intake";
import { intakeLines } from "@/lib/orders/intake";
import { changePrice, price, reportOf, type ServiceOrder } from "@/lib/orders/rules";
import type { Lead } from "@/lib/leads-sheet/logic";
import { AdminPill, adminButton } from "../components/ui";
import type { OrderStore } from "./orders";
import type { LeadStore } from "./store";

const BOX = "w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] px-3 py-2 text-sm text-[var(--lit-navy,#0B2545)] outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/15";
const MUTED = "text-[var(--lit-text-muted,#52677C)]", LINE = "border-[var(--lit-border-light,#DFE7EF)]";
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** The pictures and recordings that the customer sent with the form: private, behind a link for one hour. */
function Files({ db, files }: { db: LeadStore["db"]; files: string[] }) {
  const [links, setLinks] = useState<string[]>([]);
  const key = files.join(",");
  useEffect(() => {
    let stop = false;
    void db.storage.from("intake-files").createSignedUrls(key.split(","), 3600).then(({ data }) => { if (!stop) setLinks((data ?? []).flatMap((d) => (d.signedUrl ? [d.signedUrl] : []))); });
    return () => { stop = true; };
  }, [db, key]);
  return <p className="flex flex-wrap justify-center gap-2">{links.map((u, i) => <a key={u} href={u} target="_blank" rel="noopener noreferrer" className={adminButton("secondary", "sm")}>Open file {i + 1}</a>)}</p>;
}

/** What the customer told us, the access, how to work on this website, the report, a new price, or "we cannot repair it". */
export function RepairCard({ db, lead, order: o, act, say }: { db: LeadStore["db"]; lead: Lead; order: ServiceOrder | null; act: OrderStore["act"]; say: (t: string) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [sure, setSure] = useState<string | null>(null);
  const [open, setOpen] = useState<"bigger" | "cannot" | "early" | null>(null);
  useEffect(() => {
    if (!sure) return;
    const t = setTimeout(() => setSure(null), 6000);
    return () => clearTimeout(t);
  }, [sure]);
  const intake: Intake = { ...(lead.intake ?? {}), ...(o?.intake ?? {}) }, lines = intakeLines(intake), running = o?.kind === "repair" && ["sent", "accepted"].includes(o.status);
  if (!lines.length && !running && !(o?.kind === "repair" && o.status === "repaired")) return null;

  const run = async (key: string, body: Parameters<OrderStore["act"]>[0], good: string) => {
    // Everything that goes to a customer needs two presses.
    if (key !== "access" && sure !== key) { setSure(key); return; }
    setSure(null); setBusy(key);
    const r = await act(body);
    setBusy(null);
    if (r.ok) setOpen(null);
    say(r.ok ? `${good}${r.way && r.way !== "admin" ? ` It went out by ${r.way === "whatsapp" ? "WhatsApp" : r.way}.` : ""}` : r.error ?? "This did not work.");
  };
  const icon = (key: string, i: React.ReactNode) => (busy === key ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : i);
  const label = (key: string, words: string) => (sure === key ? "Press again to send" : words);
  const field = (name: string, title: string, value = "", rows = 2) => <label className={`block text-xs font-semibold ${MUTED}`}>{title}<textarea name={name} rows={rows} maxLength={900} defaultValue={value} className={`${BOX} mt-1 resize-y text-center font-normal`} /></label>;
  const r = o ? reportOf(o) : null, waiting = o?.change && !o.change.answer, report = o && !waiting && (o.status === "accepted" || (o.status === "sent" && open === "early"));

  return (
    <div className={`grid gap-6 ${o && running ? "lg:grid-cols-2" : ""}`}>
     <div className="min-w-0 space-y-4">
      {lines.length ? <dl className="text-sm">{lines.map(([k, v]) => <div key={k} className={`grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 border-t py-2 ${LINE}`}><dt className={`text-right ${MUTED}`}>{k}</dt><dd className="min-w-0 break-words text-left font-medium">{v}</dd></div>)}</dl> : <p className={MUTED}>They have not told us anything about the website yet. They do it on their page.</p>}
      {intake.files?.length ? <Files db={db} files={intake.files} /> : null}

      {o && running ? (
        <div className="space-y-2">
          <p className="flex flex-wrap items-center justify-center gap-2">
            <AdminPill tone={o.consent_at ? "green" : "neutral"}>{o.consent_at ? `Permission given, ${when(o.consent_at)}` : "No permission yet"}</AdminPill>
            <AdminPill tone={o.access_at ? "green" : "neutral"}>{o.access_at ? `Access since ${when(o.access_at)}` : "No access yet"}</AdminPill>
          </p>
          {o.access.note ? <p className="break-words text-sm"><strong>Their note:</strong> {o.access.note}</p> : null}
          {o.access.helper ? <p className="text-sm"><strong>Please call:</strong> {o.access.helper.name}, {o.access.helper.contact}</p> : null}
          {o.access_at && !o.consent_at ? <p className="text-sm text-amber-800">Please ask them to open their page once more and to tick the permission, before you change anything.</p> : null}
          {o.status === "accepted" && !o.access_at ? <button type="button" disabled={!!busy} onClick={() => void run("access", { do: "access", id: o.id }, "Noted. The time starts now.")} className={adminButton("primary")}>{icon("access", <KeyRound className="h-4 w-4" aria-hidden />)}I am in: start the time</button> : null}
        </div>
      ) : null}
      {o?.change ? <p className="rounded-2xl bg-[var(--lit-cloud,#F1F5F9)] px-4 py-3 text-sm"><strong>New price {changePrice(o.change)}:</strong> {waiting ? "they have not answered yet. Please wait with the work." : o.change.answer === "yes" ? "they said yes." : "they said no."}</p> : null}

     </div>
     <div className="min-w-0 space-y-4">
      <details className={`rounded-2xl border ${LINE} px-4 py-3`} open={o?.status === "accepted"}>
        <summary className="cursor-pointer text-sm font-bold">How to work on this website</summary>
        <div className="mt-3 space-y-3 text-left text-sm leading-relaxed">{workSteps(intake).map((g) => <div key={g.title}><p className="font-semibold">{g.title}</p><ol className="mt-1 list-decimal space-y-1 pl-5">{g.steps.map((s) => <li key={s} className="break-words">{s}</li>)}</ol></div>)}</div>
      </details>

      {o?.status === "sent" && open !== "early" ? <button type="button" onClick={() => setOpen("early")} className={adminButton("secondary", "sm", "mx-auto")}><Wrench className="h-3.5 w-3.5" aria-hidden />It is repaired already</button> : null}
      {o && report ? (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void run("repaired", { do: "repaired", id: o.id, report: { copy: text(f, "copy"), wrong: text(f, "wrong"), changed: text(f, "changed"), preview: text(f, "preview") } }, "Noted as repaired."); }}>
          {field("copy", "Where the copy of the old state lies (only for you)", o.report.copy, 1)}
          {field("wrong", "What was wrong (they see it)", r?.wrong)}
          {field("changed", "What you changed (they see it)", r?.changed)}
          {field("preview", "Link to the result, if it is not the start page", o.report.preview, 1)}
          <button type="submit" disabled={!!busy} className={adminButton(sure === "repaired" ? "danger" : "success", "md")}>{icon("repaired", <Wrench className="h-4 w-4" aria-hidden />)}{label("repaired", "We repaired it")}</button>
        </form>
      ) : null}
      {o?.status === "accepted" && !waiting ? (
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" aria-expanded={open === "bigger"} onClick={() => setOpen(open === "bigger" ? null : "bigger")} className={adminButton("secondary", "sm")}><Scale className="h-3.5 w-3.5" aria-hidden />The work is bigger</button>
          <button type="button" aria-expanded={open === "cannot"} onClick={() => setOpen(open === "cannot" ? null : "cannot")} className={adminButton("secondary", "sm")}><Ban className="h-3.5 w-3.5" aria-hidden />We cannot repair it</button>
        </div>
      ) : null}
      {o && open === "bigger" ? (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void run("bigger", { do: "bigger", id: o.id, price: text(f, "price"), hours: Number(text(f, "hours")) || null, reason: text(f, "reason") }, "They are asked now. Please stop the work until they answer."); }}>
          <div className="grid grid-cols-2 gap-3">
            <label className={`block text-xs font-semibold ${MUTED}`}>New full price (now {price(o)})<input name="price" required placeholder={o.country === "IN" ? "₹2,999" : "$60"} className={`${BOX} mt-1 text-center font-normal`} /></label>
            <label className={`block text-xs font-semibold ${MUTED}`}>Hours<input name="hours" type="number" min={1} max={40} className={`${BOX} mt-1 text-center font-normal`} /></label>
          </div>
          <label className={`block text-xs font-semibold ${MUTED}`}>What you found (they read this)<textarea name="reason" required minLength={10} maxLength={500} rows={3} className={`${BOX} mt-1 resize-y text-center font-normal`} /></label>
          <button type="submit" disabled={!!busy} className={adminButton(sure === "bigger" ? "danger" : "primary")}>{icon("bigger", <Check className="h-4 w-4" aria-hidden />)}{label("bigger", "Ask for their OK")}</button>
        </form>
      ) : null}
      {o && open === "cannot" ? (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void run("cannot", { do: "cannot", id: o.id, reason: text(new FormData(e.currentTarget), "reason") }, "They are told that they pay nothing."); }}>
          <label className={`block text-xs font-semibold ${MUTED}`}>Why (they read this)<textarea name="reason" required minLength={10} maxLength={500} rows={3} className={`${BOX} mt-1 resize-y text-center font-normal`} /></label>
          {o.first_paid_at ? <p className="text-sm text-amber-800">They have paid the first half. Please send it back in Admin › Payments.</p> : null}
          <button type="submit" disabled={!!busy} className={adminButton("danger")}>{icon("cannot", <Ban className="h-4 w-4" aria-hidden />)}{label("cannot", "Tell them, nothing to pay")}</button>
        </form>
      ) : null}
     </div>
    </div>
  );
}
