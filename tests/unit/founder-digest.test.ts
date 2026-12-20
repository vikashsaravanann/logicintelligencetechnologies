import { test } from "node:test";
import assert from "node:assert/strict";
import { istDayStartUtc, founderDigestText } from "../../src/lib/notify/founder-digest";

test("the IST day starts at 18:30 UTC the evening before", () => {
  assert.equal(istDayStartUtc(new Date("2026-12-21T10:00:00Z")).toISOString(), "2026-12-20T18:30:00.000Z");
  assert.equal(istDayStartUtc(new Date("2026-12-21T19:00:00Z")).toISOString(), "2026-12-21T18:30:00.000Z");
});

test("the digest lists today's numbers and items, and says none when empty", () => {
  const text = founderDigestText({
    dateLabel: "21 Dec 2026",
    leads: [{ name: "Ravi", topic: "Website", source: "whatsapp-chat", at: "10:05" }],
    payments: [{ ref: "LIT-ORD-1", amount: "₹49.00", item: "Paid consultation", customer: "Asha", at: "11:20" }],
    bookings: [],
    tickets: [],
    apiKeys: [{ name: "prod", at: "09:00" }],
    signups: 2,
    logicChats: 14,
    channel: [{ channel: "instagram", who: "priya.k", text: "Need an app", at: "12:00" }],
  });
  assert.match(text, /21 Dec 2026/);
  assert.match(text, /Leads \(1\)[\s\S]*Ravi/);
  assert.match(text, /Payments \(1\)[\s\S]*₹49\.00/);
  assert.match(text, /Consultation bookings \(0\): none/);
  assert.match(text, /API keys created \(1\)/);
  assert.match(text, /New sign-ups: 2/);
  assert.match(text, /instagram[\s\S]*priya\.k[\s\S]*Need an app/);
});
