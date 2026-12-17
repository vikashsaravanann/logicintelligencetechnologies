import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compactConversationTurns } from "../../src/lib/logic/compaction";
import { verifyMagicBytes } from "../../src/lib/storage/magic-bytes";
import { checkRateLimit, rateLimitHeaders } from "../../src/lib/ai/rate-limit";
import { resolveLogicTheme } from "../../src/features/logic-ai/logic-theme";
import { scrubSentryEvent } from "../../src/lib/observability/sentry-scrub";
import { createQStashVerifiedHandler } from "../../src/lib/qstash/signature";

test("compaction: 400K compacts earlier than 1M and preserves summary of dropped turns", () => {
  const turns = Array.from({ length: 12 }, (_, i) => ({
    role: i % 2 === 0 ? ("user" as const) : ("assistant" as const),
    content: `Turn ${i}: ` + "alpha ".repeat(110),
  }));

  const c400 = compactConversationTurns(turns, "400k");
  const c1m = compactConversationTurns(turns, "1m");

  assert.ok(c400.compactedCount > 0, "400K should compact long conversation");
  assert.ok(c400.summary.includes("COMPACTED EARLIER CONVERSATION"));
  assert.ok(c400.summary.includes("400K mode"));
  assert.ok(c1m.turns.length >= c400.turns.length, "1M retains at least as many verbatim turns as 400K");
});

test("magic-bytes: validates genuine headers and rejects spoofed binaries", () => {
  assert.equal(verifyMagicBytes("pdf", Buffer.from("%PDF-1.7\n"), "pdf"), null);
  assert.ok(verifyMagicBytes("pdf", Buffer.from("MZ\x90\x00"), "pdf"));

  assert.equal(verifyMagicBytes("docx", Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14]), "docx"), null);
  assert.ok(verifyMagicBytes("docx", Buffer.from("not-a-zip"), "docx"));

  assert.equal(verifyMagicBytes("image", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "png"), null);
  assert.equal(verifyMagicBytes("image", Buffer.from([0xff, 0xd8, 0xff, 0xe0]), "jpg"), null);
  assert.equal(verifyMagicBytes("image", Buffer.from("RIFF\x00\x00\x00\x00WEBP"), "webp"), null);
  assert.ok(verifyMagicBytes("image", Buffer.from("<svg><script>alert(1)</script></svg>"), "png"));

  assert.equal(verifyMagicBytes("text", Buffer.from("hello world"), "txt"), null);
  assert.ok(verifyMagicBytes("text", Buffer.from([0x00, 0x01, 0x02]), "txt"));
});

test("rate-limit: emits Retry-After and X-RateLimit-* headers when exhausted", async () => {
  const key = `test-rl-${Date.now()}`;
  const first = await checkRateLimit(key, 2, 60_000);
  const second = await checkRateLimit(key, 2, 60_000);
  const third = await checkRateLimit(key, 2, 60_000);

  assert.equal(first.allowed, true);
  assert.equal(first.remaining, 1);
  assert.equal(second.allowed, true);
  assert.equal(second.remaining, 0);
  assert.equal(third.allowed, false);

  const hdrs = rateLimitHeaders(third);
  assert.equal(hdrs["X-RateLimit-Limit"], "2");
  assert.equal(hdrs["X-RateLimit-Remaining"], "0");
  assert.ok(Number(hdrs["Retry-After"]) >= 1);
});

test("theme resolver: resolves system, light, and dark cleanly", () => {
  assert.equal(resolveLogicTheme("light", true), "light");
  assert.equal(resolveLogicTheme("dark", false), "dark");
  assert.equal(resolveLogicTheme("system", true), "dark");
  assert.equal(resolveLogicTheme("system", false), "light");
});

test("Sentry scrubber removes request PII and message contents while keeping safe identifiers", () => {
  const event = scrubSentryEvent({
    request: {
      url: "https://example.test/api/logic/chat?token=private",
      headers: {
        authorization: "Bearer secret",
        cookie: "session=secret",
        "x-api-key": "private",
        "x-request-id": "req_123",
        "user-agent": "Tauri/2.0 (Macintosh; Intel Mac OS X)",
      },
      data: { message: "private user prompt", otp: "123456" },
      query_string: "token=private",
      cookies: { session: "secret" },
    },
    user: { id: "user_123", email: "private@example.test" },
    tags: { plan_tier: "max", arbitrary: "private" },
    message: "private error",
    extra: { paymentSignature: "private" },
    exception: { values: [{ type: "Error", value: "private provider response" }] },
    breadcrumbs: [{ message: "private crumb", data: { prompt: "private" } }],
  });

  assert.equal(event.request?.url, "/api/logic/chat");
  assert.deepEqual(event.request?.headers, { "x-request-id": "req_123" });
  assert.equal(event.request?.data, undefined);
  assert.equal(event.request?.query_string, undefined);
  assert.deepEqual(event.user, { id: "user_123" });
  assert.deepEqual(event.tags, {
    plan_tier: "max",
    feature: "logic-chat",
    surface: "web",
    route: "/api/logic/chat",
    platform: "macos-dmg",
    request_id: "req_123",
  });
  assert.equal(event.message, undefined);
  assert.deepEqual(event.extra, {});
  assert.equal(event.exception?.values?.[0]?.value, "[redacted]");
  assert.deepEqual(event.breadcrumbs?.[0]?.data, {});
});

test("QStash job handler rejects unsigned direct requests", async () => {
  const handler = createQStashVerifiedHandler(
    "/api/jobs/test",
    "https://www.logicintelligencetechnologies.in",
    { devMode: false },
    async () => new Response("executed"),
  );
  const response = await handler(new Request("https://attacker.invalid/api/jobs/test", { method: "POST" }));
  assert.equal(response.status, 401);
  assert.equal(await response.text(), "Unauthorized");
});

test("response-ready jobs retry unknown presence and await web-push delivery", () => {
  const route = readFileSync("src/app/api/jobs/response-ready/route.ts", "utf8");
  const dispatcher = readFileSync("src/lib/notifications/dispatch.ts", "utf8");

  assert.match(route, /result === "unknown"[\s\S]*status: 503/);
  assert.match(dispatcher, /if \(awaitWebPushDelivery\) \{\s*await deliverWebPush\(\);/);
  assert.match(dispatcher, /if \(!awaitWebPushDelivery \|\| !channels\.includes\("web_push"\)\)/);
});
