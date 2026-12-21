/**
 * Pure helpers for the messaging channels: turn the assistant's light Markdown
 * into each app's own formatting, and decide when a chat is a real enquiry.
 */

export type FormatChannel = "telegram" | "whatsapp" | "instagram";

const BOLD_UPPER = 0x1d5d4 - 65; // 𝗔 (Mathematical Sans-Serif Bold)
const BOLD_LOWER = 0x1d5ee - 97; // 𝗮
const BOLD_DIGIT = 0x1d7ec - 48; // 𝟬

/** Unicode sans-serif bold, used where an app has no bold markup (Instagram). */
export function unicodeBold(s: string): string {
  return Array.from(s)
    .map((ch) => {
      const c = ch.charCodeAt(0);
      if (c >= 65 && c <= 90) return String.fromCodePoint(BOLD_UPPER + c);
      if (c >= 97 && c <= 122) return String.fromCodePoint(BOLD_LOWER + c);
      if (c >= 48 && c <= 57) return String.fromCodePoint(BOLD_DIGIT + c);
      return ch;
    })
    .join("");
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Common clean-up: code fences, bullets, blank lines. */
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
    if (cells.length) out.push(`• ${cells[0]}${cells.length > 1 ? `: ${cells.slice(1).join(" · ")}` : ""}`);
  }
  return out.join("\n");
}

function base(markdown: string): string {
  return tablesToBullets(markdown)
    .replace(/```[a-z]*\n?/gi, "")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function formatForChannel(markdown: string, channel: FormatChannel): string {
  // Markdown hard breaks ("two spaces + newline") show up as stray spaces in chat apps.
  const text = base(markdown).replace(/[ \t]+\n/g, "\n").replace(/[ \t]+$/, "");
  if (channel === "telegram") {
    return escapeHtml(text)
      .replace(/^#{1,6}\s+(.+)$/gm, "<b>$1</b>")
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/(^|\s)_(\S[^_]*?)_(?=\s|$|[.,!?])/g, "$1<i>$2</i>")
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>');
  }
  if (channel === "whatsapp") {
    return text
      .replace(/^#{1,6}\s+(.+)$/gm, "*$1*")
      .replace(/\*\*(.+?)\*\*/g, "*$1*")
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, "$1: $2");
  }
  return text
    .replace(/^#{1,6}\s+(.+)$/gm, (_m, h: string) => unicodeBold(h))
    .replace(/\*\*(.+?)\*\*/g, (_m, b: string) => unicodeBold(b))
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, "$1: $2");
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
