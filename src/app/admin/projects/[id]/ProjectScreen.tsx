"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { Check, Loader2 } from "lucide-react";
import { formatPaise } from "@/config/catalog";
import { formatIST } from "@/lib/format/datetime";
import { CLIENT_TURN, MY_TURN, STEP_COUNT, reminderText, sinceText, turnOf } from "@/lib/admin/projects-pure";
import { projectPath, isFinished, type StepKey } from "@/lib/projects/steps";
import type { FounderAct, FounderAnswer } from "@/lib/projects/founder-actions";
import type { ProjectView, StepInfo } from "@/lib/projects/view";
import { DeleteButton } from "../../components/DeleteButton";
import { AdminBackLink } from "../../components/AdminBackLink";
import { AdminCard, AdminPageHeader, AdminPill, adminButton } from "../../components/ui";
import { actOnProject, saveProjectContact } from "../actions";
import { FIELD, Field, MUTED, useTwoPresses } from "../parts";
import { AgreementCard, ClientSentCard, CorrectionsCard, DeliveryCard, HandoverCard, HistoryCard, MessagesCard, PaymentsCard, PlanCard, ProgressCard, QuotationCard } from "./cards";
import type { ProjectExtras } from "./load";

/** What every card gets. `run` returns true when the order was done; the first press of two returns false. */
export interface Desk {
  project: ProjectView;
  extras: ProjectExtras;
  busy: string | null;
  sure: string | null;
  run: (key: string, work: FounderAct | (() => Promise<FounderAnswer>), twice?: boolean) => Promise<boolean>;
}
/** A button that shows "Press again to send" after the first press. */
export function Send({ desk, id, children, tone = "primary", act, again = "Press again to send", className = "" }: { desk: Desk; id: string; children: ReactNode; tone?: "primary" | "secondary"; act?: FounderAct; again?: string; className?: string }) {
  return (
    <button type={act ? "button" : "submit"} disabled={desk.busy !== null} onClick={act ? () => void desk.run(id, act, true) : undefined} className={adminButton(desk.sure === id ? "danger" : tone, "md", `w-full sm:w-auto sm:min-w-44 ${className}`)}>
      {desk.busy === id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}{desk.sure === id ? again : children}
    </button>
  );
}

/** The nine steps as one line. On a phone only the numbers, with the step of today written below. */
function StepLine({ project }: { project: ProjectView }) {
  return (
    <nav aria-label="Steps" className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] px-2 py-4 sm:px-4">
      <ol className="grid grid-cols-9">
        {project.steps.map((s) => {
          const done = isFinished(s.state), now = s.key === project.today.key && !project.finished;
          return (
            <li key={s.key} className="relative min-w-0 text-center">
              {s.number > 1 ? <span aria-hidden className={`absolute left-[calc(-50%+20px)] top-[17px] h-0.5 w-[calc(100%-40px)] ${done || now ? "bg-[#1565C0]" : "bg-[var(--lit-border-light,#DFE7EF)]"}`} /> : null}
              <Link href={projectPath(project.ref, s.slug)} title={`Look at the page of the client: ${s.title}`} aria-current={now ? "step" : undefined} className="group relative flex min-h-11 flex-col items-center gap-1.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565C0]/40">
                <span className={`flex h-9 w-9 max-w-full items-center justify-center rounded-full border-2 text-xs font-bold max-[400px]:h-7 max-[400px]:w-7 max-[400px]:mt-1 ${now ? "border-[#1565C0] bg-[#1565C0] text-white" : done ? "border-[#1565C0] bg-[var(--lit-white,#FFFFFF)] text-[#1565C0]" : "border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] text-[var(--lit-text-muted,#52677C)]"}`}>
                  {s.state === "done" ? <Check className="h-4 w-4" aria-hidden /> : s.number}
                </span>
                <span className={`hidden px-1 text-[11px] leading-tight group-hover:text-[#1565C0] lg:block ${now ? "font-bold text-[var(--lit-navy,#0B2545)]" : MUTED}`}>{s.title}{s.state === "not_needed" ? <span className="block">Not needed</span> : null}</span>
                <span className="sr-only lg:hidden">{s.title}: {done ? "finished" : now ? "today" : "later"}</span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-center text-sm font-semibold text-[var(--lit-navy,#0B2545)] lg:hidden">{project.finished ? `All ${STEP_COUNT} steps are done` : `Step ${project.today.number} of ${STEP_COUNT}: ${project.today.title}`}</p>
    </nav>
  );
}

/** Where the main button leads when the work is done further down on this page. */
const PLACE: Partial<Record<StepKey, { href: string; words: string }>> = { "initial-invoice": { href: "#payments", words: "Go to the payments" }, "final-payment": { href: "#payments", words: "Go to the payments" }, handover: { href: "#handover", words: "Write the handover list" } };

function MyTurn({ desk, step }: { desk: Desk; step: StepInfo }) {
  const { project: p, extras } = desk, [change, setChange] = useState(false);
  const waitingQuote = extras.quotation && !["accepted", "rejected", "cancelled", "expired", "revoked"].includes(extras.quotation.status);
  const place = PLACE[step.key];
  // Exactly one main button for each step.
  const main = step.key === "checklist" || step.key === "proposal"
    ? <Link href={waitingQuote || (step.key === "proposal" && extras.quotation) ? `/admin/quotations/${extras.quotation!.id}` : `/admin/quotations/new?project=${p.id}`} className={adminButton("primary", "md", "w-full sm:w-auto")}>{waitingQuote || (step.key === "proposal" && extras.quotation) ? "Open the quotation" : "Make the quotation"}</Link>
    : place ? <a href={place.href} className={adminButton("primary", "md", "w-full sm:w-auto")}>{place.words}</a>
    : step.key === "development" || step.key === "delivery-acceptance" ? <a href="#delivery" className={adminButton("primary", "md", "w-full sm:w-auto")}>It is ready for the client</a>
    : <Send desk={desk} id="approve" act={{ do: "approve", step: step.key }}>{step.key === "sow" ? "Confirm the agreement" : "This is fine, go on"}</Send>;
  const canAsk = step.key === "checklist" || step.key === "sow" || step.key === "onboarding";
  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {main}
        {step.key === "development" || step.key === "delivery-acceptance" ? <a href="#progress" className={adminButton("secondary", "md", "w-full sm:w-auto")}>Write the progress</a> : null}
        {canAsk ? <button type="button" aria-expanded={change} onClick={() => setChange(!change)} className={adminButton("secondary", "md", "w-full sm:w-auto")}>Ask for a change</button> : null}
      </div>
      {change ? (
        <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); void desk.run("askChange", { do: "askChange", step: step.key, text: String(new FormData(e.currentTarget).get("text") ?? "") }, true).then((ok) => { if (ok) setChange(false); }); }}>
          <Field label="What should the client change? He reads this."><textarea name="text" required minLength={2} maxLength={2000} rows={3} className={`${FIELD} resize-y`} /></Field>
          <Send desk={desk} id="askChange">Send this to the client</Send>
        </form>
      ) : null}
    </>
  );
}

function Reminder({ desk, step }: { desk: Desk; step: StepInfo }) {
  const [open, setOpen] = useState(false);
  if (!open) return <button type="button" onClick={() => setOpen(true)} className={adminButton("primary", "md", "w-full sm:w-auto")}>Remind him</button>;
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void desk.run("remind", { do: "message", text: String(new FormData(e.currentTarget).get("text") ?? "") }, true).then((ok) => { if (ok) setOpen(false); }); }}>
      <Field label="The client reads this. You can change it."><textarea name="text" required maxLength={3000} rows={4} defaultValue={reminderText(desk.project.contact.name, desk.project.title, step)} className={`${FIELD} resize-y`} /></Field>
      <div className="flex flex-col gap-2 sm:flex-row"><Send desk={desk} id="remind">Send the reminder</Send><button type="button" onClick={() => setOpen(false)} className={adminButton("secondary", "md", "w-full sm:w-auto")}>Cancel</button></div>
    </form>
  );
}

function TurnBox({ desk, today }: { desk: Desk; today: string }) {
  const p = desk.project, step = p.today, turn = turnOf(p.finished ? "completed" : "active", step.state);
  const title = turn === "finished" ? "This project is finished" : turn === "mine" ? `Your turn: ${MY_TURN[step.key]}` : `The client's turn: ${CLIENT_TURN[step.key]}`;
  return (
    <div role="region" aria-label="What happens now" className={`rounded-2xl border p-4 sm:p-6 ${turn === "mine" ? "border-amber-300 bg-amber-50 text-amber-950" : turn === "finished" ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-sky-200 bg-sky-50 text-sky-950"}`}>
      <p className="text-xs font-semibold">{turn === "finished" ? `All ${STEP_COUNT} steps are done` : `Step ${step.number} of ${STEP_COUNT}: ${step.title}, ${step.updatedAt ? sinceText(step.updatedAt, new Date(today)) : "since today"}`}</p>
      <h2 className="mt-1 text-lg font-bold leading-snug sm:text-xl">{title}</h2>
      {step.note && turn !== "finished" ? <p className="mt-2 whitespace-pre-wrap break-words text-sm">“{step.note}”</p> : null}
      {turn !== "finished" ? <div className="mt-4">{turn === "mine" ? <MyTurn key={step.key} desk={desk} step={step} /> : <Reminder key={step.key} desk={desk} step={step} />}</div> : null}
    </div>
  );
}

/** Going back to an earlier step, and closing the project. Rarely needed, so it is folded. */
function MoreCard({ desk }: { desk: Desk }) {
  // A quotation, a signature and a payment stay as they are. The server refuses them too.
  const done = desk.project.steps.filter((s) => s.state === "done" && ["onboarding", "development", "delivery-acceptance", "handover"].includes(s.key));
  return (
    <AdminCard title="More">
      <div className="space-y-5">
        <details className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-[var(--lit-navy,#0B2545)]">Correct the name, the phone or the email address</summary>
          <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? ""); void desk.run("contact", () => saveProjectContact(desk.project.id, { business: v("business"), name: v("name"), phone: v("phone"), email: v("email") }), true); }}>
            <Field label="Business"><input name="business" required minLength={2} maxLength={160} autoComplete="off" defaultValue={desk.project.business} className={FIELD} /></Field>
            <Field label="Name"><input name="name" required minLength={2} maxLength={120} autoComplete="off" defaultValue={desk.project.contact.name} className={FIELD} /></Field>
            <Field label="Phone or WhatsApp"><input name="phone" type="tel" maxLength={30} autoComplete="off" defaultValue={desk.project.contact.phone ?? ""} className={FIELD} /></Field>
            <Field label="Email. Only this address can open the project."><input name="email" type="email" required maxLength={254} autoComplete="off" defaultValue={desk.project.contact.email} className={FIELD} /></Field>
            <Send desk={desk} id="contact" tone="secondary" again="Press again to save">Save the contact</Send>
          </form>
        </details>
        {done.length ? (
          <form className="space-y-3" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); void desk.run("reopen", { do: "reopen", step: String(new FormData(e.currentTarget).get("step")) as StepKey }, true); }}>
            <Field label="Open a finished step again"><select name="step" className={FIELD} defaultValue={done[done.length - 1].key}>{done.map((s) => <option key={s.key} value={s.key}>{s.number}. {s.title}</option>)}</select></Field>
            <Send desk={desk} id="reopen" tone="secondary">Open it again</Send>
          </form>
        ) : <p className={`text-sm ${MUTED}`}>There is no finished step that can be opened again. A quotation, a signature and a payment stay as they are.</p>}
        {!desk.project.finished && desk.project.today.key === "handover" ? <div className="space-y-3"><p className={`text-sm ${MUTED}`}>Everything is done and handed over? Then you can close the project yourself.</p><Send desk={desk} id="finish" tone="secondary" act={{ do: "finish" }}>Finish the project</Send></div> : null}
      </div>
    </AdminCard>
  );
}

export function ProjectScreen({ project, extras, today }: { project: ProjectView; extras: ProjectExtras; today: string }) {
  const router = useRouter(), { sure, press } = useTwoPresses();
  const [busy, setBusy] = useState<string | null>(null), [note, setNote] = useState<FounderAnswer | null>(null);
  const run: Desk["run"] = async (key, work, twice = false) => {
    if (twice && !press(key)) return false;
    setBusy(key); setNote(null);
    const r = await (typeof work === "function" ? work() : actOnProject(project.ref, work)).catch((): FounderAnswer => ({ ok: false, text: "This did not work. Please try again in a minute." }));
    setBusy(null); setNote(r);
    if (r.ok) router.refresh();
    return r.ok;
  };
  const desk: Desk = { project, extras, busy, sure, run };
  const phone = project.contact.phone?.replace(/[^+0-9]/g, "");
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/projects" label="Projects" />}
        title={project.business}
        description={project.title}
        actions={<><Link href={projectPath(project.ref, project.today.slug)} className={adminButton("secondary", "sm", "max-md:min-h-11")}>See what the client sees</Link><DeleteButton kind="project" id={project.id} name={`${project.business}, ${project.title}`} backTo="/admin/projects" /></>}
      />
      <p className={`flex flex-wrap items-center gap-x-4 gap-y-2 text-sm ${MUTED}`}>
        <AdminPill>{project.ref}</AdminPill>
        <span className="font-medium text-[var(--lit-navy,#0B2545)]">{project.contact.name}</span>
        <a href={`mailto:${project.contact.email}`} className="break-all hover:text-[#1565C0]">{project.contact.email}</a>
        {phone ? <a href={`tel:${phone}`} className="hover:text-[#1565C0]">{project.contact.phone}</a> : <span>No phone</span>}
      </p>

      <StepLine project={project} />
      <TurnBox desk={desk} today={today} />

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <ClientSentCard desk={desk} />
        <QuotationCard desk={desk} />
        <AgreementCard desk={desk} />
        <PaymentsCard desk={desk} />
        <PlanCard desk={desk} />
        <ProgressCard desk={desk} />
        <DeliveryCard desk={desk} />
        <HandoverCard desk={desk} />
        <MessagesCard desk={desk} />
        <CorrectionsCard desk={desk} />
        <HistoryCard extras={extras} />
        <MoreCard desk={desk} />
      </div>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-40 flex justify-center">
        {note ? <button type="button" onClick={() => setNote(null)} className={`pointer-events-auto max-w-xl rounded-2xl border px-5 py-3 text-left text-sm font-medium shadow-lg ${note.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`}>{note.text.replace(/\*\*/g, "")}<span className="sr-only"> Press to close.</span></button> : null}
      </div>
      <p className="sr-only">Last change {formatIST(project.today.updatedAt)}{project.quotation ? `, ${formatPaise(project.quotation.totalPaise)}` : ""}</p>
    </div>
  );
}
