// Stub server-only for standalone Node.js test runner
require.cache[require.resolve("server-only")] = {
  id: require.resolve("server-only"),
  filename: require.resolve("server-only"),
  loaded: true,
  exports: {},
} as unknown as NodeModule;

import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

const ch = require("../../src/lib/omnichannel/channels") as typeof import("../../src/lib/omnichannel/channels");

const dm = (over: Record<string, unknown> = {}) => ({
  object: "instagram",
  entry: [
    {
      id: "17841400000000001",
      time: 1,
      messaging: [{ sender: { id: "9001" }, recipient: { id: "17841400000000001" }, timestamp: 1, message: { mid: "m_1", text: "Hi LIT" }, ...over }],
    },
  ],
});

test("instagram DM is parsed into an inbound message", () => {
  const out = ch.parseInstagram(dm());
  assert.equal(out.length, 1);
  assert.deepEqual(out[0], { channel: "instagram", chatId: "9001", externalId: "ig:m_1", senderName: null, text: "Hi LIT" });
});

test("instagram echoes of our own replies, reactions and reads are ignored", () => {
  assert.equal(ch.parseInstagram(dm({ message: { mid: "m_2", text: "our reply", is_echo: true } })).length, 0);
  assert.equal(ch.parseInstagram(dm({ message: undefined, read: { mid: "m_1" } })).length, 0);
  assert.equal(ch.parseInstagram(dm({ sender: { id: "17841400000000001" } })).length, 0, "messages sent by the account itself");
  assert.equal(ch.parseInstagram({ object: "page", entry: [] }).length, 0);
  assert.equal(ch.parseInstagram(null).length, 0);
});

test("instagram attachments without text get a placeholder", () => {
  const out = ch.parseInstagram(dm({ message: { mid: "m_3", attachments: [{ type: "image" }] } }));
  assert.equal(out[0]?.text, "[photo]", "photo without a link still gets a readable placeholder");
});

test("instagram signature uses the Instagram app secret, falling back to the Meta app secret", () => {
  const body = JSON.stringify(dm());
  const sign = (k: string) => `sha256=${createHmac("sha256", k).update(body).digest("hex")}`;
  process.env.INSTAGRAM_APP_SECRET = "ig-secret";
  process.env.META_APP_SECRET = "meta-secret";
  assert.equal(ch.verifyInstagramSignature(body, sign("ig-secret")), true);
  assert.equal(ch.verifyInstagramSignature(body, sign("meta-secret")), false);
  delete process.env.INSTAGRAM_APP_SECRET;
  assert.equal(ch.verifyInstagramSignature(body, sign("meta-secret")), true);
  delete process.env.META_APP_SECRET;
  assert.equal(ch.verifyInstagramSignature(body, sign("meta-secret")), false, "fails closed with no secret");
});

test("instagram handshake uses its own verify token", () => {
  process.env.INSTAGRAM_VERIFY_TOKEN = "ig-verify";
  process.env.WHATSAPP_VERIFY_TOKEN = "wa-verify";
  const url = (t: string) => new URL(`https://x.test/?hub.mode=subscribe&hub.verify_token=${t}&hub.challenge=42`);
  assert.equal(ch.metaHandshake("instagram", url("ig-verify")), "42");
  assert.equal(ch.metaHandshake("instagram", url("wa-verify")), null);
  assert.equal(ch.metaHandshake("whatsapp", url("wa-verify")), "42");
  delete process.env.INSTAGRAM_VERIFY_TOKEN;
  assert.equal(ch.metaHandshake("instagram", url("ig-verify")), null, "fails closed without a token");
  delete process.env.WHATSAPP_VERIFY_TOKEN;
});

test("Instagram replies go through Facebook Graph when the account id is set (system-user token)", async () => {
  const { instagramSendUrl } = await import("../../src/lib/omnichannel/channels");
  assert.equal(instagramSendUrl({ INSTAGRAM_ACCOUNT_ID: "17841431727342924" }), "https://graph.facebook.com/v23.0/17841431727342924/messages");
  assert.equal(instagramSendUrl({}), "https://graph.instagram.com/v23.0/me/messages");
  assert.equal(instagramSendUrl({ INSTAGRAM_ACCOUNT_ID: "12ab/../x" }), "https://graph.instagram.com/v23.0/me/messages", "non-numeric ids are ignored");
});
