require.cache[require.resolve("server-only")] = { id: require.resolve("server-only"), filename: require.resolve("server-only"), loaded: true, exports: {} } as unknown as NodeModule;
import assert from "node:assert/strict";
import test from "node:test";

test("google health check refuses callers without the cron secret", async () => {
  process.env.CRON_SECRET = "x".repeat(32);
  const { GET } = require("../../src/app/api/cron/google-health/route") as typeof import("../../src/app/api/cron/google-health/route");
  const none = await GET(new Request("https://example.test/api/cron/google-health"));
  assert.equal(none.status, 401);
  const wrong = await GET(new Request("https://example.test/api/cron/google-health", { headers: { authorization: "Bearer wrong" } }));
  assert.equal(wrong.status, 401);
  delete process.env.CRON_SECRET;
});
