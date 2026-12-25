/**
 * "Retry" replaces the last answer. That is only right when the question being
 * retried is the last one saved. If sending failed before the question was
 * saved, the last saved answer belongs to an earlier question and must stay.
 */
export type RetryRow = { id: string; role: "user" | "assistant"; content: string };

/** `rows` are newest first. */
export function resolveRetry(rows: readonly RetryRow[], message: string): { isRetry: boolean; replaceId: string | null } {
  const [last, previous] = rows;
  if (last?.role === "user") return { isRetry: last.content === message, replaceId: null };
  if (last?.role === "assistant" && previous?.role === "user" && previous.content === message) {
    return { isRetry: true, replaceId: last.id };
  }
  return { isRetry: false, replaceId: null };
}
