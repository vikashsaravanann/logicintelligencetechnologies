/**
 * Cleans the HTML of the Compose editor. Pure module: the server uses it before
 * anything is sent, the editor uses it for pasted text.
 *
 * The result is built new from the input: every text is escaped, and only the
 * tags below are written. The single attribute that survives is a link address
 * that starts with http, https or mailto.
 */
const TAG_NAMES: Record<string, string> = {
  p: "p", div: "p", br: "br", strong: "strong", b: "strong", em: "em", i: "em", u: "u",
  ul: "ul", ol: "ol", li: "li", a: "a", h1: "h2", h2: "h2", h3: "h2", h4: "h2",
};
/** Their content is not text of the letter and goes away with them. */
const DROP_CONTENT = new Set(["script", "style", "iframe", "object", "noscript", "noembed", "noframes", "template", "svg", "math", "head", "title", "textarea", "select", "xmp"]);
const BLOCKS = new Set(["p", "h2", "ul", "ol", "li"]);
const MAX_DEPTH = 12;

const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", colon: ":", tab: "\t", newline: "\n",
  ndash: "\u2013", mdash: "\u2014", hellip: "\u2026", rsquo: "\u2019", lsquo: "\u2018", rdquo: "\u201d", ldquo: "\u201c", bull: "\u2022", middot: "\u00b7",
};

function decode(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);?/gi, (all, body: string) => {
    if (body[0] !== "#") return NAMED[body.toLowerCase()] ?? all;
    const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
  });
}

const escape = (text: string): string =>
  text.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!).replace(/\u00a0/g, "&nbsp;");

/** The address of a link, or null when it may not be used. */
export function safeLink(raw: string): string | null {
  // Browsers ignore spaces and control characters inside an address, so they are removed before the check.
  const value = raw.replace(/[\u0000-\u0020\u007f-\u009f\u2028\u2029]/g, "");
  if (!/^(https?:\/\/|mailto:)/i.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol === "mailto:") return url.pathname.includes("@") ? url.href : null;
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname ? url.href : null;
  } catch {
    return null;
  }
}

/** The end of the tag that starts at `from`; a ">" inside quotes does not end it. */
function tagEnd(html: string, from: number): number {
  let quote = "";
  for (let i = from + 1; i < html.length; i++) {
    const char = html[i];
    if (quote) {
      if (char === quote) quote = "";
    } else if (char === ">") return i;
    else if ((char === '"' || char === "'") && /=\s*$/.test(html.slice(Math.max(from, i - 8), i))) quote = char;
  }
  return -1;
}

/** Style values for the finished email. They are fixed here and never come from the input. */
export type ComposeStyles = Partial<Record<"p" | "h2" | "ul" | "ol" | "li" | "a", string>>;

export function sanitizeComposeHtml(input: string, styles: ComposeStyles = {}): string {
  const html = String(input ?? "").replace(/\u0000/g, "");
  let out = "";
  const open: string[] = [];
  const style = (tag: string) => (styles[tag as keyof ComposeStyles] ? ` style="${escape(styles[tag as keyof ComposeStyles]!)}"` : "");
  const closeTo = (index: number) => {
    while (open.length > index) out += `</${open.pop()}>`;
  };
  const openTag = (tag: string, attributes = "") => {
    open.push(tag);
    out += `<${tag}${attributes}${style(tag)}>`;
  };
  const text = (value: string) => {
    if (value) out += escape(decode(value));
  };

  let i = 0;
  while (i < html.length) {
    const start = html.indexOf("<", i);
    if (start < 0) {
      text(html.slice(i));
      break;
    }
    text(html.slice(i, start));
    if (html.startsWith("<!--", start)) {
      const end = html.indexOf("-->", start + 4);
      i = end < 0 ? html.length : end + 3;
      continue;
    }
    const head = /^<(\/?)([a-zA-Z][^\s/>]*)/.exec(html.slice(start, start + 40));
    const end = head || html[start + 1] === "!" || html[start + 1] === "?" ? tagEnd(html, start) : -1;
    if (end < 0) {
      out += "&lt;";
      i = start + 1;
      continue;
    }
    i = end + 1;
    if (!head) continue;
    const closing = head[1] === "/";
    const name = head[2].toLowerCase();
    if (DROP_CONTENT.has(name)) {
      if (closing) continue;
      const close = new RegExp(`</${name}(?=[\\s/>])`, "ig");
      close.lastIndex = i;
      const found = close.exec(html);
      const closeEnd = found ? tagEnd(html, found.index) : -1;
      i = closeEnd < 0 ? html.length : closeEnd + 1;
      continue;
    }
    const tag = TAG_NAMES[name];
    if (!tag) continue;
    if (tag === "br") {
      if (!closing) out += "<br />";
      continue;
    }
    if (closing) {
      const at = open.lastIndexOf(tag);
      if (at >= 0) closeTo(at);
      continue;
    }
    if (open.length >= MAX_DEPTH) continue;
    if (BLOCKS.has(tag)) {
      // A paragraph inside a list item is only its text.
      if (tag === "p" && open.includes("li")) continue;
      const paragraph = open.findIndex((t) => t === "p" || t === "h2");
      if (paragraph >= 0) closeTo(paragraph);
      if (tag === "li") {
        const list = Math.max(open.lastIndexOf("ul"), open.lastIndexOf("ol"));
        if (list < 0) openTag("ul");
        else closeTo(list + 1);
      }
      openTag(tag);
      continue;
    }
    if (tag === "a") {
      const attribute = /[\s/"']href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(html.slice(start, end));
      const href = attribute ? safeLink(decode(attribute[1] ?? attribute[2] ?? attribute[3] ?? "")) : null;
      if (href && !open.includes("a")) openTag("a", ` href="${escape(href)}"`);
      continue;
    }
    openTag(tag);
  }
  closeTo(0);
  return tidy(out);
}

/** No empty elements, and no empty lines at the start, at the end, or more than one in a row. */
function tidy(html: string): string {
  let out = html;
  for (let before = ""; before !== out; ) {
    before = out;
    out = out.replace(/<(p|h2|ul|ol|li|strong|em|u|a)\b[^>]*><\/\1>/g, "");
  }
  const blank = "(?:<br />|<p\\b[^>]*>(?:\\s|&nbsp;|<br />)*</p>)";
  return out
    .replace(new RegExp(`(<p\\b[^>]*><br /></p>)(?:\\s*${blank})+`, "g"), "$1")
    .replace(new RegExp(`^(?:\\s|${blank})+`), "")
    .replace(new RegExp(`(?:\\s|${blank})+$`), "");
}

/** The words of a cleaned letter, for "is it empty?" and for the line the inbox shows. */
export function composeText(cleanHtml: string): string {
  return decode(cleanHtml.replace(/<(br|\/p|\/li|\/h2)\b[^>]*>/g, " ").replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
}
