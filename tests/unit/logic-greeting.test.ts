import assert from "node:assert/strict";
import test from "node:test";
import { getLogicGreeting } from "../../src/lib/logic/greeting";

test("Logic greetings use the specified Asia/Kolkata time boundaries", () => {
  const cases = [
    ["2026-12-17T20:29:00.000Z", "Good night"],
    ["2026-12-17T20:30:00.000Z", "Good early morning"],
    ["2026-12-17T23:29:00.000Z", "Good early morning"],
    ["2026-12-17T23:30:00.000Z", "Good morning"],
    ["2026-12-18T06:29:00.000Z", "Good morning"],
    ["2026-12-18T06:30:00.000Z", "Good afternoon"],
    ["2026-12-18T11:29:00.000Z", "Good afternoon"],
    ["2026-12-18T11:30:00.000Z", "Good evening"],
    ["2026-12-18T15:29:00.000Z", "Good evening"],
    ["2026-12-18T15:30:00.000Z", "Good night"],
  ] as const;

  for (const [instant, expected] of cases) {
    assert.equal(getLogicGreeting(new Date(instant)), expected, `${instant} should be ${expected}`);
  }
});
