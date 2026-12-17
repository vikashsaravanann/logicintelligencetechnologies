import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { redisCredentials } from "../../src/lib/ai/redis";

// The limiter fails closed in production without Upstash (see
// request-guard-runtime.test.ts), so a missing config blocks every limited
// route. Admin status must say so instead of failing silently.
test("admin status reports whether Upstash is configured", () => {
  const checks = fs.readFileSync("src/lib/status/config-checks.ts", "utf8");
  assert.ok(checks.includes("checks.rateLimit"));
  for (const name of [
    "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    "KV_REST_API_URL",
    "KV_REST_API_TOKEN",
    "KA_KV_REST_API_URL",
    "KA_KV_REST_API_TOKEN",
  ]) {
    assert.ok(checks.includes(name), `status check ignores ${name}`);
  }
});

test("the Redis client accepts the project's KA-prefixed Vercel integration pair", () => {
  const names = [
    "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    "KV_REST_API_URL",
    "KV_REST_API_TOKEN",
    "KA_KV_REST_API_URL",
    "KA_KV_REST_API_TOKEN",
  ];
  const previous = new Map(names.map((name) => [name, process.env[name]]));
  try {
    for (const name of names) delete process.env[name];
    process.env.KA_KV_REST_API_URL = "https://example.upstash.io";
    process.env.KA_KV_REST_API_TOKEN = "test-token";
    assert.deepEqual(redisCredentials(), {
      url: "https://example.upstash.io",
      token: "test-token",
    });
  } finally {
    for (const name of names) {
      const value = previous.get(name);
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});
