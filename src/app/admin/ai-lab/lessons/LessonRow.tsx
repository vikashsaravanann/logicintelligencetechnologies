"use client";

import { useState, useTransition } from "react";
import { actionButton } from "../../components/ui";
import { changeLesson } from "./actions";

export interface Lesson { id: string; number: number; situation: string; how_they_ask: string; good_answer: string; tone: string; language: string; topic: string; weight: number; uses: number; status: "on" | "off"; source_day: string }
const LANGUAGE: Record<string, string> = { english: "English", tamil: "Tamil", tanglish: "Tanglish" };

export function LessonRow({ lesson: l }: { lesson: Lesson }) {
  const [edit, setEdit] = useState(false), [text, setText] = useState(l.good_answer), [problem, setProblem] = useState<string | null>(null), [busy, start] = useTransition();
  const run = (input: Record<string, string>, after?: () => void) => start(async () => {
    const answer = await changeLesson({ id: l.id, ...input }).catch(() => "This did not work. Please try again.");
    setProblem(answer);
    if (!answer) after?.();
  });
  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
      <div className="min-w-0 flex-1 space-y-2 text-sm">
        <p className="font-semibold text-[var(--lit-navy,#0B2545)] [overflow-wrap:anywhere]">
          <span className="mr-2 font-mono text-[#1565C0]">#{l.number}</span>{l.situation}
        </p>
        <p className="text-[var(--lit-text-muted,#52677C)] [overflow-wrap:anywhere]">They ask: “{l.how_they_ask}”</p>
        {edit ? (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[var(--lit-navy,#0B2545)]" htmlFor={`answer-${l.id}`}>Answer</label>
            <textarea id={`answer-${l.id}`} value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={600} className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-3 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565C0]/40" />
          </div>
        ) : (
          <p className="text-[var(--lit-navy,#0B2545)] [overflow-wrap:anywhere]">Answer: {l.good_answer}</p>
        )}
        <p className="text-xs text-[var(--lit-text-muted,#52677C)]">
          {l.topic} · {l.tone} · {LANGUAGE[l.language] ?? l.language} · weight {l.weight} · used {l.uses} times · {new Date(`${l.source_day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}
        </p>
        {problem ? <p role="alert" className="text-sm font-semibold text-red-700">{problem}</p> : null}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:flex lg:shrink-0" aria-busy={busy}>
        {edit ? (
          <>
            <button type="button" disabled={busy} onClick={() => run({ what: "answer", text }, () => setEdit(false))} className={actionButton("success", "max-sm:min-w-0")}>Save</button>
            <button type="button" disabled={busy} onClick={() => { setText(l.good_answer); setProblem(null); setEdit(false); }} className={actionButton("neutral", "max-sm:min-w-0")}>Cancel</button>
          </>
        ) : (
          <>
            <button type="button" disabled={busy} aria-pressed={l.status === "on"} aria-label={`Lesson ${l.number} is ${l.status}. Switch it ${l.status === "on" ? "off" : "on"}`} onClick={() => run({ what: l.status === "on" ? "off" : "on" })} className={actionButton(l.status === "on" ? "success" : "neutral", "max-sm:min-w-0")}>{l.status === "on" ? "On" : "Off"}</button>
            <button type="button" disabled={busy} onClick={() => { setText(l.good_answer); setEdit(true); }} className={actionButton("info", "max-sm:min-w-0")}>Edit</button>
            <button type="button" disabled={busy} onClick={() => { if (window.confirm(`Delete lesson ${l.number}? It can be learned again. Switch it off if you do not want that.`)) run({ what: "delete" }); }} className={actionButton("danger", "max-sm:min-w-0")}>Delete</button>
          </>
        )}
      </div>
    </li>
  );
}
