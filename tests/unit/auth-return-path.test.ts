import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveReturnPath } from "../../src/lib/auth/safe-next";

// Signing in from an agreement link must land back on that agreement, even when
// the OAuth provider drops the ?next= query and only the backup cookie survives.
test("explicit next wins", () => {
  assert.equal(resolveReturnPath("/agreement/abc", "/agreement/zzz"), "/agreement/abc");
});
test("missing or home next falls back to the saved return cookie", () => {
  assert.equal(resolveReturnPath(null, encodeURIComponent("/agreement/abc_123")), "/agreement/abc_123");
  assert.equal(resolveReturnPath("/", "/agreement/abc"), "/agreement/abc");
});
test("unsafe cookie values are ignored", () => {
  assert.equal(resolveReturnPath(null, "https://evil.example"), "/");
  assert.equal(resolveReturnPath(null, "//evil.example"), "/");
  assert.equal(resolveReturnPath(null, undefined), "/");
});
