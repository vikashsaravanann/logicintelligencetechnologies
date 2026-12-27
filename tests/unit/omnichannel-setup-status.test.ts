import assert from "node:assert/strict";
import test from "node:test";
import { channelSetupStatus } from "../../src/lib/omnichannel/setup-status";

test("reports missing setting names per channel, with the Instagram secret fallback", () => {
  const s = channelSetupStatus({
    TELEGRAM_BOT_TOKEN: "x",
    TELEGRAM_WEBHOOK_SECRET: "y",
    WHATSAPP_ACCESS_TOKEN: "a",
    WHATSAPP_PHONE_NUMBER_ID: "1",
    META_APP_SECRET: "s",
    WHATSAPP_VERIFY_TOKEN: "v",
    INSTAGRAM_VERIFY_TOKEN: "i",
    INSTAGRAM_ACCESS_TOKEN: "  ",
  });
  assert.deepEqual(s.map((c) => [c.channel, c.ready, c.missing]), [
    ["telegram", true, []],
    ["whatsapp", true, []],
    ["instagram", false, ["INSTAGRAM_ACCESS_TOKEN"]],
    ["founder", false, ["FOUNDER_WHATSAPP_NUMBER", "FOUNDER_ALERT_TEMPLATE"]],
  ]);
});
