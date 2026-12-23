import assert from "node:assert/strict";
import test from "node:test";
import { handoffReply, wantsHuman } from "../../src/lib/omnichannel/handoff-pure";
import { founderAlertText } from "../../src/lib/notify/founder-alerts";

test("a customer can ask for a person in plain words, English or Tamil", () => {
  for (const t of ["HUMAN", "human", "Agent", "talk to a human", "Can I speak with a real person?", "connect me to someone from your team", "I want to talk to a person please", "மனிதரிடம் பேச வேண்டும்"]) {
    assert.equal(wantsHuman(t), true, t);
  }
});

test("ordinary questions are not treated as a handoff request", () => {
  for (const t of ["What is human resources software?", "Do you build AI agents?", "human-like voice bot price", "hi", "Who is your agent for Kerala?"]) {
    assert.equal(wantsHuman(t), false, t);
  }
});

test("the handoff reply promises a person within 24 hours, in the customer's script", () => {
  assert.match(handoffReply("talk to a human"), /24 hours/);
  assert.match(handoffReply("மனிதரிடம் பேச வேண்டும்"), /24 மணி/);
});

test("the founder is told who asked for a person and where", () => {
  const text = founderAlertText({ kind: "handoff", channel: "Instagram", name: "priya.k", message: "talk to a human" });
  assert.match(text, /asked for a person/);
  assert.match(text, /Instagram/);
  assert.match(text, /priya\.k/);
});

import { handoffNextStep, wantsBot, handoffFallbackReply } from "../../src/lib/omnichannel/handoff-pure";

const H = 3_600_000;
const asked = new Date("2026-12-23T10:00:00Z");

test("unanswered handoffs remind the founder at 2 h and 20 h, then fall back to the AI at 24 h", () => {
  const at = (h: number) => new Date(asked.getTime() + h * H);
  assert.equal(handoffNextStep({ requestedAt: asked, answeredAt: null, reminders: 0 }, at(1)), "wait");
  assert.equal(handoffNextStep({ requestedAt: asked, answeredAt: null, reminders: 0 }, at(2)), "remind");
  assert.equal(handoffNextStep({ requestedAt: asked, answeredAt: null, reminders: 1 }, at(10)), "wait");
  assert.equal(handoffNextStep({ requestedAt: asked, answeredAt: null, reminders: 1 }, at(20)), "remind");
  assert.equal(handoffNextStep({ requestedAt: asked, answeredAt: null, reminders: 2 }, at(23)), "wait");
  assert.equal(handoffNextStep({ requestedAt: asked, answeredAt: null, reminders: 2 }, at(24)), "fallback");
});

test("an answered or missing handoff needs nothing", () => {
  assert.equal(handoffNextStep({ requestedAt: asked, answeredAt: new Date(asked.getTime() + H), reminders: 0 }, new Date(asked.getTime() + 30 * H)), "none");
  assert.equal(handoffNextStep({ requestedAt: null, answeredAt: null, reminders: 0 }, asked), "none");
});

test("a customer can return to the AI by typing BOT", () => {
  for (const t of ["BOT", "bot", "AI please", "back to bot"]) assert.equal(wantsBot(t), true, t);
  for (const t of ["Do you build bots?", "AI agent price", "chatbot"]) assert.equal(wantsBot(t), false, t);
});

test("the 24-hour fallback apologises and offers email and booking", () => {
  const t = handoffFallbackReply("talk to a human");
  assert.match(t, /sorry/i);
  assert.match(t, /book-consultation/);
  assert.match(t, /BOT|HUMAN/);
});

test("a reminder says how long the customer has waited", () => {
  const text = founderAlertText({ kind: "handoff", channel: "WhatsApp", name: "Ravi", message: "hello?", waitingHours: 20 });
  assert.match(text, /Still waiting 20 h/);
  assert.match(text, /24 h/);
});

test("the reminder job refuses callers without the cron secret", async () => {
  require.cache[require.resolve("server-only")] = { id: require.resolve("server-only"), filename: require.resolve("server-only"), loaded: true, exports: {} } as unknown as NodeModule;
  process.env.CRON_SECRET = "y".repeat(32);
  const { GET } = require("../../src/app/api/cron/handoff-reminders/route") as typeof import("../../src/app/api/cron/handoff-reminders/route");
  assert.equal((await GET(new Request("https://example.test/api/cron/handoff-reminders"))).status, 401);
  delete process.env.CRON_SECRET;
});

test("the first message tells a new customer they are chatting with an AI and can type HUMAN", async () => {
  const { LANGUAGE_QUESTION } = await import("../../src/lib/omnichannel/language");
  assert.match(LANGUAGE_QUESTION, /LIT's AI assistant/);
  assert.match(LANGUAGE_QUESTION, /Type HUMAN/);
  assert.match(LANGUAGE_QUESTION, /HUMAN என/);
  assert.match(LANGUAGE_QUESTION, /Just reply 1, 2 or 3\./);
});
