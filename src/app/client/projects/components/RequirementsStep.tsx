"use client";

import { type FormEvent } from "react";
import { ChevronDown, Send } from "lucide-react";
import { BOX, FIELDS } from "@/components/glass/style";
import { EXTRAS, HAVE, KINDS, SERVICES, firstProblem, requirementsSchema, type ProjectKind, type Requirements } from "@/lib/projects/answers";
import { projectFilePath } from "@/lib/projects/steps";
import type { ProjectView } from "@/lib/projects/view";
import { includedIn, joinPoints, joinWhat, pointsOf, splitPoints, splitWhat } from "../logic";
import { MORE_DETAILS } from "../more-details";
import { Actions, Area, Card, Facts, Field, Files, Pick, Picks, Problem, asSent, useAct, useDraft, type Sent } from "./parts";

const DETAILS = MORE_DETAILS.flatMap((g) => [...g.points]);
const EVERY_POINT: ReadonlySet<string> = new Set([...DETAILS, ...(Object.keys(KINDS) as ProjectKind[]).flatMap((k) => pointsOf(k))]);
const toggle = <T,>(list: readonly T[], x: T): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
const labelOf = (slug: string) => [...Object.values(SERVICES).flat(), ...EXTRAS].find((s) => s.slug === slug)?.label ?? slug;

interface Form {
  kind: ProjectKind | ""; service: string; extras: string[]; enough: "yes" | "more"; need: string; business: string; customers: string;
  pages: string; ticked: string[]; own: string; website: string; examples: string; have: Requirements["have"]; languages: string; timeline: string; notes: string; files: Sent[];
}
function start(view: ProjectView): Form {
  const known: Partial<Requirements> = view.requirements ?? view.wish;
  const kind = known.kind ?? view.kind ?? "";
  const own = kind ? SERVICES[kind].map((s) => s.slug) : [];
  const service = known.services?.find((s) => own.includes(s)) ?? "";
  const what = splitWhat(known.what ?? ""), points = splitPoints(known.points ?? [], EVERY_POINT);
  return {
    kind, service, extras: (known.services ?? []).filter((s) => s !== service && EXTRAS.some((e) => e.slug === s)), enough: known.enough ?? "yes", ...what, ...points,
    website: known.website ?? "", examples: (known.examples ?? []).join("\n"), have: known.have ?? [], languages: known.languages ?? "", timeline: known.timeline ?? "", notes: known.notes ?? "", files: asSent(known.files),
  };
}

export function RequirementsForm({ view }: { view: ProjectView }) {
  const { value: f, set, restored, clear } = useDraft<Form>(`lit:project:${view.ref}:requirements`, start(view));
  const { busy, problem, setProblem, act } = useAct("requirements");
  const services = f.kind ? SERVICES[f.kind] : [];
  const included = includedIn(f.service), points = f.kind ? pointsOf(f.kind, f.service) : [];
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!f.kind) return;
    const lines = (t: string) => t.split("\n").map((l) => l.trim()).filter(Boolean);
    const checked = requirementsSchema.safeParse({
      kind: f.kind, services: [...(f.service ? [f.service] : []), ...f.extras.filter((x) => x !== f.service)], enough: f.enough, what: joinWhat(f), points: joinPoints(f.pages, f.ticked, f.own),
      website: f.website, examples: lines(f.examples), have: f.have, languages: f.languages, timeline: f.timeline, notes: f.notes, files: f.files.map((x) => x.name),
    });
    if (!checked.success) { setProblem(firstProblem(checked.error)); return; }
    if (await act({ do: "send", ...checked.data })) clear();
  };
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4 sm:space-y-5">
      {restored ? <p role="status" className="text-center text-sm text-slate-600">We kept what you wrote the last time in this browser.</p> : null}
      <Card title="What do you want?">
        <Picks label="What do you want?" hidden>
          {(Object.keys(KINDS) as ProjectKind[]).map((k) => <Pick key={k} kind="radio" name="kind" required checked={f.kind === k} onChange={() => set({ kind: k, service: SERVICES[k].length === 1 ? SERVICES[k][0].slug : "", enough: "yes", ticked: f.ticked.filter((t) => DETAILS.includes(t)) })}>{KINDS[k]}</Pick>)}
        </Picks>
        {services.length > 1 ? (
          <Picks label="Which one fits best?">
            {services.map((s) => <Pick key={s.slug} kind="radio" name="service" checked={f.service === s.slug} onChange={() => { const still = [...pointsOf(f.kind as ProjectKind, s.slug), ...DETAILS]; set({ service: s.slug, ticked: f.ticked.filter((t) => still.includes(t)) }); }}>{s.label}</Pick>)}
            <Pick kind="radio" name="service" checked={!f.service} onChange={() => set({ service: "", enough: "yes" })}>I am not sure, please help me</Pick>
          </Picks>
        ) : null}
        <Picks label="Do you want something more with it?">
          {EXTRAS.filter((x) => x.slug !== f.service).map((x) => <Pick key={x.slug} checked={f.extras.includes(x.slug)} onChange={() => set({ extras: toggle(f.extras, x.slug) })}>{x.label}</Pick>)}
        </Picks>
      </Card>

      <Card title="Your business">
        <div className="mt-5 grid gap-4">
          <Area label="What does your business do?" rows={2} maxLength={1000} value={f.business} onChange={(e) => set({ business: e.target.value })} />
          <Area label="Who are your customers?" rows={2} maxLength={1000} value={f.customers} onChange={(e) => set({ customers: e.target.value })} />
          <Area label="What do you need? One or two sentences are enough." required minLength={10} maxLength={1800} value={f.need} onChange={(e) => set({ need: e.target.value })} />
        </div>
      </Card>

      <Card title="What must it be able to do?">
        {included.length ? (
          <>
            <p className="mt-4 text-center text-xs font-semibold text-slate-700">Already included</p>
            <p className={`${BOX} mt-2 !h-auto`}>{included.join(", ")}</p>
            <Picks label="Is that enough for you?">
              <Pick kind="radio" name="enough" checked={f.enough === "yes"} onChange={() => set({ enough: "yes" })}>Yes, that is enough</Pick>
              <Pick kind="radio" name="enough" checked={f.enough === "more"} onChange={() => set({ enough: "more" })}>I need more than that</Pick>
            </Picks>
          </>
        ) : null}
        {points.length ? <Picks label={included.length ? "Tick what you need as well" : "Tick what you need"}>{points.map((p) => <Pick key={p} checked={f.ticked.includes(p)} onChange={(on) => set({ ticked: toggle(f.ticked, p), ...(on && f.service ? { enough: "more" as const } : {}) })}>{p}</Pick>)}</Picks> : null}
        <div className="mt-5 grid gap-4">
          <Field label="Which pages or screens?" value={f.pages} maxLength={280} placeholder="Home, About us, Contact" onChange={(e) => set({ pages: e.target.value })} />
          <Area label="Something else? Write one thing in each line." rows={3} value={f.own} onChange={(e) => set({ own: e.target.value })} />
        </div>
      </Card>

      <Card title="What you have already" text="Nothing yet? That is no problem. We help you with everything.">
        <Picks label="I have already">{(Object.keys(HAVE) as Array<keyof typeof HAVE>).map((h) => <Pick key={h} checked={f.have.includes(h)} onChange={() => set({ have: toggle(f.have, h) })}>{HAVE[h]}</Pick>)}</Picks>
        <div className={FIELDS}>
          <Field label="Your present website, if you have one" inputMode="url" placeholder="www.example.com" value={f.website} onChange={(e) => set({ website: e.target.value })} />
          <Field label="Which languages?" placeholder="English and Tamil" value={f.languages} onChange={(e) => set({ languages: e.target.value })} />
          <Field label="By when do you need it?" placeholder="In four weeks" value={f.timeline} onChange={(e) => set({ timeline: e.target.value })} />
        </div>
        <div className="mt-4"><Area label="Websites or apps that you like, one address in each line" rows={2} maxLength={1500} value={f.examples} onChange={(e) => set({ examples: e.target.value })} /></div>
        <Files label="Pictures, texts or a sketch" hint="JPG, PNG, PDF, ZIP, DOCX or MP4, up to 25 MB each" max={10} value={f.files} onChange={(files) => set({ files })} />
      </Card>

      <Card title="More details (optional)" text="Only for clients who want to tell us more. You can leave all of it out.">
        <div className="mt-5 grid gap-3">
          {MORE_DETAILS.map((g) => {
            const count = g.points.filter((p) => f.ticked.includes(p)).length;
            return (
              <details key={g.title} className="group rounded-2xl border border-white/80 bg-white/60">
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-2xl px-4 text-sm font-semibold text-[var(--lit-navy,#0B2545)] focus-visible:outline-2 focus-visible:outline-[#1565C0] [&::-webkit-details-marker]:hidden"><span className="flex-1">{g.title}</span>{count ? <span className="text-xs font-semibold text-[#1565C0]">{count} ticked</span> : null}<ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" aria-hidden /></summary>
                <div className="px-3 pb-3"><Picks label={g.title} hidden>{g.points.map((p) => <Pick key={p} checked={f.ticked.includes(p)} onChange={() => set({ ticked: toggle(f.ticked, p) })}>{p}</Pick>)}</Picks></div>
              </details>
            );
          })}
        </div>
      </Card>

      <Card title="Anything else?">
        <div className="mt-5"><Area label="Your notes for us. Please never write a password." rows={3} value={f.notes} onChange={(e) => set({ notes: e.target.value })} /></div>
        <Problem text={problem} />
        <Actions busy={busy} icon={<Send className="h-4 w-4" aria-hidden />} main="Send my requirements" />
      </Card>
    </form>
  );
}

export function RequirementsRead({ view }: { view: ProjectView }) {
  const r = view.requirements;
  if (!r) return null;
  const what = splitWhat(r.what);
  return (
    <Card title="What you told us">
      <Facts rows={[
        ["What you want", [KINDS[r.kind], ...r.services.map(labelOf)].join("\n")], ["What you need", what.need], ["Your business", what.business], ["Your customers", what.customers],
        ["What it must be able to do", r.points.join("\n")], ["What you have already", r.have.map((h) => HAVE[h]).join(", ")], ["Your present website", r.website], ["Languages", r.languages],
        ["Examples", r.examples.join("\n")], ["By when", r.timeline], ["Your notes", r.notes],
        ["Your files", r.files.length ? <span className="flex flex-wrap justify-center gap-x-4">{asSent(r.files).map((x) => <a key={x.name} href={projectFilePath(view.ref, x.name)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-[#1565C0] underline underline-offset-4">{x.label}</a>)}</span> : null],
      ]} />
    </Card>
  );
}
