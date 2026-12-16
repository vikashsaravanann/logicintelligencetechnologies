/**
 * OWASP Password Storage & Anti-Enumeration Policy Helper.
 * Enforces Argon2id minimum parameters (19 MiB = 19456 KiB, t=2, p=1),
 * constant-time token/digest comparisons, and identical external error copy
 * for invalid credentials vs unknown emails.
 */
import { timingSafeEqual } from "node:crypto";

export const OWASP_ARGON2ID_BASELINE = {
  algorithm: "argon2id" as const,
  memoryKiB: 19_456, // 19 MiB
  iterations: 2,
  parallelism: 1,
} as const;

export const UNIFORM_LOGIN_ERROR = "Email or password is incorrect.";

export function verifyConstantTimeDigest(expectedHex: string, actualHex: string): boolean {
  const a = Buffer.from(expectedHex, "utf8");
  const b = Buffer.from(actualHex, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Check whether a stored PHC Argon2id hash meets OWASP 2026 minimum memory & iteration floor. */
export function needsArgon2idRehash(phcHash: string): boolean {
  if (!phcHash.startsWith("$argon2id$")) return true;
  const mMatch = /m=(\d+)/.exec(phcHash);
  const tMatch = /t=(\d+)/.exec(phcHash);
  const pMatch = /p=(\d+)/.exec(phcHash);
  const mem = mMatch ? Number(mMatch[1]) : 0;
  const iter = tMatch ? Number(tMatch[1]) : 0;
  const par = pMatch ? Number(pMatch[1]) : 0;
  return mem < OWASP_ARGON2ID_BASELINE.memoryKiB || iter < OWASP_ARGON2ID_BASELINE.iterations || par < OWASP_ARGON2ID_BASELINE.parallelism;
}
