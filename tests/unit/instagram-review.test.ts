import test from "node:test";
import assert from "node:assert/strict";
/* eslint-disable @typescript-eslint/no-require-imports */
require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
const { getInstagramReview } = require("@/lib/omnichannel/instagram-review") as typeof import("@/lib/omnichannel/instagram-review");

const env = { INSTAGRAM_ACCESS_TOKEN: "t", META_APP_SECRET: "s" };
const answer = (permissions: unknown) =>
  (async (url: string | URL | Request) => Response.json(String(url).includes("debug_token") ? { data: { app_id: "1234567890" } } : { data: permissions })) as typeof fetch;

test("approved only when Meta lists the messaging permission as live", async () => {
  assert.equal((await getInstagramReview(env, answer([{ permission: "instagram_manage_messages", status: "live" }]))).state, "approved");
  assert.equal((await getInstagramReview(env, answer([{ permission: "instagram_basic", status: "live" }]))).state, "pending");
});

test("says so when the status cannot be read", async () => {
  assert.equal((await getInstagramReview({}, answer([]))).state, "unknown");
  assert.equal((await getInstagramReview(env, answer(undefined))).state, "unknown");
  assert.equal((await getInstagramReview(env, (async () => { throw new Error("offline"); }) as unknown as typeof fetch)).state, "unknown");
});
