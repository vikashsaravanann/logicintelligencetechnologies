"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { Choice } from "@/components/glass/AccessParts";
import { FIELDS } from "@/components/glass/style";
import { SUPPORT_HOURS } from "@/config/support-levels";
import { STEPS, stepOfSlug } from "@/lib/projects/steps";
import type { ProjectView } from "@/lib/projects/view";
import { dayText } from "../logic";
import { Actions, Area, Card, Field, Files, Good, Problem, post, type Sent } from "./parts";
import { BackToToday, Slide, useProject } from "./ProjectFrame";

/** Two normal forms of a project: a mistake to correct, and a ticket. */
function useSend(page: "correction" | "support") {
  const { reference } = useProject();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const send = async (body: unknown): Promise<boolean> => {
    if (busy) return false;
    setBusy(true); setProblem(null);
    const answer = await post(`/api/projects/${encodeURIComponent(reference)}/${page}`, body);
    setBusy(false);
    if (!answer.ok) { setProblem(answer.error ?? "This did not work just now. Please try again."); return false; }
    setSent(true);
    router.refresh(); // the list below shows the new entry
    return true;
  };
  return { busy, problem, sent, setSent, send };
}
function useFreshSteps(view: ProjectView) {
  const { setSteps } = useProject();
  useEffect(() => setSteps(view.steps), [setSteps, view.steps]);
}
const Word = ({ tone, children }: { tone: "good" | "wait" | "grey"; children: ReactNode }) => <span className={`inline-flex min-h-7 shrink-0 items-center rounded-full px-3 text-xs font-semibold ${tone === "good" ? "bg-emerald-100 text-emerald-900" : tone === "wait" ? "bg-amber-100 text-amber-900" : "bg-slate-200 text-slate-800"}`}>{children}</span>;
const LIST = "mt-3 divide-y divide-[#0B2545]/10";

const STATE = { sent: ["wait", "We are looking at it"], done: ["good", "Corrected"], declined: ["grey", "Not changed"] } as const;
const WHOLE = "whole";
export function CorrectionPage({ view }: { view: ProjectView }) {
  useFreshSteps(view);
  const { busy, problem, sent, setSent, send } = useSend("correction");
  const [step, setStep] = useState<string>(view.today.slug);
  const [wrong, setWrong] = useState("");
  const [right, setRight] = useState("");
  const [files, setFiles] = useState<Sent[]>([]);
  const [name, setName] = useState(view.contact.name);
  const [email, setEmail] = useState(view.contact.email);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await send({ step: step === WHOLE ? "" : step, wrong, right, file: files[0]?.name ?? "", name, email })) { setWrong(""); setRight(""); setFiles([]); }
  };
  return (
    <Slide title="Request a correction" sentence="Something is not right, for example a name, an address or a text? Tell us, and we correct it.">
      <form onSubmit={(e) => void submit(e)} onChange={() => setSent(false)}>
        <Card>
          <div className="grid gap-4">
            <Choice label="Where is the mistake?" options={{ ...Object.fromEntries(STEPS.map((s) => [s.slug, `Step ${s.number}: ${s.title}`])), [WHOLE]: "The whole project" }} value={step} onChange={setStep} />
            <Area label="What is wrong?" required minLength={2} maxLength={2000} rows={3} value={wrong} onChange={(e) => setWrong(e.target.value)} />
            <Area label="What is right?" required minLength={2} maxLength={2000} rows={3} value={right} onChange={(e) => setRight(e.target.value)} />
          </div>
          <Files label="A picture or a file (optional)" max={1} value={files} onChange={setFiles} />
          <div className={FIELDS}>
            <Field label="Your name" required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            <Field label="Your email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <Problem text={problem} />
          {sent ? <Good>Thank you. We have your request and answer you by email, usually within one working day.</Good> : null}
          <Actions busy={busy} icon={<Send className="h-4 w-4" aria-hidden />} main="Send" />
        </Card>
      </form>
      {view.corrections.length ? (
        <Card title="Your earlier requests">
          <ul className={LIST}>{view.corrections.map((c) => (
            <li key={c.id} className="py-4 text-sm leading-relaxed [overflow-wrap:anywhere]">
              <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-slate-600">{[stepOfSlug(c.step)?.title ?? "The whole project", dayText(c.at)].filter(Boolean).join(", ")}</p><Word tone={STATE[c.state][0]}>{STATE[c.state][1]}</Word></div>
              <p className="mt-1.5 whitespace-pre-line text-slate-700"><strong className="text-[var(--lit-navy,#0B2545)]">Wrong:</strong> {c.wrong}</p>
              <p className="whitespace-pre-line text-slate-700"><strong className="text-[var(--lit-navy,#0B2545)]">Right:</strong> {c.right}</p>
              {c.answer ? <p className="mt-1.5 whitespace-pre-line text-slate-700"><strong className="text-[var(--lit-navy,#0B2545)]">Our answer:</strong> {c.answer}</p> : null}
            </li>
          ))}</ul>
        </Card>
      ) : null}
      <BackToToday />
    </Slide>
  );
}

const CLOSED = /^(resolved|closed)$/i;
export function SupportPage({ view }: { view: ProjectView }) {
  useFreshSteps(view);
  const { busy, problem, sent, setSent, send } = useSend("support");
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Sent[]>([]);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await send({ subject, text, file: files[0]?.name ?? "" })) { setSubject(""); setText(""); setFiles([]); }
  };
  return (
    <Slide title="Support" sentence={`Something does not work, or you have a question? Write to us. We answer ${SUPPORT_HOURS}.`}>
      <form onSubmit={(e) => void submit(e)} onChange={() => setSent(false)}>
        <Card>
          <div className="grid gap-4">
            <Field label="In a few words" required minLength={3} maxLength={160} placeholder="The contact form does not send" value={subject} onChange={(e) => setSubject(e.target.value)} />
            <Area label="What happens, and where?" required minLength={5} maxLength={4000} rows={5} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <Files label="A picture or a file (optional)" max={1} value={files} onChange={setFiles} />
          <Problem text={problem} />
          {sent ? <Good>Thank you. Your ticket is open. You find it below and in your email.</Good> : null}
          <Actions busy={busy} icon={<Send className="h-4 w-4" aria-hidden />} main="Open the ticket" />
        </Card>
      </form>
      {view.tickets.length ? (
        <Card title="Your tickets">
          <ul className={LIST}>{view.tickets.map((t) => (
            <li key={t.ref} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
              <div className="min-w-0 flex-1 basis-52 [overflow-wrap:anywhere]"><p className="text-[15px] font-semibold leading-snug text-[var(--lit-navy,#0B2545)]">{t.subject}</p><p className="mt-0.5 text-xs text-slate-600">{[t.ref, dayText(t.at)].filter(Boolean).join(", ")}</p></div>
              <Word tone={CLOSED.test(t.status) ? "good" : "wait"}>{t.status}</Word>
            </li>
          ))}</ul>
          <p className="mt-3 text-center text-sm text-slate-600">Read our answers in your <Link href="/client/support" prefetch={false} className="font-semibold text-[#1565C0] underline underline-offset-4">workspace</Link>.</p>
        </Card>
      ) : null}
      <BackToToday />
    </Slide>
  );
}
