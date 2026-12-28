"use client";

import { useState, type FormEvent } from "react";
import { Rocket, Send } from "lucide-react";
import { CopyName, Setups, Steps } from "@/components/glass/AccessParts";
import { BOX, FIELDS, NUMBER } from "@/components/glass/style";
import { BUILT, CODE, ENV_RULE, HOST, INVITE_EMAIL, INVITE_GITHUB, accessSteps } from "@/config/website-intake";
import { REACH, TEXTS, firstProblem, onboardingSchema, type Onboarding } from "@/lib/projects/answers";
import type { ProjectView } from "@/lib/projects/view";
import { dayText } from "../logic";
import { Actions, Area, Boxes, Card, Facts, Field, Files, Notice, Pick, Picks, Problem, WriteCard, asSent, useAct, useDraft, type Sent } from "./parts";

type Access = Onboarding["access"];
interface Form { name: string; phone: string; email: string; reach: Onboarding["contact"]["reach"]; texts: Onboarding["texts"] | ""; material: string; files: Sent[]; access: Access; other: boolean; notes: string }
function start(view: ProjectView): Form {
  const o = view.onboarding, c = view.contact, r = view.requirements;
  return {
    name: o?.contact.name ?? c.name, phone: o?.contact.phone ?? c.phone ?? "", email: o?.contact.email ?? c.email, reach: o?.contact.reach ?? "whatsapp",
    texts: o?.texts ?? "", material: o?.material ?? "", files: asSent(o?.files), notes: o?.notes ?? "", other: Boolean(o?.access.helper),
    access: o?.access ?? { needed: Boolean(r?.website) || Boolean(r?.have.includes("hosting")), url: r?.website ?? "", invited: false, note: "" },
  };
}

export function OnboardingForm({ view }: { view: ProjectView }) {
  const { value: f, set, restored, clear } = useDraft<Form>(`lit:project:${view.ref}:onboarding`, start(view));
  const { busy, problem, setProblem, act } = useAct("onboarding");
  const a = f.access, setAccess = (part: Partial<Access>) => set({ access: { ...a, ...part } });
  const helper = a.helper ?? { name: "", contact: "" };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const checked = onboardingSchema.safeParse({
      contact: { name: f.name, phone: f.phone, email: f.email, reach: f.reach }, texts: f.texts, material: f.material, files: f.files.map((x) => x.name), notes: f.notes,
      access: a.needed ? { ...a, helper: f.other ? helper : undefined, invited: f.other ? false : a.invited } : { needed: false, url: "", invited: false, note: "" },
    });
    if (!checked.success) { setProblem(firstProblem(checked.error)); return; }
    if (await act({ do: "send", ...checked.data })) clear();
  };
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4 sm:space-y-5">
      {restored ? <p role="status" className="text-center text-sm text-slate-600">We kept what you wrote the last time in this browser.</p> : null}
      <Card title="Your contact person" text="Who answers our questions while we work?">
        <div className={FIELDS}>
          <Field label="Name" required minLength={2} maxLength={120} autoComplete="name" value={f.name} onChange={(e) => set({ name: e.target.value })} />
          <Field label="Email" type="email" required maxLength={254} autoComplete="email" value={f.email} onChange={(e) => set({ email: e.target.value })} />
          <Field label="Phone" type="tel" required={f.reach !== "email"} maxLength={30} autoComplete="tel" value={f.phone} onChange={(e) => set({ phone: e.target.value })} />
        </div>
        <fieldset className="mt-5 min-w-0"><legend className="mb-2 w-full text-center text-xs font-semibold text-slate-700">How do we reach this person best?</legend><div className="grid auto-rows-fr gap-3 sm:grid-cols-3">{(Object.keys(REACH) as Array<keyof typeof REACH>).map((r) => <Pick key={r} kind="radio" name="reach" checked={f.reach === r} onChange={() => set({ reach: r })}>{REACH[r]}</Pick>)}</div></fieldset>
      </Card>

      <Card title="Texts and pictures">
        <Picks label="Texts and pictures" hidden one>{(Object.keys(TEXTS) as Array<keyof typeof TEXTS>).map((t) => <Pick key={t} kind="radio" name="texts" required checked={f.texts === t} onChange={() => set({ texts: t })}>{TEXTS[t]}</Pick>)}</Picks>
        <Files label="Your files" hint="JPG, PNG, PDF, ZIP, DOCX or MP4, up to 25 MB each" max={20} value={f.files} onChange={(files) => set({ files })} />
        <div className="mt-5"><Area label="A link to your folder, or a short note (optional)" rows={3} value={f.material} onChange={(e) => set({ material: e.target.value })} /></div>
      </Card>

      <Card title="Access" text={<>You invite us, and you can take the access back at any time. <strong>Please never send a password.</strong></>}>
        <Picks label="Do you have a website or a hosting already?">
          <Pick kind="radio" name="needed" checked={!a.needed} onChange={() => setAccess({ needed: false })}>No, everything is new</Pick>
          <Pick kind="radio" name="needed" checked={a.needed} onChange={() => setAccess({ needed: true })}>Yes, we have one</Pick>
        </Picks>
        {a.needed ? (
          <>
            <div className={FIELDS}>
              <Field label="The address of your website" inputMode="url" placeholder="www.example.com" value={a.url} onChange={(e) => setAccess({ url: e.target.value })} />
              <Setups value={a} domain onChange={(v) => setAccess(v)} />
            </div>
            <Picks label="Who lets us in?">
              <Pick kind="radio" name="who" checked={!f.other} onChange={() => set({ other: false })}>I invite you myself</Pick>
              <Pick kind="radio" name="who" checked={f.other} onChange={() => set({ other: true })}>Somebody else looks after it</Pick>
            </Picks>
            {f.other ? (
              <div className={FIELDS}>
                <Field label="Name of the person or company" required minLength={2} maxLength={120} value={helper.name} onChange={(e) => setAccess({ helper: { ...helper, name: e.target.value } })} />
                <Field label="Phone number or email address" required minLength={6} maxLength={160} value={helper.contact} onChange={(e) => setAccess({ helper: { ...helper, contact: e.target.value } })} />
              </div>
            ) : (
              <>
                <Steps groups={accessSteps(a)} />
                <div className="mt-6 text-center"><p className="text-xs font-semibold text-slate-700">Tap to copy what you need for the invitation</p><div className="mt-2 flex flex-wrap justify-center gap-2"><CopyName text={INVITE_EMAIL} />{a.code === "github" ? <CopyName text={INVITE_GITHUB} /> : null}</div></div>
                <p className="mx-auto mt-4 max-w-xl text-center text-sm leading-relaxed text-slate-600">{ENV_RULE}</p>
                <Picks label="Invitation" hidden one><Pick checked={a.invited} onChange={(invited) => setAccess({ invited })}>I have invited you</Pick></Picks>
              </>
            )}
            <div className="mt-5"><Area label="A note about the access (optional)" rows={2} maxLength={1000} placeholder="No passwords, please" value={a.note} onChange={(e) => setAccess({ note: e.target.value })} /></div>
          </>
        ) : null}
      </Card>

      <Card title="Anything else?">
        <div className="mt-5"><Area label="Your notes for us (optional)" rows={3} value={f.notes} onChange={(e) => set({ notes: e.target.value })} /></div>
        <Problem text={problem} />
        <Actions busy={busy} icon={<Send className="h-4 w-4" aria-hidden />} main="Send" />
      </Card>
    </form>
  );
}

function Plan({ view }: { view: ProjectView }) {
  return (
    <Boxes>
      {view.plan.map((p, i) => <li key={`${i}-${p.title}`} className={BOX}><span aria-hidden className={NUMBER}>{i + 1}</span><strong className="max-w-full text-[15px] text-[var(--lit-navy,#0B2545)] [overflow-wrap:anywhere]">{p.title}</strong>{p.details ? <span className="max-w-full [overflow-wrap:anywhere]">{p.details}</span> : null}{p.until ? <span className="text-xs font-semibold text-[#1565C0]">Until {dayText(p.until) || p.until}</span> : null}</li>)}
    </Boxes>
  );
}
export function PlanStep({ view }: { view: ProjectView }) {
  const { busy, problem, act } = useAct("onboarding");
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Notice title="Thank you, we have everything">This is the plan of the work. If it is right, we start.</Notice>
      {asking ? <><Card title="The plan of the work"><Plan view={view} /></Card><WriteCard slug="onboarding" title="What should we change in the plan?" label="Your wish" button="Send my wish" onClose={() => setAsking(false)} /></> : (
        <form onSubmit={(e) => { e.preventDefault(); void act({ do: "start" }); }}>
          <Card title="The plan of the work"><Plan view={view} /><Problem text={problem} /><Actions busy={busy} icon={<Rocket className="h-4 w-4" aria-hidden />} main="Yes, start" second="Ask for a change" onSecond={() => setAsking(true)} /></Card>
        </form>
      )}
    </>
  );
}
export function OnboardingRead({ view }: { view: ProjectView }) {
  const o = view.onboarding;
  return (
    <>
      {o ? <Card title="What you told us"><Facts rows={[["Contact person", [o.contact.name, o.contact.email, o.contact.phone].filter(Boolean).join("\n")], ["Best way to reach", REACH[o.contact.reach]], ["Texts and pictures", TEXTS[o.texts]], ["Your folder or note", o.material], ["Files", o.files.length ? `${o.files.length} sent` : null], ["Your website", o.access.needed ? [o.access.url, o.access.built && BUILT[o.access.built], o.access.host && HOST[o.access.host], o.access.code && CODE[o.access.code]].filter(Boolean).join("\n") : "Everything is new"], ["Your notes", o.notes]]} /></Card> : null}
      {view.plan.length ? <Card title="The plan of the work"><Plan view={view} /></Card> : null}
    </>
  );
}
