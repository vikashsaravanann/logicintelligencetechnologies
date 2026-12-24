// The Next.js guard is not needed in the plain Node.js test runner.
require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.test";
process.env.SUPABASE_SERVICE_ROLE_KEY = "service";
process.env.GROQ_API_KEY = "engine";
for (const name of ["UPSTASH_REDIS_REST_URL", "KV_REST_API_URL", "KA_KV_REST_API_URL"]) delete process.env[name];

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { splitUsage } from "../../src/lib/logic/usage-split";
import { summarizeAiActivity } from "../../src/lib/admin/ai-live";

type Saved = Record<string, unknown>;
const KEY = "lsi_live_" + "a".repeat(64);
const USER = "11111111-1111-4111-8111-111111111111";
const world = { email: "dev@example.com", revoked: false, engineDown: false, weekTokens: 0, saved: [] as Saved[], counted: [] as Saved[] };
const realFetch = globalThis.fetch;
const reply = (data: unknown, status = 200) => new Response(data === null ? null : JSON.stringify(data), { status, headers: { "content-type": "application/json", "content-range": "0-0/0" } });

/** Stands in for the database and the AI engine. */
async function fakeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = input instanceof Request ? input : null;
  const url = String(request ? request.url : input);
  const body = init?.body ?? (request ? await request.text() : "");
  if (url.includes("api.groq.com")) {
    if (url.endsWith("/models")) return reply({ data: [{ id: "openai/gpt-oss-20b" }] });
    if (world.engineDown) return reply({ error: "down" }, 500);
    const events = [{ choices: [{ delta: { content: "Hello" } }] }, { choices: [], usage: { total_tokens: 1300, prompt_tokens: 1000, prompt_tokens_details: { cached_tokens: 400 } } }];
    return new Response(events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("") + "data: [DONE]\n\n", { headers: { "content-type": "text/event-stream" } });
  }
  if (!url.startsWith("https://db.test")) throw new Error(`Unexpected request to ${url}`);
  if (url.includes("/auth/v1/admin/users/")) return reply({ id: USER, email: world.email, email_confirmed_at: "2026-01-01T00:00:00Z", user_metadata: {}, app_metadata: {}, aud: "authenticated", created_at: "2026-01-01T00:00:00Z" });
  if (url.includes("/rpc/logic_record_usage")) { world.saved.push(JSON.parse(String(body))); return reply(null, 204); }
  if (url.includes("/rpc/logic_increment_usage")) { world.counted.push(JSON.parse(String(body))); return reply(null, 204); }
  if (url.includes("/rpc/")) return reply(null, 204);
  if (url.includes("/logic_api_keys")) return reply([{ id: "22222222-2222-4222-8222-222222222222", user_id: USER, requests: 57, scopes: ["messages"], expires_at: null, revoked_at: world.revoked ? "2026-12-01T00:00:00Z" : null }]);
  if (url.includes("/logic_usage_daily")) return reply([{ messages: 1, tokens: world.weekTokens }]);
  return reply([]);
}

/* eslint-disable @typescript-eslint/no-require-imports */
const chat = require("../../src/app/api/v1/chat/route") as typeof import("../../src/app/api/v1/chat/route");
const messages = require("../../src/app/api/v1/messages/route") as typeof import("../../src/app/api/v1/messages/route");
/* eslint-enable @typescript-eslint/no-require-imports */

const post = (route: { POST: (r: Request) => Promise<Response> }, body: unknown) =>
  route.POST(new Request("https://lit.test/api/v1", { method: "POST", headers: { authorization: `Bearer ${KEY}`, "content-type": "application/json" }, body: JSON.stringify(body) }));
const hello = { model: "logic-swift-1.0", messages: [{ role: "user", content: "hello" }], max_tokens: 100, web_search: false };

beforeEach(() => {
  globalThis.fetch = fakeFetch as typeof fetch;
  Object.assign(world, { email: "dev@example.com", revoked: false, engineDown: false, weekTokens: 0, saved: [], counted: [] });
});
afterEach(() => { globalThis.fetch = realFetch; });

describe("token split", () => {
  it("counts the prompt once, because the engine's total already contains it", () => {
    assert.deepEqual(splitUsage({ tokens: 1300, tokensIn: 1000, cachedTokens: 400 }), { input: 1000, cached: 400, output: 300, total: 1300 });
  });
  it("uses the estimates only for what the engine did not report", () => {
    assert.deepEqual(splitUsage({ tokens: 0 }, { input: 50, output: 9 }), { input: 50, cached: 0, output: 9, total: 59 });
    assert.deepEqual(splitUsage({ tokens: 100 }, { input: 400 }), { input: 100, cached: 0, output: 0, total: 100 });
    assert.deepEqual(splitUsage({ tokens: Number.NaN, tokensIn: -4 }), { input: 0, cached: 0, output: 0, total: 0 });
  });
});

describe("developer API requests", () => {
  for (const [name, route, endpoint] of [["chat", chat, "/api/v1/chat"], ["messages", messages, "/api/v1/messages"]] as const) {
    it(`${name}: a reply is saved with its key, model and real tokens`, async () => {
      const response = await post(route, hello);
      assert.equal(response.status, 200);
      const { usage } = (await response.json()) as { usage: Record<string, number> };
      assert.equal(usage.prompt_tokens ?? usage.input_tokens, 1000);
      assert.equal(usage.completion_tokens ?? usage.output_tokens, 300);
      assert.equal(world.saved.length, 1);
      const row = world.saved[0];
      assert.deepEqual([row.p_input, row.p_cached, row.p_output, row.p_status, row.p_endpoint, row.p_rate_card, row.p_source], [1000, 400, 300, 200, endpoint, "swift", "api"]);
      assert.equal(row.p_api_key, "22222222-2222-4222-8222-222222222222");
      assert.equal(world.counted[0].p_tokens, 1300);
    });
    it(`${name}: a streamed reply is saved too`, async () => {
      const text = await (await post(route, { ...hello, stream: true })).text();
      assert.match(text, /Hello/);
      assert.deepEqual([world.saved.length, world.saved[0].p_input, world.saved[0].p_status], [1, 1000, 200]);
    });
    it(`${name}: refused and failed requests are saved with their error`, async () => {
      assert.equal((await post(route, { ...hello, model: "no-such-model" })).status, 404);
      world.weekTokens = 999_999_999;
      assert.equal((await post(route, hello)).status, 429);
      world.weekTokens = 0;
      world.engineDown = true;
      assert.equal((await post(route, hello)).status, 503);
      assert.deepEqual(world.saved.map((r) => r.p_status), [404, 429, 503]);
      assert.equal(world.counted.length, 0, "failed requests use no allowance");
    });
  }
  it("a revoked key gets nothing and leaves no record", async () => {
    world.revoked = true;
    assert.equal((await post(chat, hello)).status, 401);
    assert.equal(world.saved.length, 0);
  });
  it("the founder's account is never stopped, by the weekly allowance or by the minute", async () => {
    Object.assign(world, { email: "createwithvikash@gmail.com", weekTokens: 999_999_999 });
    for (let i = 0; i < 40; i++) assert.equal((await post(chat, hello)).status, 200);
    assert.equal(world.saved.length, 40);
  });
});

describe("live board", () => {
  it("shows the key's name, tokens and errors, and keeps search tools apart from own-key models", () => {
    const at = new Date(Date.now() - 1000).toISOString();
    const base = { created_at: at, latency_ms: 900, input_tokens: 1000, output_tokens: 300 };
    const snap = summarizeAiActivity([{ ...base, source: "api", model: "Logic Swift 1.0", status_code: 200, key_name: "CSC" }, { ...base, source: "mcp", model: "live-search", status_code: 404 }], [], Date.now());
    assert.deepEqual(snap.recent.map((r) => [r.model, r.keyName, r.tokens, r.ok]), [["Logic Swift 1.0", "CSC", 1300, true], ["Search tools", null, 1300, false]]);
    assert.equal(snap.models.some((m) => m.id === "byok"), false);
    assert.equal(snap.sources.find((s) => s.id === "api")!.last1h, 1);
  });
});
