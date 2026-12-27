/** Reads the first words of an answer from a business, so that the sheet knows what to do next. */
import type { ANSWERS } from "./logic";

type Answer = (typeof ANSWERS)[number];
/** Only what the person wrote: without the quoted letter below and without the signature. */
export function ownWords(text: string): string {
  const lines: string[] = [];
  for (const line of text.replace(/\r/g, "").split("\n")) {
    if (/^\s*>/.test(line) || /^\s*-{2,}\s*$/.test(line) || /^\s*(on .{6,120} wrote:?|-+ ?original message ?-+|from: .+|sent from my .+|---- on .+)\s*$/i.test(line)) break;
    lines.push(line);
  }
  return lines.join("\n").trim();
}
/** A mobile number in the answer or in the signature below it, but never in the quoted letter: that one is ours. */
export function mobileIn(text: string, own: string): string | null {
  const lines: string[] = [];
  for (const line of text.replace(/\r/g, "").split("\n")) {
    if (/^\s*>/.test(line) || /^\s*(on .{6,120} wrote:?|-+ ?original message ?-+|---- on .+)\s*$/i.test(line)) break;
    lines.push(line);
  }
  const ours = own.replace(/\D/g, "").slice(-10);
  for (const m of lines.join("\n").matchAll(/(?<![\d+])(?:\+?91[\s-]?|0)?([6-9]\d{4})[\s-]?(\d{5})(?!\d)/g)) if (m[1] + m[2] !== ours) return `+91 ${m[1]} ${m[2]}`;
  return null;
}
export function readAnswer(text: string): Answer {
  const t = ownWords(text).toLowerCase().replace(/[*_"'“”‘’]/g, "").replace(/\s+/g, " ").trim();
  if (/^(hi|hello|dear|vanakkam)?[^a-z]{0,3}(no|nope|no thanks?|no thank you|not interested|stop|unsubscribe|remove (me|us)|please (stop|remove)|vend(aa|a)m|do not (write|contact|mail|email))\b(?! (problem|issue|worries))/.test(t) || /\b(not interested|unsubscribe|remove (me|us|my|our)|do(n't| not) (contact|email|mail|write to) (me|us))\b/.test(t)) return "No";
  if (/^(hi|hello|dear)?[^a-z]{0,3}(yes|yeah|yep|ya|ok|okay|sure|please send|send|kindly send|go ahead|proceed|please start|start(?: it| now| please)?|anupp?u|aamaa?|seri|sari)\b/.test(t)) return "Send it";
  if (/\b(next (week|month|year)|later|after (some|a few|the)|not now|busy)\b/.test(t) && t.length < 220) return "Later";
  return "Other answer";
}
/** The address that a "could not be delivered" mail talks about. */
export function bouncedAddress(text: string, known: ReadonlySet<string>): string | null {
  if (!/undeliver|could ?n[o']t be delivered|delivery (has )?failed|failure|not found|does ?n[o']t exist|rejected|user unknown|mailbox (is )?(unavailable|full)/i.test(text)) return null;
  for (const m of text.toLowerCase().matchAll(/[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/g)) if (known.has(m[0])) return m[0];
  return null;
}
