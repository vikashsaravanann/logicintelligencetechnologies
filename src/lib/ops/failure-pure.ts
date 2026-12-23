/** Pure helpers for LIT's own failure log. No network or database access here. */

const SECRET_PATTERNS: ReadonlyArray<[RegExp, string]> = [
  [/\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/g, "Bearer [hidden]"],
  [/([?&](?:key|token|secret|signature|sig|access_token|api_key)=)[^&\s]+/gi, "$1[hidden]"],
  [/\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{8,}\b/g, "[hidden]"],
  [/\bAIza[0-9A-Za-z_-]{20,}\b/g, "[hidden]"],
  [/\b(?:gsk|lsi_live|EAA[A-Za-z0-9]{4})[A-Za-z0-9_]{12,}\b/g, "[hidden]"],
  [/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}\b/g, "[hidden]"],
];

/** A short, secret-free message for the log and the founder alert. */
export function cleanErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : error == null ? "" : String(error);
  let m = raw.replace(/\s+/g, " ").trim();
  for (const [re, to] of SECRET_PATTERNS) m = m.replace(re, to);
  if (!m) return "unknown error";
  return m.length > 300 ? `${m.slice(0, 297)}…` : m;
}

/** One founder alert per area per Asia/Kolkata hour. */
export function failureAlertKey(area: string, now: Date): string {
  const ist = new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 13); // YYYY-MM-DDTHH in IST
  return `failure:${area}:${ist}`;
}
