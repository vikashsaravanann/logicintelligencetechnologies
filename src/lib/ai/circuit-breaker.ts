/**
 * Distributed + In-Process 3-State Circuit Breaker (Closed -> Open -> Half-Open).
 * Preserves synchronous `canAttemptCircuit` compatibility while supporting
 * Redis-backed shared breaker coordination across serverless workers.
 */

import { redis } from "@/lib/ai/redis";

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
  if (redis) void redis.del(`lit:cb:${key}`).catch(() => undefined);
}

export function recordCircuitFailure(key: string, now = Date.now()): void {
  const rec = getRecord(key);
  rec.halfOpenProbeInFlight = false;
  rec.failures += 1;
  if (rec.failures >= FAILURE_THRESHOLD) {
    rec.openedAt = now;
    if (redis) void redis.set(`lit:cb:${key}`, rec, { ex: 120 }).catch(() => undefined);
  }
}

export async function canAttemptCircuitDistributed(key: string, now = Date.now()): Promise<boolean> {
  if (!canAttemptCircuit(key, now)) return false;
  if (!redis) return true;
  try {
    const remote = await redis.get<BreakerRecord>(`lit:cb:${key}`);
    if (!remote?.openedAt) return true;
    return now - remote.openedAt >= OPEN_COOLDOWN_MS;
  } catch {
    return true;
  }
}

export function resetCircuitForTests(key?: string): void {
  if (key) breakers.delete(key);
  else breakers.clear();
}
