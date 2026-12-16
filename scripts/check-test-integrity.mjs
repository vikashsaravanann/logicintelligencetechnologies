#!/usr/bin/env node
/**
 * Deterministic Test-Integrity CI Guard (`scripts/check-test-integrity.mjs`).
 * Ensures critical security, billing, and governance test suites remain intact
 * and are never replaced by empty or assertion-free files.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const CRITICAL_SUITES = [
  "tests/unit/financial-properties.test.ts",
  "tests/unit/lang-stack-and-speech.test.ts",
  "tests/unit/logic-workspace-round6.test.ts",
  "tests/security/governance-and-security.test.ts",
  "tests/simulations/logic-scenarios.test.ts",
];

let failed = false;
for (const rel of CRITICAL_SUITES) {
  const abs = join(process.cwd(), rel);
  if (!existsSync(abs)) {
    console.error(`[FAIL] Critical test suite missing: ${rel}`);
    failed = true;
    continue;
  }
  const src = readFileSync(abs, "utf8");
  const testCount = (src.match(/\btest\s*\(/g) ?? []).length;
  const assertCount = (src.match(/\bassert\./g) ?? []).length;
  if (testCount === 0 || assertCount === 0) {
    console.error(`[FAIL] Weakened or empty critical test suite: ${rel} (tests=${testCount}, asserts=${assertCount})`);
    failed = true;
  } else {
    console.log(`[PASS] ${rel} (tests=${testCount}, asserts=${assertCount})`);
  }
}

if (failed) process.exit(1);
console.log("TEST_INTEGRITY_PASSED");
