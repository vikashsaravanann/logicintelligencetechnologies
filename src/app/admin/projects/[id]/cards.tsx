"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { FileText, ImagePlus, Loader2, X } from "lucide-react";
import { BUILT, CODE, DOMAIN, HOST } from "@/config/website-intake";
import { formatPaise } from "@/config/catalog";
import { formatIST } from "@/lib/format/datetime";
import { linesToRows, rowsToLines, rupeesToPaise } from "@/lib/admin/projects-pure";
import { EXTRAS, FILE_NAME, HAVE, KINDS, REACH, SERVICES, TEXTS } from "@/lib/projects/answers";
import { projectFilePath, stepOfSlug } from "@/lib/projects/steps";
import type { FounderAnswer } from "@/lib/projects/founder-actions";
import type { Pay, ProgressRow } from "@/lib/projects/view";
import { AdminCard, AdminPill, adminButton } from "../../components/ui";
import { answerProjectCorrection } from "../actions";
import { FIELD, Field, MUTED } from "../parts";
import { Send, type Desk } from "./ProjectScreen";

const NAVY = "text-[var(--lit-navy,#0B2545)]", LINE = "border-[var(--lit-border-light,#DFE7EF)]";
const BUTTONS = "flex flex-col gap-2 sm:flex-row sm:flex-wrap";
const Empty = ({ children }: { children: ReactNode }) => <p className={`text-sm ${MUTED}`}>{children}</p>;
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
/** The view gives addresses, the order needs names. */
const nameOf = (path: string) => decodeURIComponent(path.split("/").at(-1) ?? "");
const isPicture = (name: string) => /\.(jpg|png|webp)$/.test(name);

function Facts({ rows }: { rows: Array<[string, ReactNode]> }) {
  const full = rows.filter(([, v]) => v !== "" && v !== null && v !== undefined);
  return <dl className="text-sm">{full.map(([k, v]) => <div key={k} className={`grid grid-cols-1 gap-x-3 gap-y-0.5 border-t py-2 first:border-t-0 first:pt-0 sm:grid-cols-[9rem_minmax(0,1fr)] ${LINE}`}><dt className={MUTED}>{k}</dt><dd className={`min-w-0 whitespace-pre-wrap break-words font-medium ${NAVY}`}>{v}</dd></div>)}</dl>;
}
const Files = ({ projectRef, files }: { projectRef: string; files: string[] }) => (
  <ul className="flex flex-wrap gap-2">{files.map((f, i) => <li key={f}><a href={projectFilePath(projectRef, nameOf(f))} target="_blank" rel="noopener noreferrer" className={adminButton("secondary", "sm")}><FileText className="h-3.5 w-3.5" aria-hidden />{isPicture(f) ? "Picture" : "File"} {i + 1}</a></li>)}</ul>
);

export function ClientSentCard({ desk: { project: p } }: { desk: Desk }) {
  const r = p.requirements, o = p.onboarding, labels = new Map([...Object.values(SERVICES).flat(), ...EXTRAS].map((s) => [s.slug, s.label]));
  return (
    <AdminCard title="What the client sent" className="lg:col-span-2">
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="space-y-3">
          <h3 className={`text-sm font-semibold ${NAVY}`}>Requirements</h3>
          {r ? <Facts rows={[["What it is", KINDS[r.kind]], ["Services", r.services.map((s) => labels.get(s) ?? s).join(", ")], ["Needs more", r.enough === "more" ? "Yes. Please calculate the price in person." : ""], ["In his words", r.what], ["Points", r.points.join("\n")], ["Website today", r.website], ["Examples", r.examples.join("\n")], ["Has already", r.have.map((h) => HAVE[h]).join(", ")], ["Languages", r.languages], ["When", r.timeline], ["Notes", r.notes], ["Files", r.files.length ? <Files projectRef={p.ref} files={r.files} /> : ""]]} /> : p.wish.what ? <Facts rows={[["First wishes", p.wish.what]]} /> : <Empty>{p.steps[0].state === "not_needed" ? "Not needed: this project started with a quotation." : "Nothing yet."}</Empty>}
        </div>
        <div className="space-y-3">
          <h3 className={`text-sm font-semibold ${NAVY}`}>Onboarding</h3>
          {o ? <Facts rows={[["Contact", `${o.contact.name}, ${REACH[o.contact.reach]}\n${[o.contact.phone, o.contact.email].filter(Boolean).join("\n")}`], ["Texts", TEXTS[o.texts]], ["Material", o.material], ["Files", o.files.length ? <Files projectRef={p.ref} files={o.files} /> : ""],
            ["Access", o.access.needed ? [o.access.url, o.access.built && BUILT[o.access.built], o.access.host && HOST[o.access.host], o.access.code && CODE[o.access.code], o.access.domain && `Address: ${DOMAIN[o.access.domain]}`, o.access.invited ? "He has invited us." : "He has not invited us yet."].filter(Boolean).join("\n") : "There is no website yet"],
            ["Please ask", o.access.helper?.name ? `${o.access.helper.name}, ${o.access.helper.contact}` : ""], ["Note", o.access.note], ["Notes", o.notes]]} /> : <Empty>Nothing yet.</Empty>}
        </div>
      </div>
    </AdminCard>
  );
}

export function QuotationCard({ desk }: { desk: Desk }) {
  const { project: p, extras } = desk, q = p.quotation, [open, setOpen] = useState(false), [bad, setBad] = useState(false);
  const signed = Boolean(p.agreement?.signed) || Boolean(p.payments.first?.paidAt);
  return (
    <AdminCard title="Quotation and price">
      <div className="space-y-4">
        {q ? (
          <>
            <p className={`text-2xl font-bold tabular-nums ${NAVY}`}>{formatPaise(q.totalPaise)}</p>
            <Facts rows={[["Number", q.ref], ["State", q.accepted ? `Accepted by ${q.accepted.name}, ${formatIST(q.accepted.at, "date")}` : q.status.replace(/_/g, " ")], ["First half", formatPaise(q.firstPaise)], ["Second half", formatPaise(q.secondPaise)], ["Discount", q.discountPaise ? formatPaise(q.discountPaise) : ""], ["Tax", q.taxPaise ? formatPaise(q.taxPaise) : ""], ["Time", q.timeline ?? ""], ["Valid until", q.validUntil ? formatIST(q.validUntil, "date") : ""], ["Why it changed", q.note ?? ""], ["Included", q.lines.map((l) => `${l.title}: ${formatPaise(l.paise)}`).join("\n")]]} />
          </>
        ) : <Empty>There is no quotation yet. The price always comes from the quotation.</Empty>}
        <div className={BUTTONS}>
          {extras.quotation ? <Link href={`/admin/quotations/${extras.quotation.id}`} className={adminButton("secondary")}>Open in Quotations</Link> : <Link href={`/admin/quotations/new?project=${p.id}`} className={adminButton("secondary")}>Make a quotation</Link>}
          {q ? <a href={q.pdfPath} className={adminButton("secondary")}>Quotation as PDF</a> : null}
          {q && !signed ? <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={adminButton("secondary")}>Change the price</button> : null}
        </div>
        {q && signed ? <Empty>The agreement is signed, so this price stays.</Empty> : null}
        {q && !signed && open ? (
          <form className="space-y-3" onChange={() => setBad(false)} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), paise = rupeesToPaise(text(f, "price")); if (!paise) { setBad(true); return; } void desk.run("price", { do: "changePrice", paise, reason: text(f, "reason") }, true).then((ok) => { if (ok) setOpen(false); }); }}>
            <Field label="New full price in rupees, with everything"><input name="price" required inputMode="decimal" placeholder="32,000" aria-invalid={bad} className={FIELD} /></Field>
            {bad ? <p role="alert" className="text-sm text-red-700">Please write a price, for example 32,000.</p> : null}
            <Field label="Why? The client reads this and accepts again."><textarea name="reason" required minLength={3} maxLength={1000} rows={2} className={`${FIELD} resize-y`} /></Field>
            <Send desk={desk} id="price">Send the new price</Send>
          </form>
        ) : null}
      </div>
    </AdminCard>
  );
}

export function AgreementCard({ desk: { project: p } }: { desk: Desk }) {
  const a = p.agreement;
  return (
    <AdminCard title="Agreement and signature">
      {a ? (
        <div className="space-y-4">
          <AdminPill tone={a.signed ? "green" : "amber"}>{a.signed ? "Signed" : "Not signed yet"}</AdminPill>
          {a.signed ? <Facts rows={[["Signed by", a.signed.name], ["When", formatIST(a.signed.at)]]} /> : <Empty>Only the client can sign, on his own page.</Empty>}
          <div className={BUTTONS}><a href={a.pdfPath} className={adminButton("secondary")}>Agreement as PDF</a></div>
          <details className={`rounded-xl border px-4 py-3 ${LINE}`}><summary className={`cursor-pointer text-sm font-semibold ${NAVY}`}>Read the agreement</summary><div className="mt-3 space-y-3 text-sm">{a.sections.map((s) => <div key={s.title}><p className={`font-semibold ${NAVY}`}>{s.title}</p><p className={`mt-0.5 whitespace-pre-wrap break-words ${MUTED}`}>{s.text}</p></div>)}</div></details>
        </div>
      ) : <Empty>The agreement is made when the quotation is accepted.</Empty>}
    </AdminCard>
  );
}

function Payment({ desk, title, pay, stage, open }: { desk: Desk; title: string; pay: Pay | null; stage: "initial-invoice" | "final-payment"; open: boolean }) {
  const [form, setForm] = useState(false), id = `bank-${stage}`;
  const record = async (transactionRef: string): Promise<FounderAnswer> => {
    const res = await fetch("/api/admin/payments/reconcile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ engagementRef: desk.project.ref, stageKey: stage, transactionRef, reconciliationNotes: "Bank transfer, recorded by the founder in Admin." }) });
    const data = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
    return res.ok && data.success ? { ok: true, text: "The payment is recorded. The client gets the invoice and the receipt by email." } : { ok: false, text: data.error ?? "The payment could not be recorded." };
  };
  return (
    <div className={`space-y-3 border-t pt-4 first:border-t-0 first:pt-0 ${LINE}`}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className={`text-sm font-semibold ${NAVY}`}>{title}{pay ? <span className="tabular-nums">: {formatPaise(pay.paise)}</span> : null}</h3><AdminPill tone={pay?.paidAt ? "green" : open ? "amber" : "neutral"}>{pay?.paidAt ? `Paid, ${formatIST(pay.paidAt, "date")}` : open ? "Open now" : "Not open yet"}</AdminPill></div>
      {pay?.invoicePath || pay?.receiptPath ? <div className={BUTTONS}>{pay.invoicePath ? <a href={pay.invoicePath} className={adminButton("secondary", "sm")}>Invoice</a> : null}{pay.receiptPath ? <a href={pay.receiptPath} className={adminButton("secondary", "sm")}>Receipt</a> : null}</div> : null}
      {pay && !pay.paidAt && open ? form ? (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const ref = text(new FormData(e.currentTarget), "ref"); void desk.run(id, () => record(ref), true).then((ok) => { if (ok) setForm(false); }); }}>
          <Field label={`Reference of the bank transfer of ${formatPaise(pay.paise)}`}><input name="ref" required minLength={3} maxLength={80} autoComplete="off" className={FIELD} /></Field>
          <Send desk={desk} id={id}>The money is here</Send>
        </form>
      ) : <button type="button" onClick={() => setForm(true)} className={adminButton("secondary", "md", "w-full sm:w-auto")}>Record a bank transfer</button> : null}
    </div>
  );
}
export function PaymentsCard({ desk }: { desk: Desk }) {
  const { payments, steps } = desk.project, open = (key: string) => { const s = steps.find((x) => x.key === key)?.state; return s === "open" || s === "waiting" || s === "change"; };
  return (
    <div id="payments" className="grid scroll-mt-24">
      <AdminCard title="Payments">
        <div className="space-y-4">
          <Payment desk={desk} title="Advance payment" pay={payments.first} stage="initial-invoice" open={open("initial-invoice")} />
          <Payment desk={desk} title="Final payment" pay={payments.second} stage="final-payment" open={open("final-payment")} />
          {payments.creditPaise ? <Empty>{formatPaise(payments.creditPaise)} from the paid enquiry are taken off the first half.</Empty> : null}
        </div>
      </AdminCard>
    </div>
  );
}

const GROUPS: ReadonlyArray<{ status: ProgressRow["status"]; label: string }> = [{ status: "done", label: "What is done" }, { status: "now", label: "What we do now" }, { status: "later", label: "What comes later" }];
export function ProgressCard({ desk }: { desk: Desk }) {
  const { project: p } = desk, g = p.progress;
  const [percent, setPercent] = useState(g.percent), [pictures, setPictures] = useState(() => g.pictures.map(nameOf)), [loading, setLoading] = useState(false), [problem, setProblem] = useState<string | null>(null);
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setLoading(true); setProblem(null);
    for (const file of [...files].slice(0, 20 - pictures.length)) {
      // The address gives a place in the private folder, and the picture goes there directly: no limit of 4 MB.
      const r = await fetch(`/api/projects/${encodeURIComponent(p.ref)}/files`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: file.type, size: file.size }) }).then((x) => x.json() as Promise<{ ok?: boolean; name?: string; url?: string; error?: string }>).then(async (place) => (place.ok && place.url && !(await fetch(place.url, { method: "PUT", headers: { "Content-Type": file.type }, body: file })).ok ? { ok: false } : place) as typeof place).catch(() => null);
      const name = r?.name;
      if (r?.ok && name && FILE_NAME.test(name)) setPictures((all) => [...all, name]);
      else { setProblem(r?.error ?? `“${file.name}” could not be uploaded.`); break; }
    }
    setLoading(false);
  };
  if (p.steps.find((s) => s.key === "development")!.state === "locked") return <div id="progress" className="grid scroll-mt-24 lg:col-span-2"><AdminCard title="Progress"><Empty>This opens when the development has started.</Empty></AdminCard></div>;
  return (
    <div id="progress" className="grid scroll-mt-24 lg:col-span-2">
      <AdminCard title="Progress" action={g.updatedAt ? <span className={`text-xs ${MUTED}`}>{formatIST(g.updatedAt)}</span> : undefined}>
        <form className="grid gap-4 lg:grid-cols-3" onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void desk.run("progress", { do: "progress", percent, note: text(f, "note"), link: text(f, "link"), pictures, rows: GROUPS.flatMap(({ status }) => linesToRows(text(f, status)).map((r) => ({ ...r, status }))) }, true);
        }}>
          <label className={`block text-xs font-semibold lg:col-span-3 ${MUTED}`}><span className="mb-1.5 flex justify-between"><span>How much is done</span><span className={`text-base font-bold tabular-nums ${NAVY}`}>{percent}%</span></span><input type="range" min={0} max={100} step={5} value={percent} onChange={(e) => setPercent(Number(e.target.value))} className="h-11 w-full accent-[#1565C0]" /></label>
          {GROUPS.map(({ status, label }) => <Field key={status} label={`${label} (one point on each line)`}><textarea name={status} rows={5} defaultValue={rowsToLines(g.rows.filter((r) => r.status === status))} className={`${FIELD} resize-y`} /></Field>)}
          <Field label="A few words for the client" className="lg:col-span-2"><textarea name="note" rows={3} maxLength={2000} defaultValue={g.note} className={`${FIELD} resize-y`} /></Field>
          <Field label="Preview link"><input name="link" type="url" pattern="https://.*" placeholder="https://" maxLength={400} defaultValue={g.link} className={FIELD} /></Field>
          <div className="space-y-3 lg:col-span-3">
            <p className={`text-xs font-semibold ${MUTED}`}>Pictures</p>
            <ul className="flex flex-wrap gap-3">
              {pictures.map((name, i) => (
                <li key={name} className={`relative h-24 w-32 overflow-hidden rounded-xl border bg-[var(--lit-cloud,#F1F5F9)] ${LINE}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- private file behind an access check */}
                  <a href={projectFilePath(p.ref, name)} target="_blank" rel="noopener noreferrer"><img src={projectFilePath(p.ref, name)} alt={`Picture ${i + 1}`} className="h-full w-full object-cover" /></a>
                  <button type="button" onClick={() => setPictures((all) => all.filter((n) => n !== name))} aria-label={`Remove picture ${i + 1}`} className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow"><X className="h-4 w-4" aria-hidden /></button>
                </li>
              ))}
              {pictures.length < 20 ? <li><label className={`flex h-24 w-32 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed text-xs font-semibold focus-within:ring-2 focus-within:ring-[#1565C0]/40 ${LINE} ${NAVY}`}>{loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <ImagePlus className="h-5 w-5" aria-hidden />}Add a picture<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={loading} onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} className="sr-only" /></label></li> : null}
            </ul>
            {problem ? <p role="alert" className="text-sm text-red-700">{problem}</p> : null}
          </div>
          <div className="lg:col-span-3"><Send desk={desk} id="progress">Save and tell the client</Send></div>
        </form>
      </AdminCard>
    </div>
  );
}

export function PlanCard({ desk }: { desk: Desk }) {
  const rows = desk.project.plan, lines = rows.map((r) => `${r.until ?? ""}${r.until ? " | " : ""}${r.details ? `${r.title}: ${r.details}` : r.title}`).join("\n");
  return (
    <AdminCard title="Plan of the work">
      <form className="space-y-3" onSubmit={(e) => {
        e.preventDefault();
        const plan = text(new FormData(e.currentTarget), "plan").split("\n").filter((l) => l.trim()).flatMap((l) => { const m = /^\s*(\d{4}-\d{2}-\d{2})\s*\|\s*(.*)$/.exec(l); return linesToRows(m ? m[2] : l).map((r) => ({ ...r, until: m ? m[1] : null })); });
        if (plan.length) void desk.run("plan", { do: "plan", rows: plan }, true);
      }}>
        <Field label="One step on each line. With a day in front, if you like: 2027-01-15 | Home page: texts and pictures"><textarea name="plan" required rows={8} defaultValue={lines} className={`${FIELD} resize-y`} /></Field>
        <Send desk={desk} id="plan" tone="secondary">Save the plan</Send>
      </form>
    </AdminCard>
  );
}

export function DeliveryCard({ desk }: { desk: Desk }) {
  const { project: p } = desk, d = p.delivery, state = p.steps.find((s) => s.key === "development")!.state, delivery = p.steps.find((s) => s.key === "delivery-acceptance")!;
  const canSend = state === "waiting" || delivery.state === "waiting";
  return (
    <div id="delivery" className="grid scroll-mt-24">
      <AdminCard title="Delivery">
        <div className="space-y-4">
          {d ? <Facts rows={[["Link", d.link ? <a href={d.link} target="_blank" rel="noopener noreferrer" className="break-all text-[#1565C0] underline">{d.link}</a> : ""], ["Words", d.note], ["He checks", d.points.join("\n")], ["Accepted", d.accepted ? `${d.accepted.name}, ${formatIST(d.accepted.at)}` : "Not yet"]]} /> : canSend ? null : <Empty>This opens when the development has started.</Empty>}
          {canSend ? (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void desk.run("ready", { do: "ready", link: text(f, "link"), note: text(f, "note") }, true); }}>
              <Field label="Link to the result"><input name="link" type="url" pattern="https://.*" placeholder="https://" maxLength={400} defaultValue={d?.link || p.progress.link} className={FIELD} /></Field>
              <Field label="A few words for the client"><textarea name="note" rows={3} maxLength={2000} className={`${FIELD} resize-y`} /></Field>
              <Send desk={desk} id="ready">Ready for the client</Send>
            </form>
          ) : null}
        </div>
      </AdminCard>
    </div>
  );
}

const EVERYTHING = "Web address: it is in your own account\nHosting: it is in your own account\nCode: you have the full code\nDocuments: agreement, invoices and receipts are in your workspace\nOur access: you can take it back now";
export function HandoverCard({ desk }: { desk: Desk }) {
  const h = desk.project.handover;
  return (
    <div id="handover" className="grid scroll-mt-24">
      <AdminCard title="Handover list">
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void desk.run("handover", { do: "handover", rows: linesToRows(text(f, "rows")), note: text(f, "note") }, true); }}>
          {h?.confirmedAt ? <AdminPill tone="green">Confirmed, {formatIST(h.confirmedAt, "date")}</AdminPill> : null}
          <Field label="What belongs to the client now (one point on each line)"><textarea name="rows" required rows={6} defaultValue={h?.rows.length ? rowsToLines(h.rows) : EVERYTHING} className={`${FIELD} resize-y`} /></Field>
          <Field label="A few words for the client"><textarea name="note" rows={2} maxLength={3000} defaultValue={h?.note} className={`${FIELD} resize-y`} /></Field>
          <Send desk={desk} id="handover" tone="secondary">Save the list</Send>
        </form>
      </AdminCard>
    </div>
  );
}

export function MessagesCard({ desk }: { desk: Desk }) {
  const { project: p, extras } = desk;
  return (
    <AdminCard title="Messages">
      <div className="space-y-4">
        {extras.messages.length ? <ol className="max-h-80 space-y-3 overflow-y-auto pr-1" tabIndex={0} aria-label="Messages">{extras.messages.map((m) => <li key={m.id} className={`flex ${m.sender === "client" ? "justify-start" : "justify-end"}`}><div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm ${m.sender === "client" ? `bg-[var(--lit-cloud,#F1F5F9)] ${NAVY}` : "bg-[#EFF6FF] text-[#0B2545]"}`}><p className={`text-[11px] font-semibold ${MUTED}`}>{m.senderName}, {m.timestamp}</p><p className="mt-1 whitespace-pre-wrap break-words">{m.content}</p></div></li>)}</ol> : <Empty>Nobody has written yet.</Empty>}
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; void desk.run("message", { do: "message", text: text(new FormData(form), "text") }, true).then((ok) => { if (ok) form.reset(); }); }}>
          <Field label={`Write to ${p.contact.name}`}><textarea name="text" required maxLength={3000} rows={3} className={`${FIELD} resize-y`} /></Field>
          <Send desk={desk} id="message">Send the message</Send>
        </form>
        {p.tickets.length ? <div className={`border-t pt-4 ${LINE}`}><h3 className={`mb-2 text-sm font-semibold ${NAVY}`}>Support tickets</h3><ul className="space-y-2 text-sm">{p.tickets.map((t) => <li key={t.ref} className="flex flex-wrap items-center justify-between gap-2"><Link href="/admin/support" className="min-w-0 break-words hover:text-[#1565C0]">{t.subject}</Link><AdminPill tone={/open|progress/i.test(t.status) ? "amber" : "neutral"}>{t.status}</AdminPill></li>)}</ul></div> : null}
      </div>
    </AdminCard>
  );
}

export function CorrectionsCard({ desk }: { desk: Desk }) {
  const rows = [...desk.project.corrections].sort((a, b) => Number(b.state === "sent") - Number(a.state === "sent") || Date.parse(b.at) - Date.parse(a.at));
  return (
    <AdminCard title="Correction requests">
      {rows.length ? (
        <ul className="space-y-5">
          {rows.map((c) => (
            <li key={c.id} className={`space-y-3 border-t pt-4 first:border-t-0 first:pt-0 ${LINE}`}>
              <div className="flex flex-wrap items-center justify-between gap-2"><AdminPill tone={c.state === "sent" ? "amber" : c.state === "done" ? "green" : "neutral"}>{c.state === "sent" ? "Waits for you" : c.state === "done" ? "Corrected" : "Not changed"}</AdminPill><span className={`text-xs ${MUTED}`}>{formatIST(c.at, "date")}</span></div>
              <Facts rows={[["Step", stepOfSlug(c.step)?.title ?? ""], ["Wrong", c.wrong], ["Right", c.right], ["Your answer", c.answer ?? ""]]} />
              {c.state === "sent" ? (
                <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const button = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null, state = button?.value === "declined" ? "declined" : "done", answer = text(new FormData(e.currentTarget), "answer"); void desk.run(`${state}-${c.id}`, () => answerProjectCorrection(c.id, state, answer), true); }}>
                  <Field label="Your answer. The client reads this."><textarea name="answer" required minLength={2} maxLength={2000} rows={2} className={`${FIELD} resize-y`} /></Field>
                  <div className={BUTTONS}>{(["done", "declined"] as const).map((s) => { const id = `${s}-${c.id}`; return <button key={s} type="submit" value={s} disabled={desk.busy !== null} className={adminButton(desk.sure === id ? "danger" : s === "done" ? "primary" : "secondary", "md", "w-full sm:w-auto sm:min-w-44")}>{desk.busy === id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}{desk.sure === id ? "Press again to send" : s === "done" ? "It is corrected" : "We do not change it"}</button>; })}</div>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      ) : <Empty>There are no requests.</Empty>}
    </AdminCard>
  );
}

export function HistoryCard({ extras }: { extras: Desk["extras"] }) {
  return (
    <AdminCard title="History">
      {extras.history.length ? <ol className="max-h-80 overflow-y-auto text-sm" tabIndex={0} aria-label="History">{extras.history.map((h, i) => <li key={`${h.at}-${i}`} className={`flex flex-col gap-0.5 border-t py-2 first:border-t-0 first:pt-0 sm:flex-row sm:justify-between sm:gap-3 ${LINE}`}><span className={`font-medium ${NAVY}`}>{h.step}: {h.text}</span><span className={`shrink-0 text-xs ${MUTED}`}>{formatIST(h.at)}</span></li>)}</ol> : <Empty>Nothing has happened yet.</Empty>}
    </AdminCard>
  );
}
