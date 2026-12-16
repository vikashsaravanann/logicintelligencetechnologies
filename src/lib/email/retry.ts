const BACKOFF_MS = [0, 60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000] as const;
export const EMAIL_MAX_ATTEMPTS = 5;

export function nextAttemptAt(attemptCount: number, now = Date.now(), jitterMs = 0): Date {
  const index = Math.min(Math.max(attemptCount, 0), BACKOFF_MS.length - 1);
  const safeJitter = Number.isFinite(jitterMs) ? Math.max(0, Math.min(5_000, Math.floor(jitterMs))) : 0;
  return new Date(now + BACKOFF_MS[index] + safeJitter);
}

export function edgeRetryJitterMs(): number {
  return Math.floor(Math.random() * 5_000);
}

export function isExhausted(attemptCount: number): boolean {
  return attemptCount >= EMAIL_MAX_ATTEMPTS;
}
