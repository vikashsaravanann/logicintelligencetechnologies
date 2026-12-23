require.cache[require.resolve("server-only")] = {
  id: require.resolve("server-only"),
  filename: require.resolve("server-only"),
  loaded: true,
  exports: {},
} as unknown as NodeModule;

import assert from "node:assert/strict";
import test from "node:test";

const { parseInstagram } = require("../../src/lib/omnichannel/channels") as typeof import("../../src/lib/omnichannel/channels");
const { ICE_BREAKERS, ensureIceBreakers } = require("../../src/lib/omnichannel/instagram-health") as typeof import("../../src/lib/omnichannel/instagram-health");

test("a tapped ice breaker (postback) is read as the question it shows", () => {
  const body = {
    object: "instagram",
    entry: [{ id: "17841400000000000", messaging: [{ sender: { id: "555" }, recipient: { id: "17841400000000000" }, postback: { mid: "pb-1", title: "What services do you offer?", payload: "SERVICES" } }] }],
  };
  const msgs = parseInstagram(body);
  assert.equal(msgs.length, 1);
  assert.equal(msgs[0].text, "What services do you offer?");
  assert.equal(msgs[0].externalId, "ig:pb-1");
});

test("ice breakers: at most 4 questions, each under Meta's 80-character limit, with HUMAN among them", () => {
  assert.ok(ICE_BREAKERS.length >= 3 && ICE_BREAKERS.length <= 4);
  for (const q of ICE_BREAKERS) assert.ok(q.question.length <= 80 && q.payload.length <= 1000, q.question);
  assert.ok(ICE_BREAKERS.some((q) => /person/i.test(q.question)));
});

test("ensureIceBreakers writes only when the live set differs", async () => {
  const calls: string[] = [];
  const same = { data: [{ ice_breakers: [{ call_to_actions: ICE_BREAKERS, locale: "default" }] }] };
  const f1 = async (url: string, init?: RequestInit) => { calls.push(init?.method ?? "GET"); return new Response(JSON.stringify(same)); };
  assert.equal((await ensureIceBreakers({ token: "t", accountId: "1784140000" }, f1)).state, "OK");
  assert.deepEqual(calls, ["GET"]);

  calls.length = 0;
  const f2 = async (url: string, init?: RequestInit) => {
    calls.push(init?.method ?? "GET");
    if (init?.method === "POST") {
      const sent = JSON.parse(String(init.body));
      assert.equal(sent.platform, "instagram");
      assert.equal(sent.ice_breakers[0].call_to_actions.length, ICE_BREAKERS.length);
      return new Response(JSON.stringify({ result: "success" }));
    }
    return new Response(JSON.stringify({ data: [] }));
  };
  assert.equal((await ensureIceBreakers({ token: "t", accountId: "1784140000" }, f2)).state, "UPDATED");
  assert.deepEqual(calls, ["GET", "POST"]);

  assert.equal((await ensureIceBreakers({ token: "", accountId: "" }, f2)).state, "NOT_CONNECTED");
});
