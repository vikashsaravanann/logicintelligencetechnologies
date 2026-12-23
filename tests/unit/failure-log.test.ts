import assert from "node:assert/strict";
import test from "node:test";
import { founderAlertText } from "../../src/lib/notify/founder-alerts";
import { cleanErrorMessage, failureAlertKey } from "../../src/lib/ops/failure-pure";

test("a failure alert names the area and the error", () => {
  const t = founderAlertText({ kind: "failure", area: "WhatsApp reply", message: "timeout after 30 s" });
  assert.match(t, /^⚠️ Something failed: WhatsApp reply/);
  assert.match(t, /Error: timeout after 30 s/);
});

test("one alert per area per hour (Asia/Kolkata hour)", () => {
  const a = failureAlertKey("cashfree-webhook", new Date("2026-12-23T10:35:00Z")); // 16:05 IST
  const b = failureAlertKey("cashfree-webhook", new Date("2026-12-23T11:25:00Z")); // 16:55 IST
  const c = failureAlertKey("cashfree-webhook", new Date("2026-12-23T11:35:00Z")); // 17:05 IST
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.notEqual(a, failureAlertKey("email-outbox", new Date("2026-12-23T10:35:00Z")));
});

test("secrets and long text are removed from error messages", () => {
  const m = cleanErrorMessage(new Error("401 for Bearer sk_live_abcdef1234567890 at https://api.x.in/v1?key=AIzaSyABCDEFGHIJKLMNOPQRSTUVWX&x=1 " + "y".repeat(500)));
  assert.ok(!m.includes("sk_live_abcdef1234567890"));
  assert.ok(!m.includes("AIzaSyABCDEFGHIJKLMNOPQRSTUVWX"));
  assert.match(m, /Bearer \[hidden\]/);
  assert.ok(m.length <= 300);
  assert.equal(cleanErrorMessage("plain"), "plain");
  assert.equal(cleanErrorMessage(undefined), "unknown error");
});
