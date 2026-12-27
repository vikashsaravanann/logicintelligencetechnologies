/**
 * "Logic Intelligence Technologies" stands on one line wherever it is shown
 * (decision of 27 December 2026). Page code writes it with `&nbsp;`; texts that
 * come from data go through `oneLineText`, finished email HTML through
 * `oneLineName`. In a large heading the class `lit-name` fits it to the screen.
 */
const NAME = /(Logic)\s+(Intelligence)\s+(Technologies)/gi;

/** For a text that a page shows: joins the three words with spaces that never break. */
export function oneLineText<T>(text: T): T {
  return (typeof text === "string" ? text.replace(NAME, "$1\u00a0$2\u00a0$3") : text) as T;
}

/**
 * The same for finished HTML. Only the visible text changes: tags with their
 * attributes, styles, scripts and the title stay as they are.
 */
export function oneLineName(html: string): string {
  return html.replace(/<(style|script|title)\b[\s\S]*?<\/\1>|<[^>]*>|[^<]+/gi, (part) => (part.startsWith("<") ? part : part.replace(NAME, "$1&nbsp;$2&nbsp;$3")));
}

/** Does this text contain the company name? Such a title gets a size at which the name fits on one line. */
export const hasCompanyName = (text: unknown): boolean => typeof text === "string" && /Logic\s+Intelligence\s+Technologies/i.test(text);
