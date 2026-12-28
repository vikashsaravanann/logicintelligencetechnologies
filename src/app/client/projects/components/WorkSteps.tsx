"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { Check, Circle, ExternalLink, LifeBuoy, Loader, ShieldCheck, Star } from "lucide-react";
import { Steps } from "@/components/glass/AccessParts";
import { BOX, CARD, HEAD, NUMBER } from "@/components/glass/style";
import { MAINTENANCE_TIERS, maintenancePrice, type MaintenanceTier } from "@/config/catalog";
import { COMPANY } from "@/config/company";
import { removeSteps } from "@/config/website-intake";
import type { ProgressRow, ProjectView } from "@/lib/projects/view";
import { dayText, rupees } from "../logic";
import { useProject } from "./ProjectFrame";
import { Actions, Boxes, Card, Facts, Field, Out, Pick, Picks, Problem, Row, TEXT, WriteCard, useAct, webLink } from "./parts";

const look = <ExternalLink className="h-4 w-4" aria-hidden />;

// ── Step 6 ───────────────────────────────────────────────────────────────────

/** How far we are, as one calm ring. */
function Ring({ percent }: { percent: number }) {
  const now = Math.min(100, Math.max(0, Math.round(percent))), round = 2 * Math.PI * 70;
  return (
    <div role="img" aria-label={`${now} percent are done`} className="relative mx-auto mt-4 h-44 w-44">
      <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="80" cy="80" r="70" fill="none" stroke="#1565C0" strokeOpacity="0.14" strokeWidth="12" />
        {now ? <circle cx="80" cy="80" r="70" fill="none" stroke="#1565C0" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(now / 100) * round} ${round}`} /> : null}
      </svg>
      <p aria-hidden className="absolute inset-0 flex items-center justify-center text-4xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)]">{now}%</p>
    </div>
  );
}
const GROUPS: ReadonlyArray<{ status: ProgressRow["status"]; title: string; icon: ReactNode }> = [
  { status: "now", title: "We are doing this now", icon: <Loader className="h-5 w-5 shrink-0 text-[#1565C0]" aria-hidden /> },
  { status: "done", title: "Done", icon: <Check className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden /> },
  { status: "later", title: "This comes later", icon: <Circle className="h-5 w-5 shrink-0 text-slate-400" aria-hidden /> },
];
export function DevelopmentStep({ view, read, team }: { view: ProjectView; read?: boolean; team?: ReactNode }) {
  const p = view.progress;
  return (
    <>
      <section className={`${CARD} text-center`}>
        <h2 className={HEAD}>How far we are</h2>
        <Ring percent={p.percent} />
        {p.note ? <p className={`mx-auto mt-4 max-w-xl whitespace-pre-line [overflow-wrap:anywhere] ${TEXT}`}>{p.note}</p> : null}
        {p.updatedAt ? <p className="mt-2 text-xs text-slate-600">Last news: {dayText(p.updatedAt)}</p> : null}
        {p.link ? <Row><Out href={webLink(p.link)} icon={look}>Look at the preview</Out></Row> : null}
      </section>
      {GROUPS.map((g) => {
        const rows = p.rows.filter((r) => r.status === g.status);
        return rows.length ? (
          <Card key={g.status} title={g.title}>
            <ul className="mt-3 divide-y divide-[#0B2545]/10">{rows.map((r) => <li key={r.title} className="flex gap-3 py-3.5">{g.icon}<div className="min-w-0 [overflow-wrap:anywhere]"><p className="text-[15px] font-semibold leading-snug text-[var(--lit-navy,#0B2545)]">{r.title}</p>{r.details ? <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{r.details}</p> : null}</div></li>)}</ul>
          </Card>
        ) : null;
      })}
      {p.pictures.length ? (
        <Card title="Pictures">
          <ul className="mt-4 grid grid-cols-2 gap-3">{p.pictures.map((src, i) => <li key={`${i}-${src}`}><a href={src} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-2xl border border-white/80 bg-white/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1565C0]">
            {/* eslint-disable-next-line @next/next/no-img-element -- a picture from our private folder, only for this client */}
            <img src={src} alt={`Picture ${i + 1} of your project`} loading="lazy" className="aspect-[4/3] w-full object-cover" /></a></li>)}</ul>
        </Card>
      ) : null}
      {team}
      {read ? null : <WriteCard slug="development" title="Write to us" text="You have a question, or something new came to your mind?" label="Your message" button="Send my message" />}
    </>
  );
}

// ── Step 7 ───────────────────────────────────────────────────────────────────

export function DeliveryStep({ view, read }: { view: ProjectView; read?: boolean }) {
  const { busy, problem, setProblem, act } = useAct("delivery");
  const [asking, setAsking] = useState(false);
  const [ticked, setTicked] = useState<string[]>([]);
  const [name, setName] = useState(view.contact.name);
  const d = view.delivery;
  if (!d) return null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (d.points.some((p) => !ticked.includes(p))) { setProblem("Please tick every point. Is one of them not right? Then press “Please change something”."); return; }
    void act({ do: "accept", name, checked: ticked });
  };
  return (
    <>
      <section className={`${CARD} text-center`}>
        <h2 className={HEAD}>{read ? "The result" : "It is ready for you"}</h2>
        <p className={`mx-auto mt-2 max-w-xl whitespace-pre-line [overflow-wrap:anywhere] ${TEXT}`}>{d.note || "Please open it on your phone and on your computer, and try everything."}</p>
        {d.link ? <Row><Out href={webLink(d.link)} icon={look}>Open the result</Out></Row> : null}
      </section>
      {read ? (d.accepted ? <Card title="Accepted"><Facts rows={[["By", d.accepted.name], ["On", dayText(d.accepted.at)]]} /></Card> : null) : asking ? (
        <WriteCard slug="delivery" act="change" title="What should we change?" text="Please tell us the page and what you want there. We change it and write to you when it is ready." label="Your wish" button="Send my wish" onClose={() => setAsking(false)} />
      ) : (
        <form onSubmit={submit}>
          <Card title="Is everything right?" text={d.points.length ? "Please tick every point that is as we agreed." : undefined}>
            {d.points.length ? <Picks label="The points of your quotation" hidden>{d.points.map((p) => <Pick key={p} checked={ticked.includes(p)} onChange={(on) => { setProblem(null); setTicked(on ? [...ticked, p] : ticked.filter((x) => x !== p)); }}>{p}</Pick>)}</Picks> : null}
            <div className="mt-5"><Field label="Your name" required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <Problem text={problem} />
            <Actions busy={busy} main="Everything is fine, I accept" second="Please change something" onSecond={() => setAsking(true)} />
          </Card>
        </form>
      )}
    </>
  );
}

// ── Step 9 ───────────────────────────────────────────────────────────────────

const TIERS: readonly MaintenanceTier[] = ["essential", "growth", "priority"];
export function HandoverStep({ view, read }: { view: ProjectView; read?: boolean }) {
  const { base, go } = useProject();
  const { busy, problem, act } = useAct("handover");
  const [removed, setRemoved] = useState(false);
  const h = view.handover, access = view.onboarding?.access;
  const away = access?.needed && !access.helper ? removeSteps(access, access.domain === "me") : [];
  const service = view.requirements?.services[0];
  return (
    <>
      {read ? null : (
        <form onSubmit={(e) => { e.preventDefault(); void act({ do: "confirm", accessRemoved: removed }); }} className="space-y-4 sm:space-y-5">
          <Belongs view={view} />
          {away.length ? (
            <Card title="Please take our access back" text="We do not need it any more. It takes one minute.">
              <Steps groups={away} />
              <Picks label="Access" hidden one><Pick checked={removed} onChange={setRemoved}>Done, the access is gone</Pick></Picks>
            </Card>
          ) : null}
          <Card title="Do you have everything?" text="Then the project is finished. You can read all steps at any time.">
            <Problem text={problem} />
            <Actions busy={busy} main="I have everything" second="Something is missing" onSecond={() => go("support")} />
          </Card>
        </form>
      )}
      {read ? <>{h?.confirmedAt ? <Card title="Your project is finished" text={`You confirmed on ${dayText(h.confirmedAt)} that you have everything. Thank you for your trust.`} /> : null}<Belongs view={view} /></> : null}
      {/* Only once the client has said he has everything. Asking before that would be asking too early. */}
      {h?.confirmedAt && COMPANY.googleReviewUrl ? (
        <section className={`${CARD} text-center`}>
          <h2 className={HEAD}>Would you tell others how it went?</h2>
          <p className={`mx-auto mt-1 max-w-xl ${TEXT}`}>A few words on Google help the next business find us. It takes one minute, and you can write whatever you really think.</p>
          <Row><a href={COMPANY.googleReviewUrl} target="_blank" rel="noopener noreferrer" className="lit-btn lit-btn-primary w-full justify-center"><Star className="h-4 w-4" aria-hidden />Write a review on Google</a></Row>
        </section>
      ) : null}
      <section className={`${CARD} text-center`}>
        <h2 className={HEAD}>We stay at your side</h2>
        <p className={`mx-auto mt-1 max-w-xl ${TEXT}`}>Something does not work, or you have a question? Open a ticket. With a care plan we look after everything every month.</p>
        <ul className="mt-4 grid auto-rows-fr gap-3 sm:grid-cols-3">
          {TIERS.map((t) => {
            const price = service ? maintenancePrice(service, t) : null;
            return <li key={t} className={BOX}><ShieldCheck className="h-5 w-5 shrink-0 text-[#1565C0]" aria-hidden /><strong className="text-[15px] text-[var(--lit-navy,#0B2545)]">{MAINTENANCE_TIERS[t].name}</strong>{price ? <span className="font-semibold">{rupees(price.totalPaise)} a month</span> : null}<span>{MAINTENANCE_TIERS[t].response}</span></li>;
          })}
        </ul>
        <Row>
          <Link href={`${base}/support`} prefetch={false} onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); go("support"); } }} className="lit-btn-consult w-full"><LifeBuoy className="h-4 w-4" aria-hidden />Open a ticket</Link>
          <Link href="/maintenance/plans" prefetch={false} className="lit-btn-consult w-full"><ShieldCheck className="h-4 w-4" aria-hidden />See the care plans</Link>
        </Row>
      </section>
    </>
  );
}
function Belongs({ view }: { view: ProjectView }) {
  const h = view.handover;
  if (!h) return null;
  return (
    <Card title="This belongs to you now">
      {h.note ? <p className={`mx-auto mt-2 max-w-xl whitespace-pre-line text-center [overflow-wrap:anywhere] ${TEXT}`}>{h.note}</p> : null}
      <Boxes>{h.rows.map((r, i) => <li key={r.title} className={BOX}><span aria-hidden className={NUMBER}>{i + 1}</span><strong className="max-w-full text-[15px] text-[var(--lit-navy,#0B2545)] [overflow-wrap:anywhere]">{r.title}</strong>{r.details ? <span className="max-w-full [overflow-wrap:anywhere]">{r.details}</span> : null}</li>)}</Boxes>
    </Card>
  );
}
