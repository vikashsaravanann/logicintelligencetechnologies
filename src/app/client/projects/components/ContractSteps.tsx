"use client";

import { useState, type FormEvent } from "react";
import { Check, FileDown, Lock, MessageCircle, PenLine, Receipt } from "lucide-react";
import { BOX, CARD, FIELDS, HEAD, NUMBER } from "@/components/glass/style";
import type { Pay, ProjectView } from "@/lib/projects/view";
import { dayText, payLabel, rupees } from "../logic";
import { useProject } from "./ProjectFrame";
import { Actions, Boxes, Card, Facts, Field, Good, Notice, Out, Pick, Picks, Problem, Row, TEXT, WriteCard, useAct } from "./parts";

type Quotation = NonNullable<ProjectView["quotation"]>;
type Agreement = NonNullable<ProjectView["agreement"]>;
const BIG = "text-4xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)]";
const pdf = <FileDown className="h-4 w-4" aria-hidden />;

// ── Step 2 ───────────────────────────────────────────────────────────────────

function Price({ q }: { q: Quotation }) {
  return (
    <section className={`${CARD} text-center`}>
      <h2 className={HEAD}>Price</h2>
      <p className={`mt-2 ${BIG}`}>{rupees(q.totalPaise)}</p>
      <p className="mt-1 text-xs text-slate-600">{q.discountPaise > 0 ? `The discount of ${rupees(q.discountPaise)} is already taken off. ` : ""}{q.taxPaise > 0 ? `${rupees(q.taxPaise)} tax is included. ` : ""}This is the full price. Nothing is added later.</p>
      <Boxes>
        {([["Now, before we start", q.firstPaise], ["At the end, after your OK", q.secondPaise]] as const).map(([when, paise], i) => <li key={when} className={BOX}><span aria-hidden className={NUMBER}>{i + 1}</span><span>{when}</span><strong className="text-2xl text-[var(--lit-navy,#0B2545)]">{rupees(paise)}</strong></li>)}
      </Boxes>
      <Facts rows={[["How long it takes", q.timeline], ["This price is valid until", dayText(q.validUntil)]]} />
      <Row><Out href={q.pdfPath} icon={pdf}>Quotation as PDF</Out></Row>
    </section>
  );
}
function Included({ q }: { q: Quotation }) {
  return (
    <Card title="What is included">
      {q.lines.map((l) => (
        <div key={l.title} className="mt-6 text-center first-of-type:mt-4">
          <h3 className="text-[15px] font-bold text-[var(--lit-navy,#0B2545)] [overflow-wrap:anywhere]">{l.title}{q.lines.length > 1 ? <span className="ml-2 whitespace-nowrap font-semibold text-slate-600">{rupees(l.paise)}</span> : null}</h3>
          {l.scope ? <p className={`mx-auto mt-1 max-w-xl [overflow-wrap:anywhere] ${TEXT}`}>{l.scope}</p> : null}
          {l.deliverables.length ? <ul className="mt-4 grid auto-rows-fr gap-3 sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2">{l.deliverables.map((d) => <li key={d} className={BOX}><Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden /><span className="min-w-0 max-w-full [overflow-wrap:anywhere]">{d}</span></li>)}</ul> : null}
        </div>
      ))}
    </Card>
  );
}
export function QuotationStep({ view, read }: { view: ProjectView; read?: boolean }) {
  const { busy, problem, act } = useAct("quotation");
  const [asking, setAsking] = useState(false);
  const [name, setName] = useState(view.contact.name);
  const [role, setRole] = useState("");
  const [agreed, setAgreed] = useState(false);
  const q = view.quotation;
  if (!q) return null;
  const submit = (e: FormEvent) => { e.preventDefault(); void act({ do: "accept", name, designation: role, totalPaise: q.totalPaise }); };
  return (
    <>
      {!read && q.note ? <Notice tone="wait" title="Your quotation has changed">{q.note}</Notice> : null}
      <Price q={q} />
      <Included q={q} />
      {read ? (q.accepted ? <Card title="Accepted"><Facts rows={[["By", q.accepted.name], ["On", dayText(q.accepted.at)]]} /></Card> : null) : asking ? (
        <WriteCard slug="quotation" act="change" title="What should we change?" text="We change the quotation and send you the new one. You do not have to accept anything until then." label="Your wish" button="Send my wish" onClose={() => setAsking(false)} />
      ) : (
        <form onSubmit={submit}>
          <Card title="Accept the quotation" text="You pay nothing yet. The next step is the agreement.">
            <div className={FIELDS}>
              <Field label="Your name" required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              <Field label="Your role (optional)" maxLength={120} placeholder="Owner" autoComplete="organization-title" value={role} onChange={(e) => setRole(e.target.value)} />
            </div>
            <Picks label="Your consent" hidden one><Pick checked={agreed} required onChange={setAgreed}>I accept this quotation of {rupees(q.totalPaise)}.</Pick></Picks>
            <Problem text={problem} />
            <Actions busy={busy} main="Accept the quotation" second="Ask for a change" onSecond={() => setAsking(true)} />
          </Card>
        </form>
      )}
    </>
  );
}

// ── Step 3 ───────────────────────────────────────────────────────────────────

function Paper({ a }: { a: Agreement }) {
  return (
    <section className={CARD}>
      <h2 className={HEAD}>The agreement</h2>
      <ol className="mt-3 divide-y divide-[#0B2545]/10">
        {a.sections.map((s, i) => (
          <li key={s.title} className="flex gap-3 py-4 sm:gap-4">
            <span aria-hidden className={NUMBER}>{i + 1}</span>
            <div className="min-w-0 flex-1"><h3 className="pt-0.5 text-[15px] font-bold text-[var(--lit-navy,#0B2545)]">{s.title.replace(/^\d+\.\s*/, "")}</h3><p className={`mt-1 whitespace-pre-line [overflow-wrap:anywhere] ${TEXT}`}>{s.text}</p></div>
          </li>
        ))}
      </ol>
      <Row><Out href={a.pdfPath} icon={pdf}>Agreement as PDF</Out></Row>
    </section>
  );
}
export function AgreementStep({ view, read }: { view: ProjectView; read?: boolean }) {
  const { busy, problem, act } = useAct("agreement");
  const [asking, setAsking] = useState(false);
  const [name, setName] = useState(view.contact.name);
  const [role, setRole] = useState("");
  const [terms, setTerms] = useState(false);
  const [money, setMoney] = useState(false);
  const a = view.agreement, q = view.quotation;
  if (!a) return null;
  return (
    <>
      <Paper a={a} />
      {read ? (a.signed ? <Card title="Your signature"><Facts rows={[["Signed by", a.signed.name], ["On", dayText(a.signed.at)]]} /></Card> : null) : asking ? (
        <WriteCard slug="agreement" title="Ask a question" label="Your question about the agreement" button="Send my question" onClose={() => setAsking(false)} />
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); void act({ do: "sign", name, role }); }}>
          <Card title="Sign the agreement" text="Please read every section before you sign.">
            <div className={FIELDS}>
              <Field label="Your full name" required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              <Field label="Your role" required minLength={2} maxLength={120} placeholder="Owner" autoComplete="organization-title" value={role} onChange={(e) => setRole(e.target.value)} />
            </div>
            <Picks label="Your consent" hidden one>
              <Pick checked={terms} required onChange={setTerms}>I have read all {a.sections.length} sections and agree to them{view.business ? ` for ${view.business}` : ""}.</Pick>
              {q ? <Pick checked={money} required onChange={setMoney}>I pay {rupees(q.firstPaise)} before the work starts and {rupees(q.secondPaise)} after I have accepted the result.</Pick> : null}
            </Picks>
            <Problem text={problem} />
            <Actions busy={busy} icon={<PenLine className="h-4 w-4" aria-hidden />} main="Sign the agreement" second="Ask a question" onSecond={() => setAsking(true)} />
          </Card>
        </form>
      )}
    </>
  );
}

// ── Steps 4 and 8 ────────────────────────────────────────────────────────────

export function PaymentStep({ view, half }: { view: ProjectView; half: "first" | "second" }) {
  const { viewer } = useProject();
  const [asking, setAsking] = useState(false);
  const pay: Pay | null = view.payments[half];
  if (!pay) return null;
  const slug = half === "first" ? "advance-payment" : "final-payment";
  const credit = half === "first" ? view.payments.creditPaise : 0;
  const papers = [pay.invoicePath && <Out key="i" href={pay.invoicePath} icon={pdf}>Invoice</Out>, pay.receiptPath && <Out key="r" href={pay.receiptPath} icon={<Receipt className="h-4 w-4" aria-hidden />}>Receipt</Out>].filter(Boolean);
  return (
    <>
      <section className={`${CARD} text-center`}>
        <h2 className={HEAD}>{pay.paidAt ? "Paid" : "You pay now"}</h2>
        <p className={`mt-2 ${BIG}`}>{rupees(pay.paise)}</p>
        <Facts rows={[
          ["What it is for", half === "first" ? `The first half for “${view.title}”` : `The second half for “${view.title}”`],
          ...(credit > 0 ? ([["The first half", rupees(pay.paise + credit)], ["You have paid already with your enquiry", `${rupees(credit)} is taken off`]] as const) : []),
          ["The full price", view.quotation ? rupees(view.quotation.totalPaise) : null],
          ["Paid on", pay.paidAt ? dayText(pay.paidAt) : null],
        ]} />
        {pay.paidAt ? (papers.length ? <Row>{papers}</Row> : <Good>The invoice and the receipt come by email.</Good>) : (
          <>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {pay.payPath && viewer === "client" ? <a href={pay.payPath} className="lit-btn-pay w-full sm:order-2"><Lock className="h-4 w-4" aria-hidden /><span>{payLabel(pay.paise)}</span></a> : <button type="button" disabled className="lit-btn-pay w-full !cursor-default opacity-60 sm:order-2"><Lock className="h-4 w-4" aria-hidden /><span>{payLabel(pay.paise)}</span></button>}
              <button type="button" onClick={() => setAsking(!asking)} aria-expanded={asking} className="lit-btn-consult w-full sm:order-1"><MessageCircle className="h-4 w-4" aria-hidden />Ask a question</button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-600">{viewer !== "client" ? "Only the client can do this." : "UPI, card or net banking. We never see your card or UPI number. The invoice and the receipt come by email."}</p>
          </>
        )}
      </section>
      {asking && !pay.paidAt ? <WriteCard slug={slug} title="Ask a question" text="Do you want to pay by bank transfer? Tell us here." label="Your question" button="Send my question" onClose={() => setAsking(false)} /> : null}
    </>
  );
}
