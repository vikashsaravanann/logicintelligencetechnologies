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
const models = require("../../src/config/logic-models") as typeof import("../../src/config/logic-models");
const pricing = require("../../src/lib/money/api-pricing") as typeof import("../../src/lib/money/api-pricing");

test("telegram webhook needs the exact secret header", () => {
  process.env.TELEGRAM_WEBHOOK_SECRET = "s3cret-value";
  const ok = new Request("https://x.test", { method: "POST", headers: { "x-telegram-bot-api-secret-token": "s3cret-value" } });
  const bad = new Request("https://x.test", { method: "POST", headers: { "x-telegram-bot-api-secret-token": "nope" } });
  const none = new Request("https://x.test", { method: "POST" });
  assert.equal(ch.verifyTelegram(ok), true);
  assert.equal(ch.verifyTelegram(bad), false);
  assert.equal(ch.verifyTelegram(none), false);
  delete process.env.TELEGRAM_WEBHOOK_SECRET;
  assert.equal(ch.verifyTelegram(ok), false, "fails closed without a configured secret");
});

test("whatsapp signature is checked with the app secret", () => {
  process.env.META_APP_SECRET = "app-secret";
  const body = JSON.stringify({ entry: [] });
  const sig = `sha256=${createHmac("sha256", "app-secret").update(body).digest("hex")}`;
  assert.equal(ch.verifyMetaSignature(body, sig), true);
  assert.equal(ch.verifyMetaSignature(body + " ", sig), false);
  assert.equal(ch.verifyMetaSignature(body, null), false);
  delete process.env.META_APP_SECRET;
  assert.equal(ch.verifyMetaSignature(body, sig), false, "fails closed without a configured secret");
});

test("whatsapp handshake returns the challenge only for the right token", () => {
  process.env.WHATSAPP_VERIFY_TOKEN = "verify-me";
  const good = new URL("https://x.test/api/omnichannel/whatsapp?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=123");
  const bad = new URL("https://x.test/api/omnichannel/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=123");
  assert.equal(ch.whatsappHandshake(good), "123");
  assert.equal(ch.whatsappHandshake(bad), null);
  delete process.env.WHATSAPP_VERIFY_TOKEN;
});

test("telegram parser keeps private text messages and ignores bots and groups", () => {
  const msg = ch.parseTelegram({ update_id: 5, message: { message_id: 9, text: " hi ", chat: { id: 42, type: "private" }, from: { first_name: "Asha" } } });
  assert.deepEqual(msg, { channel: "telegram", chatId: "42", externalId: "tg:42:9", senderName: "Asha", text: "hi" });
  assert.equal(ch.parseTelegram({ message: { text: "x", chat: { id: 1, type: "group" }, from: {} } }), null);
  assert.equal(ch.parseTelegram({ message: { text: "x", chat: { id: 1, type: "private" }, from: { is_bot: true } } }), null);
  assert.equal(ch.parseTelegram({}), null);
});

test("whatsapp parser reads text messages and skips status updates and other numbers", () => {
  process.env.WHATSAPP_PHONE_NUMBER_ID = "111";
  const payload = {
    entry: [
      { changes: [{ value: { metadata: { phone_number_id: "111" }, contacts: [{ wa_id: "919", profile: { name: "Ravi" } }], messages: [{ id: "wamid.A", from: "919", type: "text", text: { body: "Price for website?" } }] } }] },
      { changes: [{ value: { metadata: { phone_number_id: "111" }, statuses: [{ id: "x" }] } }] },
      { changes: [{ value: { metadata: { phone_number_id: "222" }, messages: [{ id: "wamid.B", from: "1", type: "text", text: { body: "other" } }] } }] },
    ],
  };
  assert.deepEqual(ch.parseWhatsApp(payload), [{ channel: "whatsapp", chatId: "919", externalId: "wa:wamid.A", senderName: "Ravi", text: "Price for website?" }]);
  delete process.env.WHATSAPP_PHONE_NUMBER_ID;
});

test("replies are sent as plain text", () => {
  assert.equal(ch.toPlainText("## Plans\n**Swift** is `fast`\n- one\n- two"), "Plans\nSwift is fast\n• one\n• two");
});

test("five 1.0 models, old ids still resolve", () => {
  assert.deepEqual(models.LOGIC_MODELS.map((m) => m.apiId), ["logic-swift-1.0", "logic-core-1.0", "logic-prism-1.0", "logic-forge-1.0", "logic-apex-1.0"]);
  assert.equal(models.resolveModelId("opus"), "swift");
  assert.equal(models.resolveModelId("logic-cadence-0.1"), "core");
  assert.equal(models.resolveModelId("symphony"), "apex");
  assert.equal(models.resolveModelId("logic-forge-1.0"), "forge");
  assert.equal(models.resolveModelId("gpt-4"), null);
  assert.equal(models.logicModel("cadence").label, "Logic Core 1.0");
});

test("rate cards match the published per-1M prices in paise at ₹92.39", () => {
  const c = pricing.LIT_API_RATE_CARDS;
  assert.deepEqual([c.swift.retailInputPaisePer1M, c.swift.retailOutputPaisePer1M], [3234, 6929]);
  assert.deepEqual([c.prism.retailInputPaisePer1M, c.prism.retailOutputPaisePer1M], [12935, 60054]);
  assert.deepEqual([c.apex.retailInputPaisePer1M, c.apex.retailOutputPaisePer1M], [11549, 31413]);
  assert.equal(pricing.resolveRateCard("logic-symphony-0.1")?.id, "apex");
  assert.equal(pricing.WEB_SEARCH_RETAIL_PAISE, 111);
  assert.equal(pricing.AUDIO_STT_RETAIL_PAISE_PER_HOUR, 1109);
});

test("WhatsApp: deleted messages, reactions and system events get no AI reply", async () => {
  const ch = await import("../../src/lib/omnichannel/channels");
  const payload = (type: string) => ({
    entry: [{ changes: [{ value: { contacts: [{ wa_id: "919", profile: { name: "Ravi" } }], messages: [{ id: `wamid.${type}`, from: "919", type }] } }] }],
  });
  for (const type of ["revoke", "reaction", "system", "unsupported", "ephemeral"]) {
    assert.deepEqual(ch.parseWhatsApp(payload(type)), [], type);
  }
  // A photo still reaches the AI, which asks them to describe it in text.
  assert.equal(ch.parseWhatsApp(payload("image")).length, 1);
});
