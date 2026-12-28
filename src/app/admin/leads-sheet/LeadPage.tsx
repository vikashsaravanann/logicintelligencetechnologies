"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Archive, ArrowLeft, Check, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Copy, ExternalLink, Loader2, Mail, MessageCircle, Phone, Search, Send, Wrench } from "lucide-react";
import { COLUMNS, editText, parse } from "@/lib/leads-sheet/columns";
import { SIGN_OFF, STEP_NAME, callSentence, chatPatch, chatStep, draft, emailStep, nextStep, phoneDigits, showDay, type Lead } from "@/lib/leads-sheet/logic";
import { changePrice, paidOrder, stateText, type ServiceOrder } from "@/lib/orders/rules";
import { DeleteButton } from "../components/DeleteButton";
import { AdminPill, adminButton } from "../components/ui";
import { useChat, type OrderStore } from "./orders";
import type { LeadStore } from "./store";
import { RepairCard } from "./RepairCard";
import { Writer } from "./Writer";

interface Sent { id: string; step: 1 | 2 | 3 | 4; subject: string; status: string; created_at: string }
const INPUT = "h-10 w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] px-3 text-sm text-[var(--lit-navy,#0B2545)] outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/15";
const DAILY = COLUMNS.filter((c) => c.daily);
const BASE = ["name", "email", "phone", "whatsapp", "contact", "website", "town", "region", "trade", "fault", "seen", "price_now", "duration"];
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
const moment = (iso: string) => `${new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}, ${clock(iso)}`;
const MUTED = "text-[var(--lit-text-muted,#52677C)]", NAVY = "text-[var(--lit-navy,#0B2545)]", LINE = "border-[var(--lit-border-light,#DFE7EF)]";

/** `middle` only for two short cards next to each other; everything else starts below its title. */
function Card({ title, action, className = "", middle = false, children }: { title: string; action?: React.ReactNode; className?: string; middle?: boolean; children: React.ReactNode }) {
  return (
    <section className={`flex flex-col rounded-3xl border ${LINE} bg-[var(--lit-white,#FFFFFF)] p-5 ${className}`}>
      <h3 className={`text-center text-base font-bold ${NAVY}`}>{title}</h3>
      {action ? <div className="mt-2 flex justify-center">{action}</div> : null}
      <div className={`mt-3 flex flex-1 flex-col ${middle ? "justify-center" : ""} gap-3 text-center text-[15px] leading-relaxed ${NAVY}`}>{children}</div>
    </section>
  );
}
/** Something that goes to a customer needs two presses, so that nothing leaves by accident. */
function Twice({ label, sure, onGo, variant = "primary", icon }: { label: string; sure: string; onGo: () => Promise<void>; variant?: "primary" | "success"; icon: React.ReactNode }) {
  const [step, setStep] = useState<"idle" | "sure" | "busy">("idle");
  useEffect(() => {
    if (step !== "sure") return;
    const t = setTimeout(() => setStep("idle"), 6000);
    return () => clearTimeout(t);
  }, [step]);
  return <button type="button" disabled={step === "busy"} onClick={() => { if (step === "idle") setStep("sure"); else if (step === "sure") { setStep("busy"); void onGo().finally(() => setStep("idle")); } }} className={adminButton(step === "sure" ? "danger" : variant, "md")}>{step === "busy" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}{step === "sure" ? sure : label}</button>;
}

/**
 * Everything about one business on a page of its own: what is wrong, what to say, the quotation, the chat, and the
 * email to write at the bottom. "Previous" and "Next" follow the list from which the page was opened.
 */
export function LeadPage({ store, orderStore, id, queue, onGo, onClose, toLetter, say }: { store: LeadStore; orderStore: OrderStore; id: string; queue: string[]; onGo: (id: string) => void; onClose: () => void; toLetter: boolean; say: (t: string) => void }) {
  const { db, leads, today, save } = store;
  const lead = leads?.find((l) => l.id === id) ?? null;
  const [picture, setPicture] = useState<{ id: string; url: string } | null>(null);
  const [sent, setSent] = useState<{ id: string; rows: Sent[] }>({ id: "", rows: [] });
  const [tanglish, setTanglish] = useState(false);
  const [chatted, setChatted] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const scroll = useRef<HTMLDivElement>(null), letterBox = useRef<HTMLDivElement>(null), touch = useRef<{ x: number; y: number } | null>(null);
  const shot = lead?.shot ?? null, changed = lead?.updated_at, at = queue.indexOf(id);
  const previous = at > 0 ? queue[at - 1] : null, next = at >= 0 && at < queue.length - 1 ? queue[at + 1] : null;
  const mine = useMemo(() => orderStore.orders.filter((o) => o.lead_id === id), [id, orderStore.orders]);
  const lines = useChat(db, phoneDigits(lead?.whatsapp || lead?.phone));

  useEffect(() => {
    let stop = false;
    if (shot) void db.storage.from("lead-shots").createSignedUrl(shot, 3600).then(({ data }) => { if (!stop && data) setPicture({ id, url: data.signedUrl }); });
    return () => { stop = true; };
  }, [db, id, shot]);
  useEffect(() => {
    let stop = false;
    void db.from("outreach_lead_messages").select("id, step, subject, status, created_at").eq("lead_id", id).order("created_at", { ascending: false }).limit(20).then(({ data }) => { if (!stop) setSent({ id, rows: (data ?? []) as Sent[] }); });
    return () => { stop = true; };
  }, [db, id, changed]);
  // A new business starts at the top; the button "Write" goes straight to the letter.
  useEffect(() => {
    const t = setTimeout(() => { if (toLetter) letterBox.current?.scrollIntoView({ block: "start" }); else scroll.current?.scrollTo({ top: 0 }); scroll.current?.focus({ preventScroll: true }); }, toLetter ? 120 : 0);
    return () => clearTimeout(t);
  }, [id, toLetter]);
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && !!e.target.closest("input, textarea, select, [contenteditable]");
      if (e.key === "Escape" && !typing) { if (menu) setMenu(false); else onClose(); }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowLeft" && previous) onGo(previous);
      if (e.key === "ArrowRight" && next) onGo(next);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [menu, next, onClose, onGo, previous]);
  if (!lead) return null;

  const step = nextStep(lead, today), mail = emailStep(lead), india = lead.country === "IN", sentence = callSentence(lead, tanglish);
  const order = mine.find((o) => o.kind === "repair" && !["paid", "stopped"].includes(o.status)) ?? mine[0] ?? null;
  const d = draft(lead, mail ?? chatStep(lead) ?? 1, tanglish), letter = [...d.paragraphs, SIGN_OFF.join("\n")].join("\n\n");
  const copy = (text: string, what: string) => { void navigator.clipboard.writeText(text).then(() => say(`${what} copied.`), () => say("Copying is not allowed in this browser.")); };
  // The message opens in WhatsApp with one tap; the sheet writes down the day, so that the next step comes by itself.
  const chat = () => {
    const patch = chatPatch(lead, today);
    if (!patch) return;
    void save([{ id: lead.id, patch }]);
    setChatted(lead.id);
    say("Noted: message on WhatsApp today. Did you not send it? Press “Not sent”.");
  };
  const put = (key: string, text: string) => {
    const c = COLUMNS.find((x) => x.key === key);
    if (!c?.field || text === editText(lead, c)) return;
    const p = parse(c, text, today);
    if (p.ok) void save([{ id: lead.id, patch: { [c.field]: p.value } }]); else say(p.why);
  };
  const input = (key: string) => {
    const c = COLUMNS.find((x) => x.key === key)!, value = editText(lead, c), k = `${lead.id}-${key}-${value}`;
    return (
      <label key={key} className={`text-left ${c.kind === "long" ? "col-span-2" : ""}`}>
        <span className={`mb-1 block text-xs font-semibold ${NAVY}`}>{c.title}</span>
        {c.options ? <select value={value} onChange={(e) => put(key, e.target.value)} className={INPUT}><option value="">(empty)</option>{c.options.map((o) => <option key={o}>{o}</option>)}</select>
          : c.kind === "long" ? <textarea key={k} defaultValue={value} rows={3} onBlur={(e) => put(key, e.target.value)} className={`${INPUT} h-auto resize-y py-2`} />
            : <input key={k} type={c.kind === "date" ? "date" : "text"} inputMode={c.kind === "money" ? "decimal" : undefined} defaultValue={value} onBlur={(e) => put(key, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} className={INPUT} />}
      </label>
    );
  };
  const act = async (body: Parameters<OrderStore["act"]>[0], good: string) => {
    const r = await orderStore.act(body);
    say(r.ok ? `${good}${r.way && r.way !== "admin" ? ` It went out by ${r.way === "whatsapp" ? "WhatsApp" : r.way}.` : ""}` : r.error ?? "This did not work.");
    if (r.url && (!r.ok || r.way === "admin" || r.way === null)) copy(r.url, "The link was");
  };
  const link = (o: ServiceOrder) => `${window.location.origin}/order/${o.token}`;
  const facts = [["Ask for", lead.contact], ["Language", lead.language], ["Best time", india ? lead.best_time : null], ["Phone", lead.phone ? `${lead.phone}${lead.phone_source ? ` (${lead.phone_source})` : ""}` : null], ["Email", lead.email ? `${lead.email}${lead.email_source ? ` (${lead.email_source})` : ""}` : null], ["Way to reach them", lead.route], ["Book page", lead.page ? String(lead.page) : null]].filter((f): f is [string, string] => !!f[1]);

  const events = [
    ...(sent.id === lead.id ? sent.rows : []).map((m) => ({ at: m.created_at, text: `${STEP_NAME[m.step]} by email${m.status === "failed" ? ": not sent" : ""}: ${m.subject}` })),
    ...mine.flatMap((o) => ([[o.sent_at, `Quotation ${o.number} sent (${o.channel === "whatsapp" ? "WhatsApp" : o.channel})`], [o.opened_at, "They opened the page"], [o.accepted_at, "They said yes"], [o.first_paid_at, "First half paid"], [o.access_at, "We have access"], [o.change?.at ?? null, `New price asked: ${o.change ? changePrice(o.change) : ""}`], [o.change?.answered_at ?? null, `New price: they said ${o.change?.answer}`], [o.repaired_at, "Repaired"], [o.access_removed_at, "They took our access back"], [o.paid_at, "Everything paid"]] as Array<[string | null, string]>).filter((e): e is [string, string] => !!e[0]).map(([t, text]) => ({ at: t, text }))),
    ...lines.filter((m, i) => m.direction === "in" && (i === lines.length - 1 || lines[i + 1]?.direction === "out")).map((m) => ({ at: m.created_at, text: `WhatsApp: “${m.body.slice(0, 140)}”` })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 14);

  return (
    <div role="dialog" aria-modal="true" aria-label={lead.name} className="fixed inset-0 z-[60] flex flex-col bg-[var(--lit-cloud,#F1F5F9)]">
      <header className={`relative z-20 shrink-0 border-b ${LINE} bg-[var(--lit-white,#FFFFFF)] pt-[env(safe-area-inset-top)]`}>
        <div className="mx-auto grid h-16 max-w-[1240px] grid-cols-[88px_minmax(0,1fr)_88px] items-center gap-1 px-2 sm:grid-cols-[230px_minmax(0,1fr)_230px] sm:px-6">
          <button type="button" onClick={onClose} aria-label="Back to the list" className={adminButton("ghost", "md", "justify-self-start px-2.5")}><ArrowLeft className="h-5 w-5" aria-hidden /><span className="hidden sm:inline">Back to the list</span></button>
          <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label={`${lead.name}. Choose another business`} className="min-w-0 rounded-xl px-2 py-1 text-center hover:bg-[var(--lit-cloud,#F1F5F9)]">
            <span className="flex items-center justify-center gap-1"><strong className={`truncate text-base font-bold sm:text-lg ${NAVY}`}>{lead.name}</strong><ChevronDown className={`h-4 w-4 shrink-0 ${MUTED}`} aria-hidden /></span>
            <span className={`block truncate text-xs ${MUTED}`}>{[lead.town, at >= 0 ? `${at + 1} of ${queue.length}` : null].filter(Boolean).join(" · ")}</span>
          </button>
          <span className="flex justify-end gap-1">
            <button type="button" disabled={!previous} onClick={() => previous && onGo(previous)} aria-label="Previous business" title="Previous (arrow left)" className={adminButton("secondary", "md", "px-2.5 sm:px-3")}><ChevronLeft className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">Previous</span></button>
            <button type="button" disabled={!next} onClick={() => next && onGo(next)} aria-label="Next business" title="Next (arrow right)" className={adminButton("primary", "md", "px-2.5 sm:px-3")}><span className="hidden sm:inline">Next</span><ChevronRight className="h-4 w-4" aria-hidden /></button>
          </span>
        </div>
        {menu ? <Chooser leads={leads ?? []} queue={queue} id={id} onPick={(x) => { setMenu(false); onGo(x); }} onClose={() => setMenu(false)} /> : null}
      </header>

      <div ref={scroll} tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none"
        onTouchStart={(e) => { const t = e.target as HTMLElement; touch.current = t.closest("input, textarea, select, iframe") ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
        onTouchEnd={(e) => { const from = touch.current; touch.current = null; if (!from) return; const x = e.changedTouches[0].clientX - from.x, y = e.changedTouches[0].clientY - from.y; if (Math.abs(x) < 90 || Math.abs(x) < 2.5 * Math.abs(y)) return; const to = x < 0 ? next : previous; if (to) onGo(to); }}>
        <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-4 px-3 py-4 sm:px-6 sm:py-6 lg:grid-cols-2">
          <section className={`rounded-3xl border ${LINE} bg-[var(--lit-white,#FFFFFF)] p-5 text-center lg:col-span-2`}>
            <p className={`text-xs font-semibold ${MUTED}`}>Next step</p>
            <p className={`mt-1 flex flex-wrap items-center justify-center gap-2 text-xl font-bold ${NAVY}`}>{order && ["ask", "held", "accepted", "repaired"].includes(order.status) ? stateText(order, clock) : step.text}{step.due && !order ? <AdminPill tone={step.due < today ? "red" : step.due === today ? "green" : "neutral"}>{showDay(step.due)}</AdminPill> : null}</p>
            <p className={`mt-1 text-[13px] ${MUTED}`}>{[lead.trade, lead.town, lead.region].filter(Boolean).join(" · ")}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {mail ? <button type="button" onClick={() => letterBox.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className={adminButton("primary")}><Mail className="h-4 w-4" aria-hidden />{STEP_NAME[mail]}</button> : null}
              {lead.phone && india ? <a href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`} className={adminButton("secondary")}><Phone className="h-4 w-4" aria-hidden />Call</a> : null}
              {lead.whatsapp ? <a href={`https://wa.me/${phoneDigits(lead.whatsapp)}?text=${encodeURIComponent(letter)}`} target="_blank" rel="noopener noreferrer" onClick={chat} className={adminButton("secondary")}><MessageCircle className="h-4 w-4" aria-hidden />WhatsApp</a> : null}
              {chatted === lead.id ? <button type="button" onClick={() => { store.undo(); setChatted(null); say("The note was taken back."); }} className={adminButton("ghost")}>Not sent</button> : null}
              {lead.url || lead.website ? <a href={lead.url ?? `https://${lead.website}`} target="_blank" rel="noopener noreferrer nofollow" className={adminButton("secondary")}><ExternalLink className="h-4 w-4" aria-hidden />Website</a> : null}
              <button type="button" onClick={() => copy(`${d.subject}\n\n${letter}`, "The message was")} className={adminButton("secondary")}><Copy className="h-4 w-4" aria-hidden />Copy message</button>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => { void save([{ id: lead.id, patch: { looked_on: today, still_there: true } }]); say("Noted: the fault is still there."); }} className={adminButton("success", "sm")}><Check className="h-3.5 w-3.5" aria-hidden />Looked today: still there</button>
              <button type="button" onClick={() => { void save([{ id: lead.id, patch: { looked_on: today, still_there: false } }]); say("Noted: no message for this business."); }} className={adminButton("secondary", "sm")}>The fault is gone</button>
            </div>
          </section>

          <Card title="What is wrong" middle className="order-2 lg:order-none">
            <p className="text-lg font-bold">{lead.fault ?? "Nothing is written down yet."}</p>
            {lead.seen ? <p>{lead.seen}</p> : null}
            {lead.effect ? <p className={MUTED}>{lead.effect}</p> : null}
            {lead.see_it ? <p className="text-[13px]"><strong>See it yourself:</strong> {lead.see_it}</p> : null}
            {lead.recheck_on ? <p className="text-[13px]"><strong>Automatic check, {showDay(lead.recheck_on)}:</strong> {lead.recheck}{lead.recheck_note ? `. ${lead.recheck_note}` : ""}</p> : null}
          </Card>
          {shot ? (
            <Card title="The picture" className="order-3 lg:order-none">
              {picture?.id === lead.id ? (
                // eslint-disable-next-line @next/next/no-img-element -- a private picture behind a short-lived link
                <img src={picture.url} alt={`${lead.name} on a phone, the place is marked in red`} className={`mx-auto max-h-[440px] w-auto max-w-full rounded-2xl border ${LINE}`} />
              ) : <Loader2 className={`mx-auto h-5 w-5 animate-spin ${MUTED}`} aria-label="Loading the picture" />}
            </Card>
          ) : null}
          <Card title={india ? "Say this on the phone" : "How to contact them"} middle className="order-1 lg:order-none" action={india && lead.say_tanglish ? <button type="button" aria-pressed={tanglish} onClick={() => setTanglish(!tanglish)} className={adminButton(tanglish ? "info" : "secondary", "sm")}>{tanglish ? "Tanglish" : "English"}: change</button> : null}>
            {india ? <p className="text-balance text-lg leading-relaxed">{sentence ? `“${sentence}”` : "Greet them, say who you are, and tell them what you saw on their website."}</p> : <p>Write first, do not call first. In this country a first call is not usual, and in some places not allowed.</p>}
          </Card>
          <Card title="Price and quotation" className="order-4 lg:order-none">
            <p><strong className="text-2xl">{lead.price_now ?? "No price yet"}</strong>{lead.duration ? <span className={MUTED}>{`, about ${lead.duration}`}</span> : null}</p>
            {lead.work_now ? <p>{lead.work_now}</p> : null}
            {lead.price_all && lead.work_all ? <p className={`text-[13px] ${MUTED}`}>Everything together: {lead.price_all}. {lead.work_all}.</p> : null}
            {order ? <p className="flex flex-wrap items-center justify-center gap-2"><AdminPill tone={order.status === "ask" ? "red" : order.status === "paid" ? "green" : "blue"}>{order.number}</AdminPill><strong>{stateText(order, clock)}</strong></p> : null}
            {order?.status === "ask" && order.why ? <p className={`whitespace-pre-line text-[13px] ${MUTED}`}>{order.why}</p> : null}
            <div className="flex flex-wrap justify-center gap-2">
              {order && ["held", "ask"].includes(order.status) ? <><Twice key={`s${order.id}`} label="Send now" sure="Press again to send" icon={<Send className="h-4 w-4" aria-hidden />} onGo={() => act({ do: "send", id: order.id }, "The quotation was sent.")} /><button type="button" onClick={() => void act({ do: "stop", id: order.id }, "Stopped. Nothing goes out.")} className={adminButton("danger")}>Stop</button></> : null}
              {!order || order.status === "stopped" || order.status === "paid" ? (lead.price_now && lead.work_now ? <Twice key={`q${lead.id}`} label="Send the quotation" sure="Press again to send" icon={<Send className="h-4 w-4" aria-hidden />} onGo={() => act({ do: "quote", leadId: lead.id }, "The quotation was sent.")} /> : null) : null}
              {order && !["held", "ask", "stopped"].includes(order.status) ? <button type="button" onClick={() => copy(link(order), "The link was")} className={adminButton("secondary")}><Copy className="h-4 w-4" aria-hidden />Copy the link</button> : null}
              {order && !(paidOrder(order) && order.status === "stopped") ? <DeleteButton kind="order" id={order.id} name={order.number} keep={paidOrder(order)} /> : null}
            </div>
          </Card>
          {lead.intake || (order?.kind === "repair" && ["sent", "accepted", "repaired"].includes(order.status)) ? <Card title="The repair" className="order-4 lg:order-none lg:col-span-2"><RepairCard key={`fix-${lead.id}-${order?.id}-${order?.status}`} db={db} lead={lead} order={order} act={orderStore.act} say={say} /></Card> : null}
          <Card title="Whom to ask for" className="order-5 lg:order-none">
            {lead.story ? <p>{lead.story}</p> : null}
            <dl className="text-sm">{facts.map(([k, v]) => <div key={k} className={`grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 border-t py-2 ${LINE}`}><dt className={`text-right ${MUTED}`}>{k}</dt><dd className="min-w-0 break-words text-left font-medium">{v}</dd></div>)}</dl>
          </Card>
          <Card title="Follow-up" className="order-6 lg:order-none"><div className="grid grid-cols-2 gap-3">{DAILY.map((c) => input(c.key))}</div></Card>
          <ChatCard key={`chat-${lead.id}`} lead={lead} lines={lines} say={say} className="order-7 lg:order-none" />
          <Card title="Everything so far" className={`order-8 lg:order-none ${shot ? "" : "lg:col-span-2"}`}>
            {events.length ? <ol className="space-y-2.5 text-left text-sm">{events.map((e, i) => <li key={i} className="grid grid-cols-[96px_minmax(0,1fr)] gap-3"><time className={MUTED}>{moment(e.at)}</time><span className="min-w-0 break-words">{e.text}</span></li>)}</ol> : <p className={MUTED}>Nothing has happened yet. Letters, messages, the quotation and payments appear here.</p>}
          </Card>
          <div ref={letterBox} className="order-9 scroll-mt-4 lg:order-none lg:col-span-2"><Writer store={store} ids={[lead.id]} embedded onClose={onClose} say={say} /></div>
          <details className={`order-10 rounded-3xl border ${LINE} bg-[var(--lit-white,#FFFFFF)] p-5 lg:order-none lg:col-span-2`}>
            <summary className={`cursor-pointer text-center text-base font-bold ${NAVY}`}>Change the details</summary>
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">{BASE.map(input)}</div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2"><button type="button" onClick={() => { void save([{ id: lead.id, patch: { archived: !lead.archived } }]); say(lead.archived ? "The business is back in the sheet." : "The business was put aside. You find it under “Put aside”."); if (!lead.archived) onClose(); }} className={adminButton("ghost")}><Archive className="h-4 w-4" aria-hidden />{lead.archived ? "Take back" : "Put aside"}</button>{lead.paid_paise || mine.some(paidOrder) ? (lead.archived ? null : <DeleteButton kind="lead" id={lead.id} name={lead.name} keep="paid" onDone={onClose} />) : <DeleteButton kind="lead" id={lead.id} name={lead.name} onDone={onClose} />}</div>
          </details>
        </div>
      </div>
    </div>
  );
}

/** The list behind the name in the header: type a few letters, tap a business. */
function Chooser({ leads, queue, id, onPick, onClose }: { leads: Lead[]; queue: string[]; id: string; onPick: (id: string) => void; onClose: () => void }) {
  const [find, setFind] = useState("");
  const rows = useMemo(() => {
    const words = find.trim().toLowerCase().split(/\s+/).filter(Boolean), by = new Map(leads.map((l) => [l.id, l]));
    const list = words.length ? leads.filter((l) => { const t = `${l.no} ${l.name} ${l.town} ${l.website} ${l.phone}`.toLowerCase(); return words.every((w) => t.includes(w)); }) : queue.map((x) => by.get(x)).filter((l): l is Lead => !!l);
    const at = words.length ? 0 : Math.max(0, list.findIndex((l) => l.id === id) - 3);
    return list.slice(at, at + 40);
  }, [find, id, leads, queue]);
  return (
    <>
      <button type="button" aria-label="Close the list" onClick={onClose} className="fixed inset-0 top-16 z-10 cursor-default bg-[#0B2545]/20" />
      <div className={`absolute left-1/2 top-full z-20 mt-1 w-[min(94vw,520px)] -translate-x-1/2 overflow-hidden rounded-2xl border ${LINE} bg-[var(--lit-white,#FFFFFF)] shadow-2xl`}>
        <label className="relative block p-2"><Search className={`pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 ${MUTED}`} aria-hidden /><input autoFocus value={find} onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") onClose(); if (e.key === "Enter" && rows[0]) onPick(rows[0].id); }} placeholder="Search in all businesses" aria-label="Search in all businesses" className={`${INPUT} pl-9`} /></label>
        <ul className="max-h-[50vh] overflow-y-auto pb-2">
          {rows.map((l) => <li key={l.id}><button type="button" onClick={() => onPick(l.id)} aria-current={l.id === id || undefined} className={`flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left text-sm hover:bg-[var(--lit-cloud,#F1F5F9)] ${l.id === id ? "bg-[#EFF6FF]" : ""}`}><span className={`min-w-0 truncate font-semibold ${NAVY}`}>{l.name}</span><span className={`shrink-0 text-xs ${MUTED}`}>{l.town}</span></button></li>)}
          {rows.length ? null : <li className={`px-4 py-6 text-center text-sm ${MUTED}`}>No business has this name.</li>}
        </ul>
      </div>
    </>
  );
}

const TICK: Record<string, React.ReactNode> = {
  sent: <Check className="h-3.5 w-3.5" aria-label="sent" />, delivered: <CheckCheck className="h-3.5 w-3.5" aria-label="delivered" />,
  read: <CheckCheck className="h-3.5 w-3.5 text-[#1565C0]" aria-label="read" />, failed: <CircleAlert className="h-3.5 w-3.5 text-red-600" aria-label="not delivered" />,
};
/** The chat on the company number, with a box for the founder's own answer. */
function ChatCard({ lead, lines, say, className }: { lead: Lead; lines: ReturnType<typeof useChat>; say: (t: string) => void; className: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [now] = useState(() => Date.now());
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { const box = end.current; if (box) box.scrollTop = box.scrollHeight; }, [lines]);
  const last = [...lines].reverse().find((m) => m.direction === "in"), open = !!last && now - Date.parse(last.created_at) < 86_400_000;
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    const res = await fetch("/api/admin/leads-sheet/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ leadId: lead.id, text }) }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { ok: boolean; error?: string } | null;
    setBusy(false);
    if (json?.ok) { setText(""); say("Sent on WhatsApp."); } else say(json?.error ?? "There is no connection at the moment.");
  };
  return (
    <Card title="WhatsApp" className={className}>
      {lines.length ? (
        <div ref={end} className="max-h-[360px] space-y-2 overflow-y-auto pr-1 text-left text-sm">
          {lines.map((m) => <div key={m.id} className={`flex ${m.direction === "out" ? "justify-end" : ""}`}><div className={`max-w-[85%] rounded-2xl px-3.5 py-2 ${m.direction === "out" ? "bg-[#E3F2FD] text-[#0B2545]" : "bg-[var(--lit-cloud,#F1F5F9)] text-[var(--lit-navy,#0B2545)]"}`}><p className="whitespace-pre-wrap break-words">{m.body}</p><p className="mt-1 flex items-center justify-end gap-1 text-[11px] text-slate-500">{moment(m.created_at)}{m.direction === "out" ? TICK[m.status] ?? null : null}</p></div></div>)}
        </div>
      ) : <p className={MUTED}>{lead.whatsapp || lead.phone ? "No message yet. When they write to the company number, the chat appears here." : "This business has no phone number."}</p>}
      {open ? (
        <form onSubmit={(e) => void send(e)} className="flex items-end gap-2"><textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={3500} placeholder="Write an answer" aria-label="Write an answer on WhatsApp" className={`${INPUT} h-auto flex-1 resize-y py-2`} /><button type="submit" disabled={busy || !text.trim()} className={adminButton("primary")}>{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}Send</button></form>
      ) : lines.length ? <p className={`text-[13px] ${MUTED}`}>Their last message is older than 24 hours. WhatsApp allows your own words again as soon as they write. Until then use the button “WhatsApp” at the top, or the email below.</p> : null}
    </Card>
  );
}
