"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CheckCircle2, Clock, FileDown, LifeBuoy, Loader2, Lock, MessageCircle, Star } from "lucide-react";
import { isInAppBrowser, openCashfreeCheckout, preloadCashfree } from "@/lib/payments/client/cashfree-browser";
import { AccessCard, DecideCard, PermitCard, Questions, ReportCard, Rules, TakeBackCard, type RepairPage, type Setup } from "./RepairParts";
import { BOX, CARD, GLASS, HEAD, INPUT, NUMBER } from "@/components/glass/style";

type Details = Record<"name" | "email" | "phone" | "company" | "address" | "city" | "state" | "postalCode" | "gstin", string>;
export interface OrderPage {
  token: string; number: string; kind: "repair" | "meeting" | "payment" | "project"; title: string; state: { title: string; text: string; tone: "good" | "wait" } | null; steps: string[]; at: number;
  facts: Array<[string, string, string?]>; work: string; todo: string[]; duration: string | null; picture: string | null; price: string; howToPay: string;
  pay: { label: string; amount: string; what: string } | null; start: boolean; unopened: boolean; stars: { given: number | null; review: string | null } | null; details: Details; whatsapp: string; repair: RepairPage | null; today: string;
}
export function OrderView({ page: p }: { page: OrderPage }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"pay" | "start" | "problem" | "stars" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [ticket, setTicket] = useState<string | null>(null);
  const [stars, setStars] = useState(p.stars?.given ?? 0);
  const [thanked, setThanked] = useState(false);
  const [inApp, setInApp] = useState(false);
  const [shown, setShown] = useState(true);
  const [setup, setSetup] = useState<Setup>({ built: p.repair?.intake.built, host: p.repair?.intake.host, code: p.repair?.intake.code, domain: p.repair?.intake.domain });

  const send = async (body: Record<string, unknown>) => {
    const res = await fetch(`/api/order/${p.token}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string; ticket?: string; paymentSessionId?: string; mode?: "sandbox" | "production" } | null;
    if (!res || !json) throw new Error("There is no connection at the moment. Please try again.");
    if (!json.ok) throw new Error(json.error ?? "This did not work just now. Please try again.");
    return json;
  };
  useEffect(() => {
    if (p.unopened) void fetch(`/api/order/${p.token}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: "opened" }), keepalive: true }).catch(() => undefined);
    if (p.pay) void preloadCashfree();
    const t = setTimeout(() => setInApp(isInAppBrowser()), 0);
    return () => clearTimeout(t);
  }, [p.pay, p.token, p.unopened]);
  // A payment that is opened moves this tab to the bank. When the customer comes back with "back", the button works again.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (e.persisted) { setBusy(null); router.refresh(); } };
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, [router]);

  const again = () => { router.refresh(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget), text = (k: string) => String(f.get(k) ?? "").trim(), details = Object.fromEntries(Object.keys(p.details).map((k) => [k, text(k)]));
    setBusy(p.pay ? "pay" : "start"); setProblem(null);
    try {
      const r = await send({ do: p.pay ? "pay" : "start", details, ...(p.repair?.ask ? { setup: { ...setup, needBy: text("needBy"), approver: text("approver") }, consent: p.repair.consented || f.get("consent") === "on" } : {}) });
      if (!p.pay) { again(); setBusy(null); return; }
      const failed = await openCashfreeCheckout(r.paymentSessionId!, r.mode!);
      if (failed) throw new Error(failed);
    } catch (x) {
      setProblem(x instanceof Error ? x.message : "This did not work just now. Please try again.");
      setBusy(null);
    }
  };
  const report = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = String(new FormData(e.currentTarget).get("text") ?? "").trim();
    setBusy("problem"); setProblem(null);
    try { setTicket((await send({ do: "problem", text })).ticket ?? "sent"); setAsking(false); } catch (x) { setProblem(x instanceof Error ? x.message : "Please try again."); }
    setBusy(null);
  };
  const rate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!stars) return;
    const text = String(new FormData(e.currentTarget).get("words") ?? "").trim();
    setBusy("stars"); setProblem(null);
    try { await send({ do: "stars", stars, text }); setThanked(true); } catch (x) { setProblem(x instanceof Error ? x.message : "Please try again."); }
    setBusy(null);
  };
  const field = (name: keyof Details, label: string, o: { type?: string; required?: boolean; auto?: string; mode?: "tel" | "numeric" | "email"; wide?: boolean; min?: number } = {}) => (
    <label className={`block text-center text-xs font-semibold text-slate-700 ${o.wide ? "sm:col-span-2" : ""}`}>{label}
      <input name={name} type={o.type ?? "text"} defaultValue={p.details[name]} required={o.required} minLength={o.min} maxLength={name === "address" ? 300 : 160} autoComplete={o.auto} inputMode={o.mode} className={INPUT} />
    </label>
  );
  const facts: OrderPage["facts"] = [...p.facts, ...(p.duration ? ([["How long it takes", p.duration, p.repair ? "The time starts when we have access to your website." : undefined]] as OrderPage["facts"]) : [])];

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#EEF4FB] px-4 pb-12 pt-8 sm:pt-12 2xl:text-lg print:bg-white print:pt-4">
      <div aria-hidden className="pointer-events-none absolute inset-0 print:hidden"><div className="absolute -left-32 -top-24 h-96 w-96 rounded-full bg-[#8EC5FF]/45 blur-3xl" /><div className="absolute -right-32 top-1/3 h-[28rem] w-[28rem] rounded-full bg-[#C4B5FD]/40 blur-3xl" /><div className="absolute -bottom-32 left-1/4 h-96 w-96 rounded-full bg-[#A7F3D0]/35 blur-3xl" /></div>
      <div className="relative mx-auto max-w-3xl space-y-4 sm:space-y-5 2xl:max-w-4xl">
        <header className="flex flex-col items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- the round company logo, the same file as in our documents */}
          <img src="/images/logos/circular/lit-company-uploaded.png" alt="Logic Intelligence Technologies" width={64} height={64} className="h-16 w-16 rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-white object-cover" />
          <p className="mt-3 text-sm font-semibold text-[#1565C0]">{p.kind === "repair" ? "Quotation" : p.kind === "meeting" ? "Meeting" : "Payment"} {p.number}</p>
          <h1 className="mt-1 text-balance text-2xl font-bold leading-tight text-[var(--lit-navy,#0B2545)] sm:text-[32px]">{p.title}</h1>
        </header>

        {p.state ? (
          <section role="status" className={`rounded-3xl border p-5 text-center sm:p-6 ${p.state.tone === "good" ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-amber-200 bg-amber-50 text-amber-950"}`}>
            <p className="flex items-center justify-center gap-2 text-base font-bold sm:text-lg">{p.state.tone === "good" ? <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden /> : <Clock className="h-5 w-5 shrink-0" aria-hidden />}{p.state.title}</p>
            <p className="mx-auto mt-1 max-w-xl text-sm leading-relaxed">{p.state.text}</p>
          </section>
        ) : null}

        {p.steps.length ? (
          <ol className="grid auto-rows-fr grid-cols-4 gap-2 sm:gap-3 print:hidden" aria-label="Where your order stands">
            {p.steps.map((s, i) => {
              const done = i + 1 < p.at || p.at === 4, now = i + 1 === p.at && p.at !== 4;
              return (
                <li key={s} aria-current={now ? "step" : undefined} className={`flex h-full min-h-[92px] flex-col items-center justify-center gap-2 rounded-2xl px-1 py-3 text-center sm:min-h-[104px] ${GLASS} ${now ? "ring-2 ring-[#1565C0]" : ""}`}>
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${done ? "bg-emerald-600 text-white" : now ? "bg-[#1565C0] text-white" : "border border-slate-300 bg-white/80 text-slate-500"}`}>{done ? <Check className="h-4 w-4" aria-hidden /> : i + 1}</span>
                  <span className={`text-xs leading-tight sm:text-sm ${now ? "font-bold text-[var(--lit-navy,#0B2545)]" : "font-medium text-slate-600"}`}>{s}</span>
                </li>
              );
            })}
          </ol>
        ) : null}

        {p.repair?.decide ? <DecideCard page={p.repair.decide} send={send} done={again} /> : null}
        {p.repair?.access ? <AccessCard page={p.repair} send={send} done={again} /> : null}
        {p.repair?.permit ? <PermitCard send={send} done={again} /> : null}
        {p.repair?.report ? <ReportCard page={p.repair.report} /> : null}
        {p.repair?.takeBack ? <TakeBackCard page={p.repair} send={send} done={again} /> : null}

        <div className={`grid gap-4 sm:gap-5 ${p.picture && shown ? "sm:grid-cols-2" : ""}`}>
          <section className={`${CARD} flex flex-col justify-center`}>
            <h2 className={HEAD}>{p.kind === "meeting" ? "Your meeting" : p.kind === "payment" ? "What you pay for" : "Your website"}</h2>
            <dl className="mt-3 divide-y divide-[#0B2545]/10 text-center">
              {facts.map(([k, v, more]) => <div key={k} className="py-3.5"><dt className="text-xs text-slate-500">{k}</dt><dd className="mt-0.5 break-words text-[15px] font-semibold text-[var(--lit-navy,#0B2545)]">{v}</dd>{more ? <dd className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-slate-600">{more}</dd> : null}</div>)}
            </dl>
          </section>
          {p.picture && shown ? (
            <section className={`${CARD} flex flex-col items-center`}>
              <h2 className={HEAD}>Your website on a phone</h2>
              {/* eslint-disable-next-line @next/next/no-img-element -- the marked picture from our storage */}
              <img src={p.picture} onError={() => setShown(false)} alt="Your website on a phone. The place that needs repair is marked in red." className="mt-4 max-h-[520px] w-auto max-w-full rounded-2xl border border-[var(--lit-border-light,#DFE7EF)]" />
              <p className="mt-3 text-center text-xs text-slate-500">The place is marked in red.</p>
            </section>
          ) : null}
        </div>

        <section className={`${CARD} text-center`}>
          <h2 className={HEAD}>{p.kind === "meeting" ? "What you get" : "What we do for you"}</h2>
          <p className="mx-auto mt-2 max-w-xl text-[15px] font-medium leading-relaxed text-[var(--lit-navy,#0B2545)]">{p.work}</p>
          {p.todo.length ? (
            <ol className={`mt-5 grid auto-rows-fr gap-3 ${p.todo.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
              {p.todo.map((t, i) => <li key={t} className={BOX}><span aria-hidden className={NUMBER}>{i + 1}</span>{t}</li>)}
            </ol>
          ) : null}
        </section>

        {p.price ? (
          <section className={`${CARD} text-center`}>
            <h2 className={HEAD}>Price</h2>
            <p className="mt-2 text-4xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)]">{p.price}</p>
            {p.howToPay ? <p className="mx-auto mt-2 max-w-lg text-[15px] leading-relaxed text-slate-700">{p.howToPay}</p> : null}
            <p className="mt-1 text-xs text-slate-500">This is the full price. Nothing is added later.</p>
          </section>
        ) : null}

        {p.pay || p.start ? (
          <form onSubmit={(e) => void submit(e)} className="space-y-4 sm:space-y-5">
            {p.repair?.ask ? <><Questions page={p.repair} value={setup} onChange={setSetup} today={p.today} /><Rules consented={p.repair.consented} /></> : null}
            <div className={`${CARD} print:hidden`}>
            <h2 className={HEAD}>Your details</h2>
            <p className="mt-1 text-center text-sm text-slate-600">Please check them. They stand on your invoice.</p>
            <fieldset disabled={!!busy} className="mt-5 grid gap-4 sm:grid-cols-2">
              {field("name", "Your name", { required: true, auto: "name", min: 2 })}
              {field("company", "Business", { auto: "organization" })}
              {field("email", "Email, the invoice goes there", { required: true, type: "email", auto: "email", mode: "email" })}
              {field("phone", "Phone", { required: true, type: "tel", auto: "tel", mode: "tel", min: 10 })}
              <details className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white/50 px-3.5 py-3 sm:col-span-2" open={!!p.details.address}>
                <summary className="cursor-pointer text-center text-sm font-semibold text-[var(--lit-navy,#0B2545)]">Address and GSTIN for the invoice (if you need them)</summary>
                <div className="grid gap-4 pb-1 pt-4 sm:grid-cols-2">
                  {field("address", "Address", { auto: "street-address", wide: true })}{field("city", "City", { auto: "address-level2" })}{field("state", "State", { auto: "address-level1" })}{field("postalCode", "PIN code", { auto: "postal-code", mode: "numeric" })}{field("gstin", "GSTIN")}
                </div>
              </details>
            </fieldset>
            {p.pay ? <p className="mt-6 rounded-2xl border border-white/80 bg-white/60 px-4 py-3.5 text-center text-[15px] text-slate-700">{p.pay.what}<strong className="mt-0.5 block text-2xl text-[var(--lit-navy,#0B2545)]">{p.pay.amount}</strong></p> : null}
            {problem ? <p role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-800">{problem}</p> : null}
            <button type="submit" disabled={!!busy} className="lit-btn-pay mt-4 w-full justify-center disabled:opacity-60">
              {busy === "pay" || busy === "start" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : p.pay ? <Lock className="h-4 w-4" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
              <span>{busy === "pay" ? "Opening the secure payment" : p.pay ? p.pay.label : "Yes, please start"}</span>
            </button>
            <p className="mt-3 text-center text-xs leading-relaxed text-slate-500">{p.pay ? "UPI, card or net banking. We never see your card or UPI number. The invoice and the receipt come by email." : "You pay nothing now. In the next step you let us into your website, without a password."}</p>
            {p.pay && inApp ? <p className="mt-2 text-center text-xs leading-relaxed text-slate-500">Does your UPI app not open? Tap the three dots at the top and choose “Open in browser”.</p> : null}
            </div>
          </form>
        ) : null}

        {p.stars && !p.stars.given && !thanked ? (
          <form onSubmit={(e) => void rate(e)} className={`${CARD} text-center print:hidden`}>
            <h2 className={HEAD}>How was our work?</h2>
            <div role="radiogroup" aria-label="Stars" className="mt-3 flex justify-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} of 5 stars`} onClick={() => setStars(n)} className="rounded-xl p-1.5"><Star className={`h-9 w-9 ${n <= stars ? "fill-amber-400 text-amber-500" : "text-slate-300"}`} aria-hidden /></button>)}
            </div>
            <textarea name="words" rows={3} maxLength={2000} placeholder="A few words, if you like" aria-label="A few words" className={`${INPUT} h-auto py-3`} />
            <button type="submit" disabled={!stars || !!busy} className="lit-btn lit-btn-primary mt-4 justify-center disabled:opacity-50">{busy === "stars" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}Send my stars</button>
          </form>
        ) : p.stars && (thanked || p.stars.given) ? <div className="text-center"><p className="text-sm font-semibold text-[var(--lit-navy,#0B2545)]">Thank you for your stars.</p>{stars >= 4 && p.stars.review ? <a href={p.stars.review} target="_blank" rel="noopener noreferrer" className="lit-btn lit-btn-primary mt-3 justify-center">Write a review on Google</a> : null}</div> : null}

        <section className="text-center print:hidden">
          {ticket ? <p role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">Thank you, your ticket is <strong>{ticket}</strong>. Vikash has it already and answers you within 24 hours.</p> : null}
          {asking ? (
            <form onSubmit={(e) => void report(e)} className={`${CARD} text-left`}>
              <label className="block text-center text-base font-bold text-[var(--lit-navy,#0B2545)]">What is the problem?<textarea name="text" required minLength={5} maxLength={3000} rows={4} autoFocus className={`${INPUT} h-auto py-3 font-normal`} /></label>
              {problem && !p.pay && !p.start ? <p role="alert" className="mt-3 text-center text-sm text-red-700">{problem}</p> : null}
              <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row"><button type="submit" disabled={!!busy} className="lit-btn lit-btn-primary justify-center">{busy === "problem" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}Send</button><button type="button" onClick={() => setAsking(false)} className="lit-btn lit-btn-secondary justify-center">Close</button></div>
            </form>
          ) : (
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              <button type="button" onClick={() => { setAsking(true); setTicket(null); }} className="lit-btn lit-btn-secondary w-full justify-center"><LifeBuoy className="h-4 w-4" aria-hidden />Problem?</button>
              <a href={p.whatsapp} target="_blank" rel="noopener noreferrer" className="lit-btn lit-btn-secondary w-full justify-center"><MessageCircle className="h-4 w-4" aria-hidden />Ask on WhatsApp</a>
              {p.kind === "repair" ? <a href={`/api/order/${p.token}/pdf`} target="_blank" rel="noopener noreferrer" className="lit-btn lit-btn-secondary w-full justify-center"><FileDown className="h-4 w-4" aria-hidden />Quotation as PDF</a> : <button type="button" onClick={() => window.print()} className="lit-btn lit-btn-secondary w-full justify-center"><FileDown className="h-4 w-4" aria-hidden />Save as PDF</button>}
            </div>
          )}
        </section>
        <p className="text-center text-xs leading-relaxed text-slate-500">Vikash Saravanan, Founder and CEO<br />Logic&nbsp;Intelligence&nbsp;Technologies, Coimbatore</p>
        <nav aria-label="Rules" className="flex justify-center gap-5 text-xs text-slate-500 print:hidden"><Link href="/terms" prefetch={false} className="underline underline-offset-2">Terms</Link><Link href="/refund-policy" prefetch={false} className="underline underline-offset-2">Refunds</Link><Link href="/privacy" prefetch={false} className="underline underline-offset-2">Privacy</Link></nav>
      </div>
    </main>
  );
}
