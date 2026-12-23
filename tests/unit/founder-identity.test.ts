import assert from "node:assert/strict";
import test from "node:test";
import { isFounderChat, isFounderInstagram } from "../../src/lib/notify/founder-alerts";

test("founder Instagram matches a plain, @ or profile-URL setting, any case", () => {
  for (const v of ["vikash.saravanann", "@Vikash.Saravanann", "https://www.instagram.com/vikash.saravanann/", "instagram.com/vikash.saravanann?igsh=abc"]) {
    assert.equal(isFounderInstagram("vikash.saravanann", { FOUNDER_INSTAGRAM_USERNAME: v }), true, v);
  }
  assert.equal(isFounderInstagram("vikash.saravanan", { FOUNDER_INSTAGRAM_USERNAME: "vikash.saravanann" }), false);
  assert.equal(isFounderInstagram("someone", { FOUNDER_INSTAGRAM_USERNAME: "" }), false);
  assert.equal(isFounderInstagram(null, { FOUNDER_INSTAGRAM_USERNAME: "vikash.saravanann" }), false);
});

test("isFounderChat covers both WhatsApp and Instagram", () => {
  const env = { FOUNDER_INSTAGRAM_USERNAME: "vikash.saravanann", FOUNDER_WHATSAPP_NUMBER: "+91 98765 43210" };
  assert.equal(isFounderChat({ channel: "instagram", chatId: "1", senderName: "vikash.saravanann" }, env), true);
  assert.equal(isFounderChat({ channel: "whatsapp", chatId: "919876543210", senderName: null }, env), true);
  assert.equal(isFounderChat({ channel: "instagram", chatId: "1", senderName: "priya" }, env), false);
  assert.equal(isFounderChat({ channel: "telegram", chatId: "1", senderName: "vikash.saravanann" }, env), false);
});
