/**
 * Lightweight per-provider Circuit Breaker (Closed -> Open -> Half-Open).
 * Prevents repeated timeouts against an unhealthy upstream dependency from
 * blocking request threads across the application.
 */

export type CircuitState = "closed" | "open" | "half_open";

interface BreakerRecord {
  failures: number;
  openedAt: number | null;
  halfOpenProbeInFlight: boolean;
}

const FAILURE_THRESHOLD = 3;
const OPEN_COOLDOWN_MS = 30_000;

const breakers = new Map<string, BreakerRecord>();

function getRecord(key: string): BreakerRecord {
  let rec = breakers.get(key);
  if (!rec) {
    rec = { failures: 0, openedAt: null, halfOpenProbeInFlight: false };
    breakers.set(key, rec);
  }
  return rec;
}

export function getCircuitState(key: string, now = Date.now()): CircuitState {
  const rec = getRecord(key);
  if (rec.openedAt === null) return "closed";
  if (now - rec.openedAt < OPEN_COOLDOWN_MS) return "open";
  return "half_open";
}

export function canAttemptCircuit(key: string, now = Date.now()): boolean {
  const rec = getRecord(key);
  const state = getCircuitState(key, now);
  if (state === "closed") return true;
  if (state === "open") return false;
  if (rec.halfOpenProbeInFlight) return false;
  rec.halfOpenProbeInFlight = true;
  return true;
}

export function recordCircuitSuccess(key: string): void {
  const rec = getRecord(key);
  rec.failures = 0;
  rec.openedAt = null;
  rec.halfOpenProbeInFlight = false;
}

export function recordCircuitFailure(key: string, now = Date.now()): void {
  const rec = getRecord(key);
  rec.halfOpenProbeInFlight = false;
  rec.failures += 1;
  if (rec.failures >= FAILURE_THRESHOLD) {
    rec.openedAt = now;
  }
}

export function resetCircuitForTests(key?: string): void {
  if (key) {
    breakers.delete(key);
  } else {
    breakers.clear();
  }
}
