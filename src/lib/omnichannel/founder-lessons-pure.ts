/** What the founder writes about the lessons of the assistant. No network here. */
export type LessonOrder = { act: "list" } | { act: "forget"; number: number | null } | { act: "learn"; ask: string; answer: string } | { act: "how" };
export function lessonOrder(text: string): LessonOrder | null {
  const t = text.trim();
  if (/^(?:show )?(?:the |my |last )?lessons[\s.!?]*$/i.test(t) || /^what (?:have you|did you) learn(?:ed|t)?[\s\S]{0,20}$/i.test(t)) return { act: "list" };
  const forget = /^forget\s+(?:(?:lesson|number|no\.?)\s*)?(?:#?(\d{1,9})|(this|it|that)(?: lesson)?)[\s.!]*$/i.exec(t);
  if (forget) return { act: "forget", number: forget[1] ? Number(forget[1]) : null };
  if (!/^learn\s*[:,-]/i.test(t)) return null;
  const learn = /^learn\s*[:,-]\s*(?:when|if)\s+(?:somebody|someone|anybody|people|a customer|customers|a person|they)\s+(?:asks?|says?|writes?)\s*:?\s+([\s\S]{3,200}?)[\s,;.?"”]*\b(?:then\s+)?(?:answer|say|reply)\b\s*(?:with\s+)?[:,]?\s*([\s\S]{3,600})$/i.exec(t);
  const bare = (v: string) => v.replace(/\s+/g, " ").trim().replace(/^["“”]+|["“”]+$/g, "").trim();
  return learn ? { act: "learn", ask: bare(learn[1]), answer: bare(learn[2]) } : { act: "how" };
}
export interface Shown { number: number; situation: string; good_answer: string; status?: string }
const cut = (v: string, n: number) => (v.length > n ? `${v.slice(0, n - 1).trimEnd()}…` : v);
export const lessonLine = (l: Shown): string => `- **#${l.number}** ${cut(l.situation, 90)}: “${cut(l.good_answer, 130)}”${l.status === "off" ? " (off)" : ""}`;
/** The number of the last lesson in a message of ours. Instagram shows bold digits as other letters. */
export function lastShown(message: string): number | null {
  const all = [...message.normalize("NFKC").matchAll(/^[•\-\s]*\*?#(\d{1,9})\*?\s/gm)];
  return all.length ? Number(all.at(-1)![1]) : null;
}
