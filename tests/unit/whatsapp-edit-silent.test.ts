require.cache[require.resolve("server-only")] = {
  id: require.resolve("server-only"),
  filename: require.resolve("server-only"),
  loaded: true,
  exports: {},
} as unknown as NodeModule;

import assert from "node:assert/strict";
import test from "node:test";

const { parseWhatsApp } = require("../../src/lib/omnichannel/channels") as typeof import("../../src/lib/omnichannel/channels");

test("an edited WhatsApp message is not answered again (no \"[edit message]\")", () => {
  const body = {
    entry: [{ changes: [{ value: {
      messages: [{ id: "wamid.E1", from: "919800000000", type: "edit", edit: { original_message_id: "wamid.O1", message: { type: "text", text: { body: "fixed typo" } } } }],
      contacts: [{ wa_id: "919800000000", profile: { name: "Asha" } }],
    } }] }],
  };
  assert.deepEqual(parseWhatsApp(body), []);
});
