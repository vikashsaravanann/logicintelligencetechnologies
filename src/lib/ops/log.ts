/**
 * Structured JSON logs for API routes (one line per event, readable in Vercel logs).
 * Secrets and personal details are masked before anything is written.
 */
type Level = "info" | "warn" | "error";

const SECRET_KEYS = /pass(word)?|secret|token|authorization|api[_-]?key|cookie|otp|signature/i;

function redactValue(v: unknown, depth = 0): unknown {
  if (typeof v === "string") {
    return v
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]")
      .replace(/\b(?:lsi_live_|lit_sk_|sk-|gsk_|eyJ)[A-Za-z0-9._-]{10,}\b/g, "[secret]")
      .replace(/(?:\+?\d[\s-]?){10,16}/g, "[number]")
      .slice(0, 2000);
  }
  if (Array.isArray(v)) return depth > 3 ? "[array]" : v.slice(0, 20).map((x) => redactValue(x, depth + 1));
  if (v && typeof v === "object") {
    if (depth > 3) return "[object]";
    return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, SECRET_KEYS.test(k) ? "[redacted]" : redactValue(x, depth + 1)]));
  }
  return v;
}

export function log(level: Level, event: string, fields: Record<string, unknown> = {}): void {
  const err = fields.error instanceof Error ? { name: fields.error.name, message: fields.error.message, stack: fields.error.stack?.split("\n").slice(0, 6).join("\n") } : fields.error;
  const line = JSON.stringify({ ts: new Date().toISOString(), level, event, env: process.env.VERCEL_ENV ?? "local", ...(redactValue({ ...fields, error: err }) as object) });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

/** Time a block and log its duration with the outcome. */
export async function timed<T>(event: string, fields: Record<string, unknown>, fn: () => Promise<T>): Promise<T> {
  const start = Date.now();
  try {
    const out = await fn();
    log("info", event, { ...fields, ms: Date.now() - start, ok: true });
    return out;
  } catch (error) {
    log("error", event, { ...fields, ms: Date.now() - start, ok: false, error });
    throw error;
  }
}

export function requestId(request: Request): string {
  return request.headers.get("x-vercel-id") ?? crypto.randomUUID();
}
