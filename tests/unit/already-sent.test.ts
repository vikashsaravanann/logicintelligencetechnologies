import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { nextWeekday, slotProblem } from "../../src/lib/calendar/consultation-ics";
import { readSent } from "../../src/lib/forms/sent-forms";
import { bookingState, leadState } from "../../src/lib/forms/sent-state";
import { applicationStatus } from "../../src/app/admin/careers/answers";

require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
const { checkBooking, phoneDigits } = require("../../src/lib/forms/earlier") as typeof import("../../src/lib/forms/earlier");

const now = Date.parse("2026-12-28T04:00:00Z");
const slot = "2026-12-29T04:30:00Z";
const row = (over: object) => ({ id: "b1", email: "a@example.com", slot_time: slot, timezone: "Asia/Kolkata", status: "Scheduled", created_at: "2026-12-28T03:55:00Z", ...over });

describe("a form that was already sent", () => {
  it("stays closed until its time is over, and ignores broken storage", () => {
    const raw = JSON.stringify({ "job:cto": { at: "2026-12-20T10:00:00Z" }, consultation: { at: "2026-12-20T10:00:00Z", until: slot } });
    assert.ok(readSent(raw, "job:cto", now));
    assert.equal(readSent(raw, "job:other", now), null);
    assert.ok(readSent(raw, "consultation", now));
    assert.equal(readSent(raw, "consultation", Date.parse(slot) + 1), null);
    for (const broken of ["", "null", "[]", "{\"job:cto\":{}}", "x"]) assert.equal(readSent(broken, "job:cto", now), null, broken);
  });

  it("opens again when the admin area has answered, but not for somebody who is accepted", () => {
    const waiting = { last_replied_at: null, pipeline_stage: "new_lead" };
    const answered = { last_replied_at: "2026-12-26T10:00:00Z", pipeline_stage: "declined" };
    const accepted = { last_replied_at: "2026-12-26T10:00:00Z", pipeline_stage: "accepted" };
    assert.deepEqual([waiting, answered, accepted, null].map(leadState), ["waiting", "answered", "accepted", "answered"]);
    assert.deepEqual([waiting, answered, accepted, { ...answered, pipeline_stage: "answered" }].map((row) => applicationStatus(row).label), ["Waiting for your answer", "Declined", "Accepted", "Information sent"]);
    assert.equal(bookingState({ status: "Scheduled", slot_time: slot }, now), "waiting");
    assert.equal(bookingState({ status: "Cancelled", slot_time: slot }, now), "answered");
    assert.equal(bookingState({ status: "Scheduled", slot_time: slot }, Date.parse(slot) + 1), "answered");
  });

  it("marks an application as answered only after the email was sent, to the address of the application", () => {
    const action = readFileSync("src/app/admin/careers/answer-actions.ts", "utf8");
    assert.ok(action.indexOf("if (!sent)") > 0 && action.indexOf("if (!sent)") < action.indexOf(".update("));
    assert.match(action, /email: String\(row\.email\)/);
    assert.ok(action.indexOf("requireCapabilityAction(") < action.indexOf(".select("));
    assert.match(readFileSync("src/app/api/agreements/route.ts", "utf8"), /pipeline_stage: "accepted"/);
  });

  it("recognises the same phone in every spelling", () => {
    for (const phone of ["+91 75500 67712", "7550067712", "075500-67712"]) assert.equal(phoneDigits(phone), "7550067712");
  });

  it("refuses a second application before the file is stored or an email is sent", () => {
    const route = readFileSync("src/app/api/jobs/apply/route.ts", "utf8");
    const form = route.slice(route.indexOf('contentType.includes("multipart/form-data")'));
    assert.ok(form.indexOf("earlierApplication(") > 0 && form.indexOf("earlierApplication(") < form.indexOf("uploadResumeToStorage("));
    assert.equal(route.match(/if \(!done \|\| \(await earlierApplication\(/g)?.length, 2, "both ways of sending are protected");
    assert.match(route, /finally \{\s*await done\?\.\(\);/);
  });
});

describe("booking a consultation", () => {
  it("refuses a second paid booking of the same person", () => {
    assert.equal(checkBooking([row({ slot_time: "2027-01-05T04:30:00Z" })], "a@example.com", slot, now).kind, "own");
    assert.equal(checkBooking([row({ email: "A@Example.com ", status: "Pending" })], "a@example.com", slot, now).kind, "own");
  });

  it("never sells the same hour twice", () => {
    assert.equal(checkBooking([row({})], "b@example.com", slot, now).kind, "taken");
    assert.equal(checkBooking([row({ slot_time: "2026-12-29T05:00:00Z" })], "b@example.com", slot, now).kind, "taken");
    assert.equal(checkBooking([row({ slot_time: "2026-12-29T06:00:00Z" })], "b@example.com", slot, now).kind, "free");
  });

  it("holds an unpaid time for a quarter of an hour and uses the own unpaid booking again", () => {
    const unpaid = row({ status: "Awaiting Payment" });
    assert.equal(checkBooking([unpaid], "b@example.com", slot, now).kind, "held");
    assert.equal(checkBooking([unpaid], "b@example.com", slot, now + 11 * 60_000).kind, "free");
    assert.deepEqual(checkBooking([unpaid], "a@example.com", slot, now), { kind: "free", reuse: "b1" });
    assert.deepEqual(checkBooking([], "a@example.com", slot, now), { kind: "free", reuse: null });
  });

  it("accepts only future times from Monday to Friday in the person's own time zone", () => {
    assert.equal(slotProblem(slot, "Asia/Kolkata", now), null);
    assert.match(slotProblem("2026-12-28T04:30:00Z", "Asia/Kolkata", now)!, /later time/);
    assert.match(slotProblem("2027-01-02T04:30:00Z", "Asia/Kolkata", now)!, /Monday to Friday/);
    assert.equal(slotProblem("2027-01-02T04:30:00Z", "America/New_York", now), null, "still Friday evening there");
    assert.ok(slotProblem("x", "Asia/Kolkata", now) && slotProblem(slot, "Nowhere/City", now));
    assert.equal(nextWeekday(new Date(2026, 11, 25)), "2026-12-28");
    assert.equal(nextWeekday(new Date(2026, 11, 28)), "2026-12-29");
  });
});

describe("every other form", () => {
  it("knows when a ticket and a beta request are answered", () => {
    const { betaState, ticketState } = require("../../src/lib/forms/sent-state") as typeof import("../../src/lib/forms/sent-state");
    assert.deepEqual(["Open", "new", "in_progress", "In Progress"].map((status) => ticketState({ status })), Array(4).fill("waiting"));
    assert.deepEqual(["Waiting on Client", "Resolved", "Closed"].map((status) => ticketState({ status })), Array(3).fill("answered"));
    assert.deepEqual(["requested", "invited", "onboarded", "archived"].map((status) => betaState({ status })), ["waiting", "answered", "answered", "answered"]);
    assert.equal(ticketState(null), "answered");
  });

  it("looks for an earlier entry before it stores a new one", () => {
    const order: Array<[string, string, string]> = [
      ["src/app/api/contact/route.ts", "sameMessage(", 'insertLead("contact_leads"'],
      ["src/app/api/contact/route.ts", "hasPaidEnquiry(", 'insertLead("contact_leads"'],
      ["src/app/api/booking/route.ts", "bookingCheck(", 'insertLead("bookings"'],
      ["src/app/api/support/route.ts", "openTicket(", 'insertLead("support_tickets"'],
      ["src/app/api/checklist/route.ts", "earlier", 'insertLead("checklist_leads"'],
      ["src/app/api/beta-requests/route.ts", "earlier.status", '.upsert(payload'],
      ["src/app/api/client/change-requests/route.ts", "r.status", "createChangeRequest({"],
      ["src/app/api/logic/problem-reports/route.ts", "if (same)", ".insert({"],
    ];
    for (const [file, check, store] of order) {
      const code = readFileSync(file, "utf8");
      const main = code.slice(code.indexOf("export async function POST"));
      assert.ok(main.indexOf(check) > 0 && main.indexOf(check) < main.indexOf(store), `${file}: ${check}`);
    }
  });

  it("sends the fields that the contact route reads", () => {
    const sections = readFileSync("src/app/console/ConsoleSections.tsx", "utf8");
    const call = sections.slice(sections.indexOf('fetch("/api/contact"'));
    assert.match(call.slice(0, 600), /fullName:[\s\S]*description:/);
  });
});
