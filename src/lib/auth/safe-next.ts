/** Allow only same-origin relative paths. Reject open redirects. */
export function safeNextPath(raw: string | null | undefined, fallback = "/"): string {
  if (!raw) return fallback;
  const value = raw.trim();
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//")) return fallback;
  if (value.includes("\\")) return fallback;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return fallback;
  if (value.includes("://")) return fallback;
  if (value.length > 512) return fallback;
  return value;
}

/** Short-lived backup of the page to return to after sign-in (survives OAuth dropping ?next=). */
export const RETURN_COOKIE = "lit_return_to";

/** The explicit `next` wins; otherwise fall back to the saved return cookie; otherwise home. */
export function resolveReturnPath(next: string | null | undefined, cookieValue: string | null | undefined): string {
  const explicit = safeNextPath(next, "");
  if (explicit && explicit !== "/") return explicit;
  let saved = "";
  if (cookieValue) {
    try {
      saved = safeNextPath(decodeURIComponent(cookieValue), "");
    } catch {
      saved = "";
    }
  }
  return saved || explicit || "/";
}
