import assert from "node:assert/strict";
import test from "node:test";
import { litUpstreams } from "../../src/lib/logic/upstreams";

const own = { LOGIC_OWN_MODEL_BASE_URL: "https://own.example/v1/", LOGIC_OWN_MODEL_API_KEY: "k1", LOGIC_OWN_MODEL_MODEL: "logic-own-1" };
const backup = { LOGIC_FALLBACK_BASE_URL: "https://backup.example/v1", LOGIC_FALLBACK_API_KEY: "k2", LOGIC_FALLBACK_MODEL: "some/model" };

test("main engine first, then LIT's own model, then the backup provider", () => {
  assert.deepEqual(litUpstreams({ GROQ_API_KEY: "g", ...own, ...backup }).map((u) => u.id), ["groq", "own", "fallback"]);
});

test("LIT's own model goes first once promoted", () => {
  assert.deepEqual(litUpstreams({ GROQ_API_KEY: "g", ...own, LOGIC_OWN_MODEL_PRIMARY: "1" }).map((u) => u.id), ["own", "groq"]);
});

test("Logic keeps working with no main-engine key", () => {
  const u = litUpstreams({ ...backup });
  assert.equal(u.length, 1);
  assert.equal(u[0].id, "fallback");
  assert.equal(u[0].baseUrl, "https://backup.example/v1");
});

test("incomplete or non-https upstreams are ignored", () => {
  assert.equal(litUpstreams({ LOGIC_FALLBACK_BASE_URL: "http://insecure/v1", LOGIC_FALLBACK_API_KEY: "k", LOGIC_FALLBACK_MODEL: "m" }).length, 0);
  assert.equal(litUpstreams({ LOGIC_FALLBACK_BASE_URL: "https://x/v1", LOGIC_FALLBACK_MODEL: "m" }).length, 0);
  assert.equal(litUpstreams({ ...own }).map((u) => u.baseUrl)[0], "https://own.example/v1");
});
