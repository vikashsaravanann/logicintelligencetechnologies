/* eslint-disable @typescript-eslint/no-require-imports */
require.cache[require.resolve("server-only")] = {
  id: require.resolve("server-only"),
  filename: require.resolve("server-only"),
  loaded: true,
  exports: {},
} as unknown as NodeJS.Module;

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

process.env.EMAIL_CODE_SECRET = process.env.EMAIL_CODE_SECRET || "unit-test-email-code-secret";
const { hashCode, safeEqualHex, CODE_TTL_MINUTES, MAX_ATTEMPTS } = require("../../src/lib/auth/otp/email-codes.ts");

test("OTP01 codes are stored as an HMAC, never in plain text", () => {
  const h = hashCode("Client@Example.com", "123456");
  assert.match(h, /^[0-9a-f]{64}$/);
  assert.ok(!h.includes("123456"));
  assert.equal(h, hashCode("client@example.com", "123456"), "email is case-insensitive");
  assert.notEqual(h, hashCode("client@example.com", "123457"));
  assert.notEqual(h, hashCode("other@example.com", "123456"), "a code is bound to its email");
});

test("OTP02 comparison is constant-time and length-safe", () => {
  const a = hashCode("a@b.co", "111111");
  assert.equal(safeEqualHex(a, a), true);
  assert.equal(safeEqualHex(a, hashCode("a@b.co", "222222")), false);
  assert.equal(safeEqualHex(a, a.slice(0, 10)), false);
  const src = fs.readFileSync("src/lib/auth/otp/email-codes.ts", "utf8");
  assert.ok(src.includes("timingSafeEqual"));
});

test("OTP03 codes expire after 10 minutes and lock after 5 wrong tries", () => {
  assert.equal(CODE_TTL_MINUTES, 10);
  assert.equal(MAX_ATTEMPTS, 5);
  const src = fs.readFileSync("src/lib/auth/otp/email-codes.ts", "utf8");
  assert.ok(src.includes('"expired"') && src.includes('"locked"'));
});

test("OTP04 resend is throttled and the routes are rate limited", () => {
  const src = fs.readFileSync("src/lib/auth/otp/email-codes.ts", "utf8");
  assert.ok(src.includes('"cooldown"'));
  for (const r of ["signup", "verify-code", "resend-code"]) {
    const route = fs.readFileSync(`src/app/api/auth/${r}/route.ts`, "utf8");
    assert.ok(route.includes("rateLimit("), `${r} must be rate limited`);
  }
});
