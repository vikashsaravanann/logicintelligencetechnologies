"use client";

import { useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import { BUILT, CODE, DOMAIN, HOST, type Group, type Intake } from "@/config/website-intake";
import { BOX, GRID, INPUT, NUMBER } from "./style";

/** The questions about a website and the steps of an invitation: for the order page and for a project. */
export type Setup = Pick<Intake, "built" | "host" | "code" | "domain">;
const builder = (s: Setup) => s.built === "shopify" || s.built === "wix" || s.built === "builder";

/** A list in the same look as every field. */
export function Choice({ label, options, value, onChange }: { label: string; options: Record<string, string>; value?: string; onChange: (v: string) => void }) {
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
/** Short steps in numbered boxes, one group for each place. */
export function Steps({ groups }: { groups: Group[] }) {
  return groups.map((g) => (
    <div key={g.title} className="mt-6">
      <h3 className="text-center text-[15px] font-bold text-[var(--lit-navy,#0B2545)]">{g.title}</h3>
      <ol className={GRID}>{g.steps.map((t, i) => <li key={t} className={`${BOX} ${g.steps.length % 2 && i === g.steps.length - 1 ? "sm:col-span-2" : ""}`}><span aria-hidden className={NUMBER}>{i + 1}</span><span className="break-words">{t}</span></li>)}</ol>
      {g.role ? <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-relaxed text-slate-600"><strong className="text-[var(--lit-navy,#0B2545)]">Role:</strong> {g.role}</p> : null}
    </div>
  ));
}
export function CopyName({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" onClick={() => void navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); }, () => undefined)} className="lit-btn lit-btn-secondary min-w-0 max-w-full justify-center normal-case tracking-normal"><span className="truncate text-sm">{text}</span>{done ? <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden /> : <Copy className="h-4 w-4 shrink-0" aria-hidden />}<span className="sr-only">{done ? "Copied" : "Copy"}</span></button>;
}
