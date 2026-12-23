require.cache[require.resolve("server-only")] = { id: require.resolve("server-only"), filename: require.resolve("server-only"), loaded: true, exports: {} } as unknown as NodeModule;
import assert from "node:assert/strict";
import test from "node:test";
const { getInstagramHealth } = require("../../src/lib/omnichannel/instagram-health") as typeof import("../../src/lib/omnichannel/instagram-health");

test("instagram health is NOT_CONNECTED without a token or account id, and makes no call", async () => {
  let calls = 0;
  const r = await getInstagramHealth({ token: "", accountId: "" }, async () => { calls++; return new Response("{}"); });
  assert.equal(r.state, "NOT_CONNECTED");
  assert.equal(calls, 0);
});

test("instagram health reads only id and username, and reports OK", async () => {
  let url = "";
  const r = await getInstagramHealth({ token: "t", accountId: "17841400000000000" }, async (u) => {
    url = String(u);
    return new Response(JSON.stringify({ id: "17841400000000000", username: "logicintelligencetechnologies" }), { status: 200 });
  });
  assert.equal(r.state, "OK");
  assert.equal(r.username, "logicintelligencetechnologies");
  assert.match(url, /^https:\/\/graph\.facebook\.com\/v23\.0\/17841400000000000\?fields=id,username$/);
});

test("an expired token is reported as TOKEN_INVALID, other errors as FAILED", async () => {
  const expired = await getInstagramHealth({ token: "t", accountId: "17841400000000000" }, async () =>
    new Response(JSON.stringify({ error: { code: 190, message: "Error validating access token" } }), { status: 400 }));
  assert.equal(expired.state, "TOKEN_INVALID");
  const other = await getInstagramHealth({ token: "t", accountId: "17841400000000000" }, async () => new Response("{}", { status: 500 }));
  assert.equal(other.state, "FAILED");
});
