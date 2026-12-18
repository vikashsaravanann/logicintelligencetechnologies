import assert from "node:assert/strict";
import test from "node:test";
import { OMNICHANNEL_CHANNELS, isOmnichannelChannel, validateOutboundDispatch } from "../../src/lib/omnichannel/adapters";

test("supports all 5 omnichannel adapters and enforces consent + WhatsApp 24h window", () => {
  assert.equal(OMNICHANNEL_CHANNELS.length, 5);
  assert.equal(isOmnichannelChannel("whatsapp"), true);
  assert.equal(isOmnichannelChannel("unknown"), false);

  assert.deepEqual(
    validateOutboundDispatch({ channel: "instagram", senderId: "u1", text: "hi", consentGranted: false }),
    { allowed: false, reason: "CONSENT_REQUIRED" },
  );

  assert.deepEqual(
    validateOutboundDispatch({
      channel: "whatsapp",
      senderId: "u1",
      text: "Order #123 shipped",
      consentGranted: true,
      whatsappWindowOpen: false,
    }),
    { allowed: false, reason: "WHATSAPP_24H_WINDOW_CLOSED_TEMPLATE_REQUIRED" },
  );

  assert.deepEqual(
    validateOutboundDispatch({
      channel: "whatsapp",
      senderId: "u1",
      text: "Order #123 shipped",
      consentGranted: true,
      whatsappWindowOpen: false,
      orderUpdateTemplate: "order_shipped_v1",
    }),
    { allowed: true },
  );
});
