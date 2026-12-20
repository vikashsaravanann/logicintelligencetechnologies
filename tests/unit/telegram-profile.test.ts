import assert from "node:assert/strict";
import test from "node:test";
import { TELEGRAM_COMMANDS, TELEGRAM_PROFILE, telegramCommandToPrompt } from "../../src/lib/omnichannel/telegram-profile";

test("bot profile fits Telegram's limits and avoids banned words", () => {
  assert.ok(TELEGRAM_PROFILE.name.length <= 64);
  assert.ok(TELEGRAM_PROFILE.shortDescription.length <= 120, `${TELEGRAM_PROFILE.shortDescription.length}`);
  assert.ok(TELEGRAM_PROFILE.description.length <= 512, `${TELEGRAM_PROFILE.description.length}`);
  for (const c of TELEGRAM_COMMANDS) {
    assert.match(c.command, /^[a-z0-9_]{1,32}$/);
    assert.ok(c.description.length >= 3 && c.description.length <= 256);
  }
  const all = JSON.stringify({ TELEGRAM_PROFILE, TELEGRAM_COMMANDS });
  assert.doesNotMatch(all, /\bfree\b|private limited|pvt\.? ltd|voiceshield/i);
});

test("menu commands become real questions, other text passes through", () => {
  assert.match(telegramCommandToPrompt("/services"), /starting prices/);
  assert.match(telegramCommandToPrompt("/quote@LitBot an ecommerce app"), /Details from me: an ecommerce app/);
  assert.equal(telegramCommandToPrompt("/unknown"), "/unknown");
  assert.equal(telegramCommandToPrompt("what is the price?"), "what is the price?");
});
