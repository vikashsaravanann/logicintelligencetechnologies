import assert from "node:assert/strict";
import test from "node:test";
import { GOOGLE_SCOPES, meetEventBody, meetLinkOf } from "../../src/lib/google/meet-pure";
import { founderAlertText } from "../../src/lib/notify/founder-alerts";

const b = { id: "b1", name: "Asha", email: "asha@example.com", consultation_type: "Website", slot_time: "2026-12-24T05:30:00.000Z" };

test("Meet event: right time window, attendee and a stable request id", () => {
  const e = meetEventBody(b, 30);
  assert.equal(e.start.dateTime, "2026-12-24T05:30:00.000Z");
  assert.equal(e.end.dateTime, "2026-12-24T06:00:00.000Z");
  assert.deepEqual(e.attendees, [{ email: "asha@example.com", displayName: "Asha" }]);
  assert.equal(e.conferenceData.createRequest.requestId, "lit-booking-b1");
  assert.equal(meetEventBody(b, 30).conferenceData.createRequest.requestId, e.conferenceData.createRequest.requestId);
});

test("Meet event: bad input is refused", () => {
  assert.throws(() => meetEventBody({ ...b, slot_time: "nope" }, 30), /invalid_slot_time/);
  assert.throws(() => meetEventBody(b, 0), /invalid_duration/);
});

test("Meet link is read only from a real meet.google.com address", () => {
  assert.equal(meetLinkOf({ hangoutLink: "https://meet.google.com/abc-defg-hij" }), "https://meet.google.com/abc-defg-hij");
  assert.equal(meetLinkOf({ conferenceData: { entryPoints: [{ entryPointType: "video", uri: "https://meet.google.com/x-y-z" }] } }), "https://meet.google.com/x-y-z");
  assert.equal(meetLinkOf({ hangoutLink: "https://evil.example/meet" }), null);
});

test("scopes cover Calendar and Search Console only", () => {
  assert.ok(GOOGLE_SCOPES.includes("https://www.googleapis.com/auth/calendar.events"));
  assert.ok(GOOGLE_SCOPES.includes("https://www.googleapis.com/auth/webmasters"));
  assert.ok(!GOOGLE_SCOPES.some((s) => /gmail|drive/.test(s)));
});

test("founder gets the Meet link on WhatsApp", () => {
  const t = founderAlertText({ kind: "meeting", customer: "Asha", topic: "Website", when: "24 Dec, 11:00 am", link: "https://meet.google.com/abc-defg-hij" });
  assert.match(t, /Asha/);
  assert.match(t, /https:\/\/meet\.google\.com\/abc-defg-hij/);
});
