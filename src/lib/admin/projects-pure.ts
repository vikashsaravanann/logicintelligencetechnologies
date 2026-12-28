/** Projects as the founder sees them: whose turn it is, what he has to do, and which project he means. No network here. */
import { withoutSettledScoping } from "@/lib/engagements/types";
import { STEPS, isFinished, stateOf, stepOfKey, todayOf, type Step, type StepKey, type StepState } from "@/lib/projects/steps";

export type ProjectTurn = "mine" | "client" | "finished" | "stopped";
export interface ProjectRow {
  id: string;
  ref: string;
  title: string;
  business: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  step: Step;
  state: StepState;
  turn: ProjectTurn;
  /** Since when it is the turn of this side. */
  since: string;
  /** The price of the accepted quotation in paise. Null: nothing is accepted yet. */
  paise: number | null;
  updatedAt: string;
}
export interface EngagementRecord { id: string; engagement_ref: string; project_title: string | null; company_name: string | null; contact_name: string | null; contact_email: string; contact_phone: string | null; status: string; updated_at: string; created_at: string }
export interface StageRecord { engagement_id: string; stage_key: string; status: string; updated_at: string | null }
export interface QuotationRecord { engagement_id: string | null; status: string; total_payable_paise: number | string }

export const STEP_COUNT = STEPS.length;
export const stepLabel = (step: Pick<Step, "number" | "title">): string => `Step ${step.number} of ${STEP_COUNT}: ${step.title}`;
/** How much is done, in percent: only finished steps count. */
export const doneShare = (p: Pick<ProjectRow, "step" | "turn">): number => (p.turn === "finished" ? 100 : Math.round(((p.step.number - 1) * 100) / STEP_COUNT));

export function turnOf(status: string, state: StepState): ProjectTurn {
  if (status === "completed" || isFinished(state)) return "finished";
  if (status === "cancelled" || status === "paused") return "stopped";
  return state === "waiting" ? "mine" : "client";
}

/** One row for every project; his turn comes first, and there the one that waits longest. */
export function projectRows(projects: ReadonlyArray<EngagementRecord>, stages: ReadonlyArray<StageRecord>, quotations: ReadonlyArray<QuotationRecord> = []): ProjectRow[] {
  const rows = projects.map((p): ProjectRow => {
    const own = new Map(withoutSettledScoping(stages.filter((s) => s.engagement_id === p.id)).map((s) => [s.stage_key, s]));
    const today = todayOf(STEPS.map((step) => ({ step, row: own.get(step.key), state: stateOf(own.get(step.key)?.status ?? "locked", step.key) })));
    const accepted = quotations.find((q) => q.engagement_id === p.id && q.status === "accepted"), name = p.contact_name?.trim() || p.company_name?.trim() || p.contact_email;
    return {
      id: p.id, ref: p.engagement_ref, title: p.project_title?.trim() || "Project", business: p.company_name?.trim() || name, name, email: p.contact_email, phone: p.contact_phone, status: p.status,
      step: today.step, state: today.state, turn: turnOf(p.status, today.state), since: today.row?.updated_at ?? p.updated_at, paise: accepted ? Number(accepted.total_payable_paise) : null,
      updatedAt: [p.updated_at, ...[...own.values()].map((s) => s.updated_at ?? "")].reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a)),
    };
  });
  const order: Record<ProjectTurn, number> = { mine: 0, client: 1, stopped: 2, finished: 3 };
  return rows.sort((a, b) => order[a.turn] - order[b.turn] || (a.turn === "finished" ? Date.parse(b.updatedAt) - Date.parse(a.updatedAt) : Date.parse(a.since) - Date.parse(b.since)));
}

/** What the founder has to do in this step when it is his turn. */
export const MY_TURN: Readonly<Record<StepKey, string>> = {
  checklist: "read the requirements and make the quotation",
  proposal: "change the quotation, the client has asked for it",
  sow: "check the signature and confirm the agreement",
  "initial-invoice": "check the advance payment",
  onboarding: "look at the answers and the plan of the work",
  development: "do the work, write the progress, and say when it is ready",
  "delivery-acceptance": "change what the client asked for, then send it again",
  "final-payment": "check the final payment",
  handover: "write down what belongs to the client now",
};
/** What we wait for when it is the client's turn. */
export const CLIENT_TURN: Readonly<Record<StepKey, string>> = {
  checklist: "tell us what they need",
  proposal: "read the quotation and accept it",
  sow: "read the agreement and sign it",
  "initial-invoice": "pay the first half",
  onboarding: "send the texts and the access, and say yes to the plan",
  development: "send what we asked for",
  "delivery-acceptance": "check the result and accept it",
  "final-payment": "pay the second half",
  handover: "confirm that they have everything",
};
export const turnText = (p: Pick<ProjectRow, "turn" | "step">): string => (p.turn === "mine" ? `Your turn: ${MY_TURN[p.step.key]}` : p.turn === "client" ? `The client's turn: ${CLIENT_TURN[p.step.key]}` : p.turn === "finished" ? "Finished" : "Stopped");
/** The friendly reminder that he can change before he sends it. */
export const reminderText = (name: string, title: string, step: Pick<Step, "key" | "title">): string => {
  const what: Record<StepKey, string> = {
    checklist: "tell us what you need", proposal: "read the quotation", sow: "read and sign the agreement", "initial-invoice": "pay the first half", onboarding: "send us your texts and the access",
    development: "send us what we asked for", "delivery-acceptance": "check the result", "final-payment": "pay the second half", handover: "confirm that you have everything",
  };
  return `Hello ${name.split(/\s+/)[0]}, your project "${title}" waits at the step "${step.title}". Please ${what[step.key]} when you have a few minutes. If something is not clear, just answer this message.`;
};
/** "today", "since yesterday", "since 5 days". */
export function sinceText(iso: string, now: Date): string {
  const day = (d: Date) => Date.parse(d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })), days = Math.round((day(now) - day(new Date(iso))) / 86_400_000);
  return !(days > 0) ? "since today" : days === 1 ? "since yesterday" : `for ${days} days`;
}

export type ProjectFilter = "all" | "mine" | "client" | "finished";
export function filterProjects(rows: ReadonlyArray<ProjectRow>, filter: ProjectFilter, search: string): ProjectRow[] {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((r) => (filter === "all" || r.turn === filter) && words.every((w) => `${r.business} ${r.name} ${r.title} ${r.ref} ${r.email}`.toLowerCase().includes(w)));
}

const plain = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
/** "Ravi", "Ravi Stores" or the reference: exact names first, then every word at the start of a word. Running projects win over finished ones. */
export function projectsNamed(rows: ReadonlyArray<ProjectRow>, name: string): ProjectRow[] {
  const byRef = rows.filter((r) => r.ref.toLowerCase() === name.trim().toLowerCase());
  if (byRef.length) return byRef;
  const search = (want: string): ProjectRow[] => {
    if (!want) return [];
    const exact = rows.filter((r) => plain(r.business) === want || plain(r.name) === want);
    return exact.length ? exact : rows.filter((r) => { const have = plain(`${r.business} ${r.name} ${r.title}`).split(" "); return want.split(" ").every((w) => have.some((h) => h.startsWith(w))); });
  };
  const want = plain(name), first = search(want);
  // "Ravi website" and "Ravi kitta" mean Ravi.
  const found = first.length ? first : search(want.replace(/(?: (?:project|website|site|shop|app|software|work|oda|ku|kku|kitta))+$/, ""));
  const running = found.filter((r) => r.turn === "mine" || r.turn === "client");
  return running.length ? running : found;
}

/** "Domain: in your account" on every line, for the plan, the progress and the handover. */
export function linesToRows(text: string): { title: string; details: string }[] {
  return text.split("\n").map((l) => l.replace(/^[\s\-•*]+/, "").trim()).filter(Boolean).map((l) => {
    const at = l.indexOf(": ");
    return at > 0 && at <= 200 ? { title: l.slice(0, at).trim(), details: l.slice(at + 2).trim().slice(0, 1500) } : { title: l.slice(0, 200), details: l.slice(200, 1700) };
  });
}
export const rowsToLines = (rows: ReadonlyArray<{ title: string; details?: string }>): string => rows.map((r) => (r.details ? `${r.title}: ${r.details}` : r.title)).join("\n");
/** "32,000", "₹32,000.50" or "Rs 32000" as paise. Null: this is no price. */
export function rupeesToPaise(text: string): number | null {
  const m = /^(?:₹|rs\.?|inr)?\s*(\d[\d,]*)(?:\.(\d{1,2}))?\s*$/i.exec(text.trim());
  const paise = m ? Number(m[1].replace(/,/g, "")) * 100 + Number((m[2] ?? "").padEnd(2, "0")) : 0;
  return Number.isSafeInteger(paise) && paise >= 100 ? paise : null;
}
export const stepName = (key: string): string => stepOfKey(key)?.title ?? "Project";
