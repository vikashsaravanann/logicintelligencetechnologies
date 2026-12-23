/**
 * Customer-requested human handoff (Meta requires an escalation path to a person).
 * Pure: no I/O. The caller pauses the AI for the chat and alerts the founder.
 */

const TAMIL = /[\u0B80-\u0BFF]/;

/** A whole message that is just the word (e.g. "HUMAN", "agent please"). */
const SHORT = /^\s*(human|agent|person|staff|live agent|real person)(\s+please)?\s*[.!?]*\s*$/i;

/** "talk to a human", "speak with a real person", "connect me to someone from your team". */
const PHRASE =
  /\b(talk|speak|chat|connect)\b(\s+me)?\s+(to|with)\s+(a\s+|an\s+|your\s+)?(human|person|real person|someone|somebody|agent|live agent|staff|team member|representative)\b/i;

/** Tamil: "a person / human" together with "speak / want". */
const TAMIL_ASK = /(மனிதர|நபர|ஆள்).*(பேச|வேண்டும்|வேணும்)/;

export function wantsHuman(text: string): boolean {
  const t = text.trim();
  if (!t || t.length > 200) return false;
  return SHORT.test(t) || PHRASE.test(t) || TAMIL_ASK.test(t);
}

export function handoffReply(text: string): string {
  return TAMIL.test(text)
    ? "சரி, இந்த உரையாடலை LIT குழுவிடம் ஒப்படைத்துவிட்டேன். 24 மணி நேரத்திற்குள் ஒரு குழு உறுப்பினர் இங்கே பதில் அளிப்பார்."
    : "Sure. I've passed this chat to the LIT team, and a team member will reply here within 24 hours.";
}

/** "BOT", "AI please", "back to bot": the customer wants the AI back. */
const BOT = /^\s*((back\s+to\s+)?(the\s+)?(bot|ai))(\s+please)?\s*[.!]*\s*$/i;

export function wantsBot(text: string): boolean {
  return BOT.test(text);
}

const HOUR_MS = 3_600_000;
/** Founder reminders after this many hours without a team reply, then the AI takes the chat back. */
export const HANDOFF_REMINDER_HOURS = [2, 20] as const;
export const HANDOFF_FALLBACK_HOURS = 24;

export type HandoffState = { requestedAt: Date | null; answeredAt: Date | null; reminders: number };
export type HandoffStep = "none" | "wait" | "remind" | "fallback";

/** What the reminder job should do for one open handoff right now. Pure. */
export function handoffNextStep(s: Readonly<HandoffState>, now: Date): HandoffStep {
  if (!s.requestedAt || s.answeredAt) return "none";
  const hours = (now.getTime() - s.requestedAt.getTime()) / HOUR_MS;
  if (hours >= HANDOFF_FALLBACK_HOURS) return "fallback";
  const due = HANDOFF_REMINDER_HOURS[s.reminders];
  return due !== undefined && hours >= due ? "remind" : "wait";
}

export function handoffFallbackReply(text: string): string {
  return TAMIL.test(text)
    ? "மன்னிக்கவும், எங்கள் குழுவால் இன்னும் பதில் அளிக்க முடியவில்லை. hello@logicintelligencetechnologies.in க்கு மின்னஞ்சல் அனுப்பலாம் அல்லது https://www.logicintelligencetechnologies.in/book-consultation இல் நேரம் பதிவு செய்யலாம். இதற்கிடையில் நான் உதவுகிறேன்; ஒரு நபர் வேண்டுமெனில் HUMAN என டைப் செய்யுங்கள்."
    : "Sorry, our team hasn't been able to reply yet. You can email hello@logicintelligencetechnologies.in or book a time at https://www.logicintelligencetechnologies.in/book-consultation. Meanwhile I'm back to help; type HUMAN any time to reach a person again.";
}

export function botResumedReply(text: string): string {
  return TAMIL.test(text)
    ? "சரி, நான் மீண்டும் வந்துவிட்டேன். என்ன உதவி வேண்டும்?"
    : "Sure, I'm back. How can I help?";
}
