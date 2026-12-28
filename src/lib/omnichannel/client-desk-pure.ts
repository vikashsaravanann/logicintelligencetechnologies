import { withoutSettledScoping } from "@/lib/engagements/types";
import { STEPS, stateOf, todayOf } from "@/lib/projects/steps";

/** What a client asks about his own things. Null: something else, the assistant answers. */
export type ClientQuestion = "project" | "payment" | "problem" | "application";
export function clientQuestion(text: string): ClientQuestion | null {
  const t = text.toLowerCase();
  if (t.length > 1500) return null;
  if (/\bapplication\b.{0,40}\b(status|state|update|result|news|selected|epdi|enna aachu)\b|\b(status|state|update|news|result)\b.{0,30}\b(of )?my (job )?application\b|\bam i selected\b/.test(t)) return "application";
  if (/\b(what|how much|evlo|evvalavu)\b.{0,30}\b(pay|due|open|balance|pending|kudukkanum|kattanum)\b|\b(payment|pay) (link|page)\b|\bmy (invoice|bill|balance|payment)\b|\bpending (amount|payment)\b/.test(t)) return "payment";
  if (/\b(problem|issue|complaint|not working|does ?n[o']t work|is down|broken|error|work aagala|prachanai|problem irukku|support ticket|open a ticket)\b/.test(t) && !/\bno (problem|issue)s?\b/.test(t)) return "problem";
  if (/\b(how is|status|state|update|progress|ready|finished|when|eppo|epdi|enna aachu)\b.{0,40}\b(my |our |the |unga |en )?(project|website|site|app|order|repair|work)\b|\b(project|website|order|repair|work)\b.{0,30}\b(status|ready|finished|progress|mudinjidha|mudinjucha|epdi|eppo)\b/.test(t)) return "project";
  return null;
}

/** "How is my project": the step of today in the words of the project page, whose turn it is, and the button to exactly this step. */
export function clientProjectAnswer(title: string | null, status: string, stages: ReadonlyArray<{ stage_key: string; status: string }>, page: string): [text: string, button: string, url: string] {
  const settled = withoutSettledScoping(stages);
  const name = `**${title || "Your project"}**`, step = todayOf(STEPS.map((s) => ({ ...s, state: stateOf(settled.find((x) => x.stage_key === s.key)?.status ?? "locked", s.key) })));
  if (status === "completed" || step.state === "done" || step.state === "not_needed") return [`${name}\nAll ${STEPS.length} steps are done. Everything belongs to you, and you can read it at any time.`, "Open my project", page];
  const where = `${name}\nStep ${step.number} of ${STEPS.length}: ${step.title}.`;
  if (status === "cancelled" || status === "paused") return [`${where}\n\nThe project stands still at the moment. Write here if you want to go on.`, "Open my project", page];
  return step.state === "waiting" ? [`${where}\n\nIt is our turn. ${step.waiting}`, "Open my project", `${page}/${step.slug}`] : [`${where}\n\nIt is your turn. ${step.sentence}`, "Open this step", `${page}/${step.slug}`];
}
