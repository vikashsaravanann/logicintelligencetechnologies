/**
 * The sentence shown when an action fails. On the live site the framework replaces the text of an error thrown on the
 * server with a technical notice; people then see the plain fallback instead of that notice.
 */
export function errorText(error: unknown, fallback: string): string {
  const message = typeof (error as { message?: unknown } | null)?.message === "string" ? (error as { message: string }).message.trim() : "";
  return !message || /Server Components render|omitted in production|NEXT_|Failed to fetch|Load failed|NetworkError/i.test(message) ? fallback : message;
}
