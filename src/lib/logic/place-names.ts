/**
 * Spellings to try when looking up small Indian towns and villages.
 * OpenStreetMap often lists Tamil villages with a different English spelling
 * (Palaya vs Pazhaya, Jayankondam vs Jeyankonda) or split into words, and
 * people type them in Tamil script. Pure and deterministic.
 */

const VOWELS: Record<string, string> = {
  "அ": "a", "ஆ": "aa", "இ": "i", "ஈ": "ee", "உ": "u", "ஊ": "oo", "எ": "e", "ஏ": "e", "ஐ": "ai", "ஒ": "o", "ஓ": "o", "ஔ": "au",
};
const CONSONANTS: Record<string, string> = {
  "க": "k", "ங": "ng", "ச": "s", "ஞ": "nj", "ட": "d", "ண": "n", "த": "th", "ந": "n", "ப": "p", "ம": "m", "ய": "y", "ர": "r", "ல": "l", "வ": "v",
  "ழ": "zh", "ள": "l", "ற": "r", "ன": "n", "ஜ": "j", "ஷ": "sh", "ஸ": "s", "ஹ": "h", "க்ஷ": "ksh",
};
const SIGNS: Record<string, string> = {
  "ா": "aa", "ி": "i", "ீ": "ee", "ு": "u", "ூ": "oo", "ெ": "e", "ே": "e", "ை": "ai", "ொ": "o", "ோ": "o", "ௌ": "au",
};
const VIRAMA = "்";

/** Tamil script → simple English letters ("பழையஜெயங்கொண்ட சோழபுரம்" → "pazhaiyajeyangonda sozhapuram"). */
export function tamilToLatin(text: string): string {
  const chars = Array.from(text);
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (VOWELS[c]) {
      out += VOWELS[c];
      continue;
    }
    const cons = CONSONANTS[c];
    if (cons) {
      const next = chars[i + 1];
      if (next === VIRAMA) {
        out += cons;
        i++;
      } else if (next && SIGNS[next]) {
        out += cons + SIGNS[next];
        i++;
      } else {
        out += `${cons}a`;
      }
      continue;
    }
    if (SIGNS[c] || c === VIRAMA) continue;
    out += c;
  }
  // Common Tamil→English spelling conventions.
  return out
    .replace(/ngk/g, "nk")
    .replace(/nth/g, "nd")
    .replace(/aiy/g, "ay")
    .replace(/oor\b/g, "ur")
    .replace(/\bs(?=o|a)/g, "ch")
    .replace(/\s+/g, " ")
    .trim();
}

const title = (s: string) => s.replace(/\b[a-z]/g, (m) => m.toUpperCase());

/** Known name pieces used to split long joined village names. */
const PIECES = ["pazhaya", "palaya", "pudhu", "puthu", "chola", "cholapuram", "puram", "palayam", "patti", "kottai", "nagar", "pettai", "kondam", "konda", "kurichi", "nallur", "kulam", "malai", "ur"];

function splitJoined(word: string): string {
  let w = word.toLowerCase();
  for (const p of ["pazhaya", "palaya", "pudhu", "puthu"]) if (w.startsWith(p) && w.length > p.length + 3) w = `${p} ${w.slice(p.length)}`;
  if (/(cholapuram|chozhapuram)$/.test(w)) w = w.replace(/(cholapuram|chozhapuram)$/, " $1");
  else w = w.replace(/(puram|palayam|patti|kottai|pettai)$/, (m, _g, off: number) => (off > 3 ? ` ${m}` : m));
  return w.replace(/\s+/g, " ").trim();
}

/** Districts and taluks mentioned in the question ("Karur District", "Krishnarayapuram taluk"). */
export function adminHints(question: string): string[] {
  const out: string[] = [];
  // Districts first: they are the most reliable qualifier in OpenStreetMap.
  for (const m of question.matchAll(/\b([A-Za-z][A-Za-z.-]{2,30})\s+(?:district|dist\.?)(?![a-z])/gi)) out.push(title(m[1].toLowerCase()));
  for (const m of question.matchAll(/\b([A-Za-z][A-Za-z.-]{2,30})\s+(?:taluk|taluka|sub-?district|block)\b/gi)) out.push(title(m[1].toLowerCase()));
  for (const m of question.matchAll(/([\u0B80-\u0BFF]{3,30})\s*(?:மாவட்டம்|வட்டம்|தாலுகா)/g)) out.push(title(tamilToLatin(m[1])));
  return Array.from(new Set(out)).slice(0, 2);
}

/**
 * Ordered spellings to try for a place name (original first), each optionally
 * qualified by the district/taluk the person mentioned. At most `max` entries.
 */
export function placeCandidates(name: string, question = name, max = 6): string[] {
  const base = name.trim();
  if (!base) return [];
  const latin = /[\u0B80-\u0BFF]/.test(base) ? tamilToLatin(base) : base.toLowerCase();
  const variants = new Set<string>();
  const add = (v: string) => {
    const t = v.replace(/\s+/g, " ").trim();
    if (t.length >= 2) variants.add(title(t));
  };
  const split = latin.split(" ").map(splitJoined).join(" ").replace(/chozhapuram/g, "cholapuram");
  const lForm = split.replace(/zh/g, "l");
  add(split);
  // Long Tamil place names are often listed by initials: "Palaya Jeyankonda Cholapuram" → "P. J. Cholapuram".
  const words = lForm.split(" ");
  if (words.length >= 3) add(`${words.slice(0, -1).map((w) => `${w[0]}.`).join(" ")} ${words[words.length - 1]}`);
  if (!/[\u0B80-\u0BFF]/.test(base)) add(base);
  add(latin);
  add(lForm);
  add(lForm.replace(/\bje/g, "ja").replace(/konda\b/g, "kondam"));
  add(split.replace(/^(pazhaya|palaya|pudhu|puthu) /, ""));
  const hints = adminHints(question);
  const out: string[] = [];
  for (const v of variants) {
    if (hints[0]) out.push(`${v}, ${hints[0]}`);
    out.push(v);
  }
  return Array.from(new Set(out)).slice(0, max);
}

export { PIECES as PLACE_NAME_PIECES };
