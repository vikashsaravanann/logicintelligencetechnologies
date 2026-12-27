"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Copy, ExternalLink, KeyRound, Loader2, PhoneCall } from "lucide-react";
import { BUILT, CODE, CONSENT, DOMAIN, ENV_RULE, HOST, INVITE_EMAIL, INVITE_GITHUB, REPAIR_TERMS, accessSteps, extraTime, removeSteps, type Group, type Intake } from "@/config/website-intake";
import { BOX, CARD, HEAD, INPUT, NUMBER } from "./style";

export interface RepairPage {
  intake: Pick<Intake, "built" | "host" | "code" | "domain" | "needBy" | "approver">;
  /** The fault is at the address, the certificate or the mail. */
  domain: boolean;
  consented: boolean;
  /** Questions and rules stand above the button to start or to pay. */
  ask: boolean;
  /** Said yes, but we are not in yet. */
  access: boolean;
  /** We are in, but the permission is missing. */
  permit: boolean;
  helper: { name: string; contact: string } | null;
  decide: { before: string; now: string; time: string | null; reason: string } | null;
  report: { wrong: string; changed: string; preview: string | null; until: string | null; site: string | null } | null;
  takeBack: boolean;
}
export type Setup = Pick<Intake, "built" | "host" | "code" | "domain">;
type Send = (body: Record<string, unknown>) => Promise<unknown>;
const builder = (s: Setup) => s.built === "shopify" || s.built === "wix" || s.built === "builder";
const GRID = "mt-4 grid auto-rows-fr gap-3 sm:grid-cols-2";
/** Two columns; a last field without a neighbour takes the full width. */
const FIELDS = "mt-5 grid gap-4 sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2";

function Choice({ label, options, value, onChange }: { label: string; options: Record<string, string>; value?: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-center text-xs font-semibold text-slate-700">{label}
      <span className="relative block">
        <select value={value ?? "unknown"} onChange={(e) => onChange(e.target.value)} className={`${INPUT} appearance-none px-9 [text-align-last:center]`}>
          {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute bottom-4 right-3.5 h-4 w-4 text-slate-500" aria-hidden />
      </span>
    </label>
  );
}
/** Built with, hosted at, files: three short lists. A website builder has everything in one place, so two of them go away. */
export function Setups({ value, domain, onChange }: { value: Setup; domain: boolean; onChange: (v: Setup) => void }) {
  const set = (k: keyof Setup) => (v: string) => onChange({ ...value, [k]: v });
  return (
    <>
      <Choice label="What is your website built with?" options={BUILT} value={value.built} onChange={set("built")} />
      {builder(value) ? null : <Choice label="Which company hosts it?" options={HOST} value={value.host} onChange={set("host")} />}
      {builder(value) ? null : <Choice label="Where are the files of the website?" options={CODE} value={value.code} onChange={set("code")} />}
      {domain ? <Choice label="Who can change the address (domain)?" options={DOMAIN} value={value.domain} onChange={set("domain")} /> : null}
    </>
  );
}
/** Before the start: a few questions so that nobody loses time afterwards. Every answer may stay open. */
export function Questions({ page, value, onChange, today }: { page: RepairPage; value: Setup; onChange: (v: Setup) => void; today: string }) {
  return (
    <section className={`${CARD} print:hidden`}>
      <h2 className={HEAD}>About your website</h2>
      <p className="mx-auto mt-1 max-w-xl text-balance text-center text-sm text-slate-600">These answers help us to start at once. You do not know something? Leave it as it is.</p>
      <div className={FIELDS}>
        <Setups value={value} domain={page.domain} onChange={onChange} />
        <label className="block text-center text-xs font-semibold text-slate-700">Do you need it by a certain day?<input type="date" name="needBy" min={today} defaultValue={page.intake.needBy} className={`${INPUT} [&::-webkit-date-and-time-value]:text-center [&::-webkit-datetime-edit]:w-full [&::-webkit-datetime-edit]:text-center`} /></label>
        <label className="block text-center text-xs font-semibold text-slate-700">Who says OK when it is finished?<input name="approver" maxLength={120} placeholder="Your name, if it is you" defaultValue={page.intake.approver} className={INPUT} /></label>
      </div>
      <More value={value} domain={page.domain} />
    </section>
  );
}
function More({ value, domain }: { value: Setup; domain: boolean }) {
  const more = extraTime(value, domain);
  return more.length ? <div className="mx-auto mt-4 max-w-xl space-y-1 text-center text-sm leading-relaxed text-slate-600">{more.map((x) => <p key={x.text}>{x.text}</p>)}</div> : null;
}
export function Consent({ name = "consent" }: { name?: string }) {
  const id = useId();
  return (
    <div className="mx-auto mt-5 flex max-w-xl items-start justify-center gap-3 rounded-2xl border border-[#BFE3FA] bg-[#F0F8FF] px-4 py-3.5">
      <input id={id} type="checkbox" name={name} required className="mt-0.5 h-6 w-6 shrink-0 accent-[#1565C0]" />
      <label htmlFor={id} className="text-left text-sm leading-relaxed text-[var(--lit-navy,#0B2545)]">{CONSENT}</label>
    </div>
  );
}
/** What happens if it cannot be repaired, if it is bigger, if it comes back: before the money, not after it. */
export function Rules({ consented }: { consented: boolean }) {
  return (
    <section className={`${CARD} text-center`}>
      <h2 className={HEAD}>Our rules for this repair</h2>
      <ul className={GRID}>{REPAIR_TERMS.map((t) => <li key={t.title} className={BOX}><strong className="text-[15px] text-[var(--lit-navy,#0B2545)]">{t.title}</strong><span>{t.text}</span></li>)}</ul>
      <p className="mt-3 text-xs text-slate-500">You find all rules in our <Link href="/refund-policy" prefetch={false} className="underline underline-offset-2">refund policy</Link> and <Link href="/terms" prefetch={false} className="underline underline-offset-2">terms</Link>.</p>
      {consented ? null : <div className="print:hidden"><Consent /></div>}
    </section>
  );
}

function Steps({ groups }: { groups: Group[] }) {
  return groups.map((g) => (
    <div key={g.title} className="mt-6">
      <h3 className="text-center text-[15px] font-bold text-[var(--lit-navy,#0B2545)]">{g.title}</h3>
      <ol className={GRID}>{g.steps.map((t, i) => <li key={t} className={`${BOX} ${g.steps.length % 2 && i === g.steps.length - 1 ? "sm:col-span-2" : ""}`}><span aria-hidden className={NUMBER}>{i + 1}</span><span className="break-words">{t}</span></li>)}</ol>
      {g.role ? <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-relaxed text-slate-600"><strong className="text-[var(--lit-navy,#0B2545)]">Role:</strong> {g.role}</p> : null}
    </div>
  ));
}
function CopyName({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" onClick={() => void navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); }, () => undefined)} className="lit-btn lit-btn-secondary min-w-0 max-w-full justify-center normal-case tracking-normal"><span className="truncate text-sm">{text}</span>{done ? <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden /> : <Copy className="h-4 w-4 shrink-0" aria-hidden />}<span className="sr-only">{done ? "Copied" : "Copy"}</span></button>;
}
function useSend(send: Send, done: () => void) {
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const go = async (what: string, body: Record<string, unknown>) => {
    if (busy) return;
    setBusy(what); setProblem(null);
    try { await send(body); done(); } catch (e) { setProblem(e instanceof Error ? e.message : "This did not work just now. Please try again."); }
    setBusy(null);
  };
  return { busy, problem, go };
}
const Problem = ({ text }: { text: string | null }) => (text ? <p role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-800">{text}</p> : null);
const spin = <Loader2 className="h-4 w-4 animate-spin" aria-hidden />;

/** After the yes: the customer invites us. The steps change with his hosting company. */
export function AccessCard({ page, send, done }: { page: RepairPage; send: Send; done: () => void }) {
  const [setup, setSetup] = useState<Setup>({ built: page.intake.built, host: page.intake.host, code: page.intake.code, domain: page.intake.domain });
  const [other, setOther] = useState(false);
  const { busy, problem, go } = useSend(send, done);
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget), text = (k: string) => String(f.get(k) ?? "").trim();
    void go("access", { do: "access", setup, consent: page.consented || f.get("consent") === "on", note: text("note"), ...(other ? { helper: { name: text("helper"), contact: text("contact") } } : {}) });
  };
  return (
    <form onSubmit={submit} className={`${CARD} print:hidden`}>
      <h2 className={`${HEAD} flex items-center justify-center gap-2 text-lg`}><KeyRound className="h-5 w-5 text-[#1565C0]" aria-hidden />Let us into your website</h2>
      <p className="mx-auto mt-1 max-w-xl text-center text-[15px] leading-relaxed text-slate-700">You invite us, and you can take the access back at any time. <strong>Please never send a password.</strong> The time starts when we are in.</p>
      {page.helper ? <p role="status" className="mx-auto mt-4 max-w-xl rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm text-emerald-950">Thank you. We contact {page.helper.name} ({page.helper.contact}). You can also invite us yourself.</p> : null}
      <fieldset disabled={!!busy}>
        <div className={FIELDS}><Setups value={setup} domain={page.domain} onChange={setSetup} /></div>
        {other ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="block text-center text-xs font-semibold text-slate-700">Name of the person or company<input name="helper" required minLength={2} maxLength={120} defaultValue={page.helper?.name} className={INPUT} /></label>
            <label className="block text-center text-xs font-semibold text-slate-700">Phone number or email address<input name="contact" required minLength={6} maxLength={160} defaultValue={page.helper?.contact} className={INPUT} /></label>
          </div>
        ) : (
          <>
            <Steps groups={accessSteps(setup, page.domain)} />
            <div className="mt-6 text-center"><p className="text-xs font-semibold text-slate-700">Tap to copy what you need for the invitation</p><div className="mt-2 flex flex-wrap justify-center gap-2"><CopyName text={INVITE_EMAIL} />{setup.code === "github" ? <CopyName text={INVITE_GITHUB} /> : null}</div></div>
            <p className="mx-auto mt-4 max-w-xl text-center text-sm leading-relaxed text-slate-600">{ENV_RULE}</p>
          </>
        )}
        <label className="mt-5 block text-center text-xs font-semibold text-slate-700">A note for us, or the link to your files<textarea name="note" rows={3} maxLength={600} placeholder="No passwords, please" className={`${INPUT} h-auto py-3`} /></label>
        <More value={setup} domain={false} />
        {page.consented ? null : <Consent />}
      </fieldset>
      <Problem text={problem} />
      <button type="submit" disabled={!!busy} className="lit-btn-pay mt-5 w-full justify-center disabled:opacity-60">{busy ? spin : other ? <PhoneCall className="h-4 w-4" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}<span>{other ? "Please call this person" : "You can start, you are invited"}</span></button>
      <button type="button" onClick={() => setOther(!other)} className="mx-auto mt-3 block min-h-11 px-3 text-center text-sm font-semibold text-[#1565C0] underline underline-offset-4">{other ? "I invite you myself" : "Somebody else looks after my website"}</button>
    </form>
  );
}
/** The access came in the chat, so the permission was not ticked yet. */
export function PermitCard({ send, done }: { send: Send; done: () => void }) {
  const { busy, problem, go } = useSend(send, done);
  return (
    <form onSubmit={(e) => { e.preventDefault(); void go("consent", { do: "consent" }); }} className={`${CARD} print:hidden`}>
      <h2 className={HEAD}>One tick is missing</h2>
      <Consent />
      <Problem text={problem} />
      <button type="submit" disabled={!!busy} className="lit-btn lit-btn-primary mx-auto mt-4 flex w-fit justify-center">{busy ? spin : <Check className="h-4 w-4" aria-hidden />}Yes, you may</button>
    </form>
  );
}
/** The work is bigger than planned: nothing goes on without a yes. */
export function DecideCard({ page, send, done }: { page: NonNullable<RepairPage["decide"]>; send: Send; done: () => void }) {
  const { busy, problem, go } = useSend(send, done);
  return (
    <section className={`${CARD} text-center print:hidden`}>
      <h2 className={`${HEAD} text-lg`}>Please decide: the work is bigger than planned</h2>
      <p className="mx-auto mt-2 max-w-xl whitespace-pre-line text-[15px] leading-relaxed text-slate-700">{page.reason}</p>
      <div className={GRID}>
        <p className={BOX}><span className="text-xs text-slate-500">Before</span><strong className="text-2xl text-slate-500">{page.before}</strong></p>
        <p className={BOX}><span className="text-xs text-slate-500">New price</span><strong className="text-2xl text-[var(--lit-navy,#0B2545)]">{page.now}</strong>{page.time ? <span>{page.time}</span> : null}</p>
      </div>
      <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-600">We have stopped and go on only with your OK. If you say no, you pay nothing for the additional work.</p>
      <Problem text={problem} />
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" disabled={!!busy} onClick={() => void go("yes", { do: "bigger", answer: "yes" })} className="lit-btn-pay w-full justify-center disabled:opacity-60">{busy === "yes" ? spin : <Check className="h-4 w-4" aria-hidden />}<span>Yes, go on for {page.now}</span></button>
        <button type="button" disabled={!!busy} onClick={() => void go("no", { do: "bigger", answer: "no" })} className="lit-btn lit-btn-secondary w-full justify-center disabled:opacity-60">{busy === "no" ? spin : null}No, only what we agreed</button>
      </div>
    </section>
  );
}
/** The short report: what was wrong, what we changed, and until when the support runs. */
export function ReportCard({ page: r }: { page: NonNullable<RepairPage["report"]> }) {
  const rows = [["What was wrong", r.wrong], ["What we changed", r.changed], ["Support for the same fault, included", r.until ? `Until ${r.until}` : ""]].filter(([, v]) => v), link = r.preview ?? r.site;
  return (
    <section className={`${CARD} text-center`}>
      <h2 className={HEAD}>Our report</h2>
      <dl className="mt-3 divide-y divide-[#0B2545]/10">{rows.map(([k, v]) => <div key={k} className="py-3.5"><dt className="text-xs text-slate-500">{k}</dt><dd className="mx-auto mt-0.5 max-w-xl whitespace-pre-line break-words text-[15px] font-semibold leading-relaxed text-[var(--lit-navy,#0B2545)]">{v}</dd></div>)}</dl>
      {link ? <a href={link} target="_blank" rel="noopener noreferrer" className="lit-btn lit-btn-secondary mx-auto mt-3 flex w-fit justify-center print:hidden"><ExternalLink className="h-4 w-4" aria-hidden />Look at your website</a> : null}
    </section>
  );
}
/** The end: our access goes away. */
export function TakeBackCard({ page, send, done }: { page: RepairPage; send: Send; done: () => void }) {
  const { busy, problem, go } = useSend(send, done), groups = removeSteps(page.intake, page.domain);
  return (
    <section className={`${CARD} print:hidden`}>
      <h2 className={HEAD}>Please take our access back</h2>
      <p className="mx-auto mt-1 max-w-xl text-center text-sm leading-relaxed text-slate-600">We do not need it any more. {groups.length ? "It takes one minute:" : "Please remove our name where you invited us."}</p>
      <Steps groups={groups} />
      <Problem text={problem} />
      <button type="button" disabled={!!busy} onClick={() => void go("removed", { do: "removed" })} className="lit-btn lit-btn-primary mx-auto mt-5 flex w-fit justify-center disabled:opacity-60">{busy ? spin : <Check className="h-4 w-4" aria-hidden />}Done, the access is gone</button>
    </section>
  );
}
