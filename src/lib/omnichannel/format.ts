/**
 * Pure helpers for the messaging channels: turn the assistant's light Markdown
 * into each app's own formatting, and decide when a chat is a real enquiry.
 */

export type FormatChannel = "telegram" | "whatsapp" | "instagram";

const BOLD_UPPER = 0x1d5d4 - 65; // 𝗔 (Mathematical Sans-Serif Bold)
const BOLD_LOWER = 0x1d5ee - 97; // 𝗮
const BOLD_DIGIT = 0x1d7ec - 48; // 𝟬
const ITALIC_UPPER = 0x1d608 - 65; // 𝘈 (Mathematical Sans-Serif Italic)
const ITALIC_LOWER = 0x1d622 - 97; // 𝘢

function mapLetters(s: string, upper: number, lower: number, digit?: number): string {
  return Array.from(s)
    .map((ch) => {
      const c = ch.charCodeAt(0);
      if (c >= 65 && c <= 90) return String.fromCodePoint(upper + c);
      if (c >= 97 && c <= 122) return String.fromCodePoint(lower + c);
      if (digit !== undefined && c >= 48 && c <= 57) return String.fromCodePoint(digit + c);
      return ch;
    })
    .join("");
}

/** Unicode sans-serif bold, used where an app has no bold markup (Instagram). */
export function unicodeBold(s: string): string {
  return mapLetters(s, BOLD_UPPER, BOLD_LOWER, BOLD_DIGIT);
}

/** Unicode sans-serif italic (letters only), for emphasis on Instagram. */
export function unicodeItalic(s: string): string {
  return mapLetters(s, ITALIC_UPPER, ITALIC_LOWER);
}

/** Struck-through text for Instagram, using the combining long stroke. */
const unicodeStrike = (s: string) => Array.from(s).map((ch) => (ch.trim() ? `${ch}\u0336` : ch)).join("");

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Chat apps can't show tables: "| A | B |" rows become "• A: B" lines (header and divider dropped). */
function tablesToBullets(markdown: string): string {
  const lines = markdown.split("\n");
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const row = lines[i].trim();
    if (!/^\|.*\|$/.test(row)) { out.push(lines[i]); continue; }
    const next = (lines[i + 1] ?? "").trim();
    if (/^\|?\s*:?-{2,}/.test(next)) { i++; continue; } // header row + divider
    if (/^\|?\s*:?-{2,}/.test(row)) continue;
    const cells = row.slice(1, -1).split("|").map((c) => c.trim()).filter(Boolean);
    if (!cells.length) continue;
    // A cell holding a "<br>" list becomes indented sub-bullets under the row.
    const BR = /<br\s*\/?>/i;
    const inline = cells.slice(1).filter((c) => !BR.test(c));
    const lists = cells.slice(1).filter((c) => BR.test(c));
    out.push(`• ${cells[0]}${inline.length ? `: ${inline.join(" · ")}` : ""}`);
    for (const c of lists) {
      for (const item of c.split(/<br\s*\/?>/i)) {
        const t = item.trim().replace(/^[•*-]\s*/, "");
        if (t) out.push(`  ◦ ${t}`);
      }
    }
  }
  return out.join("\n");
}

/** Words that mean a number is a count, not money ("from 25,000 users"). */
const NOT_MONEY = "(?!\\s*(?:users|followers|people|students|members|views|likes|downloads|customers|clients|connections|messages|words|tokens|rows|records|pages|km|kg|sq|units|calls|visitors|leads|neurons|parameters|images|photos)\\b)";
/** "from 25,000", ": 1,25,000 ·", "at 999/month": a price the model wrote without its currency. */
const BARE_PRICE = new RegExp(
  `(\\b(?:from|at|costs?|only|just|price[sd]?|fees?|budget|pay|for)\\s+|:\\s+|·\\s+)(\\d{1,3}(?:,\\d{2})*,\\d{3}(?:\\.\\d{2})?|\\d+(?=\\s*\\/\\s*(?:month|mo|year|yr|hour|hr)\\b))(?![\\d,])${NOT_MONEY}`,
  "gi",
);

/** Put the ₹ back on rupee prices; leaves ₹, Rs, INR, $ and plain counts alone. */
export function restoreRupee(text: string): string {
  return text.replace(BARE_PRICE, "$1₹$2");
}

function base(markdown: string): string {
  return restoreRupee(
    tablesToBullets(markdown)
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/```[a-z]*\n?/gi, "")
      .replace(/<(https?:\/\/[^\s<>]+)>/g, "$1") // <https://…> autolinks: chat apps show the brackets
      .replace(/^[ \t]*(?:-{3,}|\*{3,}|_{3,})[ \t]*$/gm, "") // horizontal rules
      .replace(/^(?: {2,}|\t+)[-*•]\s+/gm, "  ◦ ")
      .replace(/^[ \t]*[-*][ \t]+/gm, "• ")
      .replace(/\n{3,}/g, "\n\n")
      .trim(),
  );
}

// Private-use markers: style is decided first, then drawn in each app's own way.
const B0 = "\u0001", B1 = "\u0002", I0 = "\u0003", I1 = "\u0004", S0 = "\u0005", S1 = "\u0006", Q = "\u0007";

function markStyles(text: string): string {
  return text
    .split("\n")
    .map((line) => {
      const h = /^#{1,6}\s+(.+)$/.exec(line);
      if (h) return `${B0}${h[1].replace(/\*\*|__/g, "").trim()}${B1}`;
      const q = /^[ \t]*>[ \t]?(.*)$/.exec(line);
      return q ? `${Q}${q[1]}` : line;
    })
    .join("\n")
    .replace(/\*\*(.+?)\*\*/g, `${B0}$1${B1}`)
    .replace(/__(?=\S)(.+?)__/g, `${B0}$1${B1}`)
    .replace(/~~(.+?)~~/g, `${S0}$1${S1}`)
    .replace(/(^|[^\w*])\*(?=\S)([^*\n]+?)\*(?![\w*])/g, (m, pre: string, inner: string) => (/\s$/.test(inner) ? m : `${pre}${I0}${inner}${I1}`))
    .replace(/(^|[^\w])_(?=\S)([^_\n]+?)_(?!\w)/g, (m, pre: string, inner: string) => (/\s$/.test(inner) ? m : `${pre}${I0}${inner}${I1}`));
}

const LINK = /\[([^\]]+)\]\((https?:[^)\s]+)\)/g;

export function formatForChannel(markdown: string, channel: FormatChannel): string {
  // Markdown hard breaks ("two spaces + newline") show up as stray spaces in chat apps.
  const text = markStyles(base(markdown).replace(/[ \t]+\n/g, "\n").replace(/[ \t]+$/, ""));
  if (channel === "telegram") {
    const html = escapeHtml(text)
      .replace(new RegExp(`${B0}([^]*?)${B1}`, "g"), "<b>$1</b>")
      .replace(new RegExp(`${I0}([^]*?)${I1}`, "g"), "<i>$1</i>")
      .replace(new RegExp(`${S0}([^]*?)${S1}`, "g"), "<s>$1</s>")
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(LINK, '<a href="$2">$1</a>');
    // Consecutive quoted lines become one <blockquote>.
    return html.replace(new RegExp(`(?:^${Q}.*(?:\\n|$))+`, "gm"), (block) => {
      const body = block.replace(/\n$/, "").split("\n").map((l) => l.slice(1)).join("\n");
      return `<blockquote>${body}</blockquote>${block.endsWith("\n") ? "\n" : ""}`;
    });
  }
  if (channel === "whatsapp") {
    return text
      .replace(new RegExp(`${B0}([^]*?)${B1}`, "g"), (_m, b: string) => `*${b.trim()}*`)
      .replace(new RegExp(`${I0}([^]*?)${I1}`, "g"), "_$1_")
      .replace(new RegExp(`${S0}([^]*?)${S1}`, "g"), "~$1~")
      .replace(new RegExp(`^${Q}`, "gm"), "> ")
      .replace(LINK, "$1: $2");
  }
  return text
    .replace(new RegExp(`${B0}([^]*?)${B1}`, "g"), (_m, b: string) => unicodeBold(b))
    .replace(new RegExp(`${I0}([^]*?)${I1}`, "g"), (_m, i: string) => unicodeItalic(i))
    .replace(new RegExp(`${S0}([^]*?)${S1}`, "g"), (_m, x: string) => unicodeStrike(x))
    .replace(new RegExp(`^${Q}`, "gm"), "▎ ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(LINK, "$1: $2");
}

/** Telegram HTML failed? Send the same text without tags. */
export function stripTelegramHtml(html: string): string {
  return html.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

const TOPICS: ReadonlyArray<[string, RegExp]> = [
  ["Partnership / collaboration", /\b(partner(ship)?|collab(oration|orate)?|tie[- ]?up|reseller|franchise|joint venture)\b/i],
  ["Careers / internship", /\b(job|career|hiring|vacanc|internship|intern|resume|cv|fresher)\w*/i],
  ["AI agents / automation", /\b(ai agent|chat ?bot|automation|automate|voice (ai|agent|bot)|llm|rag|whatsapp bot)\b/i],
  ["Website / app development", /\b(website|web ?site|web app|mobile app|android|ios app|e-?commerce|landing page|app development|develop(ment)? an? app)\b/i],
  ["Software / ERP / CRM", /\b(erp|crm|software|saas|portal|dashboard|billing system|hospital system|school (erp|software))\b/i],
  ["Digital marketing / SEO", /\b(seo|digital marketing|social media marketing|ads|branding|logo)\b/i],
  ["Quotation / pricing", /\b(quot(e|ation)|price|pricing|cost|budget|rate|charges|how much)\b/i],
  ["Consultation", /\b(consultation|meeting|call me|discuss (a|my) project)\b/i],
];

export type LeadSignal = { qualified: boolean; topic: string | null; email: string | null; phone: string | null };

/**
 * A chat becomes an Admin enquiry only when it shows real interest: a business
 * topic, plus either 3+ messages from the person, a long formal message, or
 * contact details. Greetings and chit-chat never create enquiries.
 */
export function channelLeadSignal(inbound: ReadonlyArray<string>): LeadSignal {
  const all = inbound.join("\n");
  const hit = TOPICS.find(([, re]) => re.test(all));
  // A pricing question alone is weaker than a concrete need; prefer the concrete topic.
  const concrete = TOPICS.filter(([name]) => name !== "Quotation / pricing" && name !== "Consultation").find(([, re]) => re.test(all));
  const topic = (concrete ?? hit)?.[0] ?? null;
  const email = /[\w.+-]+@[\w-]+(\.[\w-]+)+/.exec(all)?.[0] ?? null;
  const phone = /(?:\+?91[\s-]?)?[6-9]\d{9}\b/.exec(all)?.[0] ?? null;
  const longest = Math.max(0, ...inbound.map((m) => m.length));
  const engaged = inbound.length >= 3 || longest >= 160 || Boolean(email || phone);
  return { qualified: Boolean(topic) && engaged, topic, email, phone };
}
