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

test("scopes: Calendar, Search Console and only the Drive files LIT creates", () => {
  assert.ok(GOOGLE_SCOPES.includes("https://www.googleapis.com/auth/calendar.events"));
  assert.ok(GOOGLE_SCOPES.includes("https://www.googleapis.com/auth/webmasters"));
  assert.ok(GOOGLE_SCOPES.includes("https://www.googleapis.com/auth/drive.file"));
  // Never the whole Drive or Gmail.
  assert.ok(!GOOGLE_SCOPES.some((s) => /gmail|\/auth\/drive$|drive\.readonly/.test(s)));
});

test("agreement record markdown carries the verification details", async () => {
  const { agreementMarkdown, driveFileName } = await import("../../src/lib/google/meet-pure");
  const md = agreementMarkdown({ title: "Internship Agreement", reference_code: "LIT-AGR-1", signed_name: "Asha", recipient_email: "a@x.in", signed_role: "Intern", signed_org: null, signed_at_utc: "2026-12-23T05:00:00Z", sha256_hash: "abc123" });
  assert.match(md, /# Internship Agreement/);
  assert.match(md, /LIT-AGR-1/);
  assert.match(md, /abc123/);
  assert.equal(driveFileName("LIT-AGR-1", "Internship / Agreement", "md"), "LIT-AGR-1 - Internship Agreement.md");
});

test("founder gets the Meet link on WhatsApp", () => {
  const t = founderAlertText({ kind: "meeting", customer: "Asha", topic: "Website", when: "24 Dec, 11:00 am", link: "https://meet.google.com/abc-defg-hij" });
  assert.match(t, /Asha/);
  assert.match(t, /https:\/\/meet\.google\.com\/abc-defg-hij/);
});

test("Indexing API: only job pages that really carry JobPosting markup qualify", async () => {
  const { GOOGLE_SCOPES, isJobPostingPage } = await import("../../src/lib/google/meet-pure");
  assert.ok(GOOGLE_SCOPES.includes("https://www.googleapis.com/auth/indexing"));
  const html = '<script type="application/ld+json">{"@type": "JobPosting","title":"CTO"}</script>';
  assert.equal(isJobPostingPage("https://www.logicintelligencetechnologies.in/jobs/category/cto", html), true);
  assert.equal(isJobPostingPage("https://www.logicintelligencetechnologies.in/jobs/apply/cto", "<html></html>"), false);
  // A normal page never qualifies, even if someone puts the markup on it.
  assert.equal(isJobPostingPage("https://www.logicintelligencetechnologies.in/services", html), false);
  assert.equal(isJobPostingPage("https://evil.example/jobs/x", html), false);
});
