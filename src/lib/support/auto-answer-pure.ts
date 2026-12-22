/**
 * Which support tickets Logic Super Intelligence may answer and close by itself.
 * Anything that could be a bug, money, an account, a security or legal issue,
 * or anything urgent always goes to a human (the founder).
 */

export type TicketInput = Readonly<{ category: string; priority: string; subject: string; message: string }>;

const SAFE_CATEGORIES = new Set(["product", "other"]);
const HUMAN_TOPICS =
  /\b(bug|error|broken|crash|not working|doesn'?t work|fail(ed|ing)?|500|404|refund|charge[ds]?|payment|invoice|money|legal|lawyer|court|complain(t)?|hack(ed)?|security|breach|password|login|otp|delete my|data|privacy|cancel|urgent|asap|angry|scam|fraud)\b/i;

export function canAutoAnswer(t: TicketInput): boolean {
  if (!SAFE_CATEGORIES.has(t.category)) return false;
  if (t.priority === "High" || t.priority === "Critical") return false;
  return !HUMAN_TOPICS.test(`${t.subject}\n${t.message}`);
}

export type AutoAnswer = { answerable: true; answer: string } | { answerable: false };

/** Read the model's JSON verdict; anything unclear means "a human answers". */
export function parseAutoAnswer(raw: string): AutoAnswer {
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) return { answerable: false };
  try {
    const v = JSON.parse(m[0]) as { answerable?: unknown; answer?: unknown };
    const answer = typeof v.answer === "string" ? v.answer.trim() : "";
    if (v.answerable === true && answer.length >= 40 && answer.length <= 4000) return { answerable: true, answer };
  } catch {
    // fall through
  }
  return { answerable: false };
}
