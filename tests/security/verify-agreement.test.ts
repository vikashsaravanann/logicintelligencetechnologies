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

const { SHA256_HEX, maskName, findIssuedDocument } = require("../../src/lib/agreements/verify-hash.ts");

test("VA01 only 64 lowercase hex characters count as a SHA-256 digest", () => {
  assert.ok(SHA256_HEX.test("a".repeat(64)));
  assert.ok(!SHA256_HEX.test("a".repeat(63)));
  assert.ok(!SHA256_HEX.test("a".repeat(65)));
  assert.ok(!SHA256_HEX.test("g".repeat(64)));
  assert.ok(!SHA256_HEX.test("12345"));
});

test("VA02 malformed input is rejected before any database lookup", async () => {
  assert.equal(await findIssuedDocument("not-a-hash"), null);
  assert.equal(await findIssuedDocument("1234567890"), null);
  assert.equal(await findIssuedDocument(""), null);
});

test("VA03 signer names are masked", () => {
  assert.equal(maskName("Vikash Saravanan"), "V****h S.");
  assert.equal(maskName("Al"), "A*");
  assert.equal(maskName(null), null);
  assert.equal(maskName("   "), null);
});

test("VA04 verification only accepts signed records and never trusts the format alone", () => {
  const src = fs.readFileSync("src/lib/agreements/verify-hash.ts", "utf8");
  assert.ok(src.includes('.eq("sha256_hash", hash)'), "exact match on the stored digest");
  assert.ok(src.includes('.eq("status", "signed")'), "drafts and unsigned agreements never verify");
  const client = fs.readFileSync("src/app/(marketing)/verify/verify-client.tsx", "utf8");
  assert.ok(client.includes("/api/agreements/verify"), "the page must ask the server, not decide locally");
});

test("VA05 the verify API is rate limited and returns the same answer for every unknown digest", () => {
  const src = fs.readFileSync("src/app/api/agreements/verify/route.ts", "utf8");
  assert.ok(src.includes("rateLimit("));
  assert.ok(src.includes("{ verified: false }"));
});
