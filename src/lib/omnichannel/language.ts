/**
 * Reply-language policy for Logic Super Intelligence on every channel.
 * English → professional English, Tamil script → Tamil script only,
 * Tanglish (Tamil in English letters) → Tanglish only. When someone switches
 * between them mid-chat we ask once which they prefer and keep to it.
 */

export type ReplyLanguage = "english" | "tamil" | "tanglish";

const TAMIL_SCRIPT = /[\u0B80-\u0BFF]/;

// Common Tamil words written in English letters. Two hits (or one in a short
// message) mark a message as Tanglish.
const TANGLISH_WORDS = new Set(
  (
    "enna ennaa ena yenna epdi eppadi eppo yen enga engae inga anga iruku irukku irukka irukkaa iruka illa illai ille " +
    "venum venam vendam vendum sollu sollunga solunga sonna panna pannu pannunga panunga pannanum pannuven pannalam " +
    "unga ungal ungaluku ungalukku enaku enakku naan nan nanga naanga neenga nee avan aval avanga avangaluku " +
    "romba konjam seri sari okva okay-va theriyum theriyuma teriyuma puriyuthu puriyala vanakkam nanri nandri " +
    "kudunga kodunga thaanga thanga anuppu anupunga anuppunga paarunga parunga vaanga vanga ponga poitu " +
    "evlo evvalavu ethana yethana kaasu panam rate-u aagum aaguma mudiyuma mudiyum mudiyathu sema super-a " +
    "ah-va da di dei machi bro-va thambi anna akka appo ippo innaiku naalaiku nethu kitta pathi pathu"
  ).split(/\s+/),
);

/** Detect the language/script of one message, or null when it is too short to tell. */
export function detectLanguage(text: string): ReplyLanguage | null {
  const t = text.trim();
  if (!t) return null;
  if (TAMIL_SCRIPT.test(t)) return "tamil";
  const words = t.toLowerCase().match(/[a-z]+(?:-[a-z]+)?/g) ?? [];
  if (words.length === 0) return null;
  const hits = words.filter((w) => TANGLISH_WORDS.has(w)).length;
  if (hits >= 2 || (hits === 1 && words.length <= 4)) return "tanglish";
  if (words.length < 2 && !/^(hi|hello|hey|thanks|thank|ok|yes|no)$/i.test(words[0] ?? "")) return null;
  return "english";
}

/** "English", "Tamil", "தமிழ்", "Tanglish", "1/2/3" → a preference; anything else → null. */
export function parseLanguageChoice(text: string): ReplyLanguage | null {
  const t = text.trim().toLowerCase().replace(/[.!]+$/, "");
  if (/^(1|english|eng|in english)$/.test(t)) return "english";
  if (/^(2|tamil|tamizh|thamizh|தமிழ்|தமிழ|in tamil)$/.test(t)) return "tamil";
  if (/^(3|tanglish|thanglish|tamil in english|english letters)$/.test(t)) return "tanglish";
  return null;
}

export const LANGUAGE_QUESTION =
  "Hi! You're chatting with LIT's AI assistant. Type HUMAN any time to reach a person.\nவணக்கம்! நீங்கள் LIT-இன் AI உதவியாளருடன் பேசுகிறீர்கள். ஒரு நபருடன் பேச HUMAN என டைப் செய்யுங்கள்.\n\n" +
  "Which language would you like me to reply in?\nஎந்த மொழியில் பதில் வேண்டும்?\n\n1. English\n2. தமிழ் (Tamil)\n3. Tanglish (Tamil in English letters)\n\nJust reply 1, 2 or 3.";

export function languageSavedReply(lang: ReplyLanguage): string {
  if (lang === "tamil") return "சரி! இனி தமிழில் பதில் தருகிறேன். உங்களுக்கு என்ன உதவி வேண்டும்?";
  if (lang === "tanglish") return "Seri! Ini Tanglish-la reply panren. Ungaluku enna help venum?";
  return "Sure! I'll reply in English from now on. How can I help you?";
}

export type LanguageDecision =
  | { kind: "reply-in"; language: ReplyLanguage }
  | { kind: "ask" }
  | { kind: "saved"; language: ReplyLanguage };

/**
 * Decide how to handle the current message.
 * - a saved preference always wins (and a new explicit choice replaces it);
 * - if we asked last time and they answer, save it;
 * - if the language changed from their previous message and we never asked, ask once;
 * - otherwise mirror the current message.
 */
export function decideLanguage(input: {
  current: string;
  previousInbound: readonly string[];
  preference: ReplyLanguage | null;
  askedBefore: boolean;
  /** Our last message in this chat was the language question. */
  justAsked?: boolean;
}): LanguageDecision {
  const choice = parseLanguageChoice(input.current);
  // A bare "1/2/3" only counts as an answer right after we asked; words ("Tamil") always do.
  const isWord = choice !== null && !/^\s*[123]\s*$/.test(input.current);
  if (choice && (input.justAsked || ((input.askedBefore || input.preference) && isWord))) return { kind: "saved", language: choice };
  if (input.preference) return { kind: "reply-in", language: input.preference };
  const now = detectLanguage(input.current);
  const before = [...input.previousInbound].reverse().map(detectLanguage).find((l): l is ReplyLanguage => l !== null) ?? null;
  if (now && before && now !== before && !input.askedBefore) return { kind: "ask" };
  return { kind: "reply-in", language: now ?? before ?? "english" };
}

/** The instruction given to the model for the chosen language. */
export function languageInstruction(lang: ReplyLanguage): string {
  if (lang === "tamil") return "LANGUAGE (strict): reply ONLY in Tamil script (தமிழ்). Keep brand and product names, prices and links as they are. Do not mix English sentences.";
  if (lang === "tanglish") return "LANGUAGE (strict): reply ONLY in Tanglish — Tamil written in English letters, friendly and natural. Never use Tamil script and never switch to formal English sentences.";
  return "LANGUAGE (strict): reply ONLY in clear, professional English. No Tamil or Tanglish words.";
}
