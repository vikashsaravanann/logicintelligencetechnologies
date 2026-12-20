import assert from "node:assert/strict";
import test from "node:test";
import { bookingRef, chooseBooking, extractBookingRef, extractMeetLink, founderAlertText, founderWhatsApp } from "../../src/lib/notify/founder-alerts";

const A = { id: "3f9a12bc-1111-4222-8333-444455556666", name: "Asha", consultation_type: "Web", slot_time: null };
const B = { id: "9e0d77aa-1111-4222-8333-444455556666", name: "Ravi", consultation_type: "AI", slot_time: null };

test("finds Meet links with or without https and ignores other text", () => {
  assert.equal(extractMeetLink("here meet.google.com/abc-defg-hij thanks"), "https://meet.google.com/abc-defg-hij");
  assert.equal(extractMeetLink("https://meet.google.com/abc-defg-hij"), "https://meet.google.com/abc-defg-hij");
  assert.equal(extractMeetLink("https://us02web.zoom.us/j/81234567890"), "https://us02web.zoom.us/j/81234567890");
  assert.equal(extractMeetLink("hello how are you"), null);
});

test("booking reference round-trips and picks the right booking", () => {
  assert.equal(bookingRef(A.id), "LIT-3F9A12BC");
  assert.equal(extractBookingRef("lit-3f9a12bc meet.google.com/abc-defg-hij"), "3f9a12bc");
  assert.deepEqual(chooseBooking([A, B], "9e0d77aa"), { kind: "match", booking: B });
  assert.deepEqual(chooseBooking([A], null), { kind: "match", booking: A });
  assert.equal(chooseBooking([A, B], null).kind, "ambiguous", "never guesses between two pending bookings");
  assert.equal(chooseBooking([A, B], "00000000").kind, "none");
  assert.equal(chooseBooking([], null).kind, "none");
});

test("founder number is normalised to a WhatsApp id", () => {
  assert.equal(founderWhatsApp({ FOUNDER_WHATSAPP_NUMBER: "93428 77474" }), "919342877474");
  assert.equal(founderWhatsApp({ FOUNDER_WHATSAPP_NUMBER: "+91 93428 77474" }), "919342877474");
  assert.equal(founderWhatsApp({}), null);
});

test("payment alert for a consultation asks for the Meet link with the booking reference", () => {
  const t = founderAlertText({ kind: "payment", reference: "ORD-1", purpose: "Paid consultation (₹49)", amount: "₹49.00", customer: "Asha", bookingId: A.id });
  assert.match(t, /Payment received: ₹49\.00/);
  assert.match(t, /LIT-3F9A12BC: reply to this chat with the Google Meet link/);
  assert.doesNotMatch(founderAlertText({ kind: "lead", name: "Ravi", email: "r@x.in" }), /undefined|null/);
});

import { isFounderWhatsApp, isFounderInstagram, meetFlowReply } from "../../src/lib/notify/founder-alerts";

test("only the founder's WhatsApp number counts as the founder chat", () => {
  const env = { FOUNDER_WHATSAPP_NUMBER: "9342877474" };
  assert.equal(isFounderWhatsApp("919342877474", env), true);
  assert.equal(isFounderWhatsApp("919999999999", env), false);
  assert.equal(isFounderWhatsApp("919342877474", {}), false);
});

test("founder Instagram username match ignores @ and case", () => {
  const env = { FOUNDER_INSTAGRAM_USERNAME: "@Vikash.Saravanann" };
  assert.equal(isFounderInstagram("vikash.saravanann", env), true);
  assert.equal(isFounderInstagram("someone.else", env), false);
  assert.equal(isFounderInstagram(null, env), false);
  assert.equal(isFounderInstagram("vikash.saravanann", {}), false);
});

test("meet flow replies say what happened and never guess between bookings", () => {
  const b = { id: "3f9a12bc-0000-0000-0000-000000000000", name: "Asha", consultation_type: "AI Strategy", slot_time: null };
  assert.match(meetFlowReply({ kind: "confirmed", booking: b, email: "a@x.in" }), /LIT-3F9A12BC.*confirmed/s);
  assert.match(meetFlowReply({ kind: "none" }), /no consultation/i);
  const amb = meetFlowReply({ kind: "ambiguous", options: [b, { ...b, id: "aaaaaaaa-0000-0000-0000-000000000000", name: "Ravi" }] });
  assert.match(amb, /LIT-3F9A12BC/);
  assert.match(amb, /LIT-AAAAAAAA/);
  assert.match(meetFlowReply({ kind: "failed", booking: b }), /could not/i);
});
