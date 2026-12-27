import assert from "node:assert/strict";
import { test } from "node:test";
import { freeSlots, menuChoices, missing, pickSlot, serviceAnswer, slotTitle, takeDetails, wantsChange, wantsMeeting, wantsMenu, type MeetingState } from "../../src/lib/omnichannel/chat-flows-pure";
import { FounderPlan, isNo, isYes, looksLikeFounderAction, needsYes, parseFounderPlan } from "../../src/lib/omnichannel/founder-actions-pure";

const empty: MeetingState = { flow: "meeting", at: "" };

test("a wish for a meeting is understood in English and Tanglish", () => {
  for (const t of ["meeting", "Book a meeting", "I want to talk to Vikash", "can we schedule a call tomorrow", "meeting venum", "Need a consultation about my website", "vikash kitta pesanum meeting podalaam"]) assert.ok(wantsMeeting(t), t);
  for (const t of ["What are your prices?", "The meeting was good, thank you", "Do you make apps?", "hi"]) assert.ok(!wantsMeeting(t), t);
  assert.equal(wantsChange("I need to change the meeting"), "change");
  assert.equal(wantsChange("meeting time maathanum"), "change");
  assert.equal(wantsChange("please cancel my appointment"), "cancel");
  assert.equal(wantsChange("change the colour of the logo"), null);
});
test("name, email and topic are read from one message or from several", () => {
  const one = takeDetails("Ravi Kumar, Ravi@Example.com, new website for my shop", empty, null, true);
  assert.deepEqual([one.name, one.email, one.topic], ["Ravi Kumar", "ravi@example.com", "new website for my shop"]);
  const first = takeDetails("I want to book a meeting about an online shop", empty, "Ravi", false);
  assert.deepEqual([first.name, first.topic, missing(first)], ["Ravi", "an online shop", ["email"]]);
  const then = takeDetails("ravi@example.com", first, "Ravi", true);
  assert.deepEqual([then.email, then.topic, missing(then)], ["ravi@example.com", "an online shop", []]);
  assert.equal(takeDetails("my name is Priya, email priya@x.in, about a logo", empty, "P", true).name, "Priya");
  assert.deepEqual(missing(takeDetails("+91 90000 00001", empty, null, true)), ["name", "email", "topic"], "a phone number is not a topic");
});
test("only free times from Monday to Friday are offered, never in the next two hours", () => {
  const now = new Date("2026-12-25T06:00:00Z"); // Friday, 11:30 am in India
  const slots = freeSlots([], now);
  assert.equal(slots.length, 9);
  assert.equal(slotTitle(slots[0]), "Fri 25 Dec, 2:00 pm");
  for (const s of slots) {
    assert.ok(Date.parse(s) >= now.getTime() + 2 * 3_600_000);
    assert.ok(!/^(Sat|Sun)/.test(slotTitle(s)));
    assert.ok(slotTitle(s).length <= 24, slotTitle(s));
  }
  const busy = [{ start: Date.parse(slots[0]) - 600_000, end: Date.parse(slots[0]) + 600_000 }];
  assert.ok(!freeSlots(busy, now).includes(slots[0]));
  assert.equal(pickSlot("", "slot:2", slots), slots[2]);
  assert.equal(pickSlot("3", undefined, slots), slots[2]);
  assert.equal(pickSlot(slotTitle(slots[1]), undefined, slots), slots[1]);
  assert.equal(pickSlot("12", undefined, slots), null);
  assert.equal(pickSlot("how long is it?", undefined, slots), null);
});
test("the list of services fits into WhatsApp and every line has an answer with a price", () => {
  const rows = menuChoices();
  assert.equal(rows.length, 10);
  assert.equal(new Set(rows.map((r) => r.id)).size, 10);
  for (const r of rows) {
    assert.ok(r.title.length <= 24 && (r.description ?? "").length <= 72, r.title);
    if (r.id === "meeting") continue;
    const a = serviceAnswer(r.id);
    assert.ok(a && /₹/.test(a.text) && a.path.startsWith("/") && a.text.length <= 1000, r.id);
  }
  assert.ok(wantsMenu("Services") && wantsMenu("price list?") && !wantsMenu("services for a hospital please"));
  assert.equal(serviceAnswer("svc:does-not-exist"), null);
});
test("what goes to another person or concerns money waits for the founder's yes", () => {
  const p = (o: unknown) => parseFounderPlan(JSON.stringify(o));
  assert.ok(needsYes(p({ action: "payment_page", name: "Ravi", amount_rupees: 5000, what: "Logo" })));
  assert.ok(needsYes(p({ action: "lead_quote", name: "Ravi Stores" })) && needsYes(p({ action: "lead_answer", name: "Ravi", answer: "no" })));
  assert.ok(needsYes(p({ action: "book_meeting", name: "Ravi", email: "r@x.in", date: "2026-12-29", time: "15:00" })));
  assert.ok(!needsYes(p({ action: "report", what: "today" })) && !needsYes(p({ action: "lead_answer", name: "Ravi", answer: "later", again_on: "2027-01-04" })));
  assert.equal(p({ action: "payment_page", name: "Ravi", amount_rupees: -5, what: "x" }).action, "none", "no negative amounts");
  assert.equal(p({ action: "book_meeting", name: "Ravi", date: "tomorrow", time: "15:00" }).action, "none");
  assert.ok(FounderPlan.safeParse({ action: "none" }).success);
  for (const t of ["YES", "ok", "seri", "send it", "aama", "👍"]) assert.ok(isYes(t), t);
  for (const t of ["yes tomorrow is better", "ok what about the price?", "no"]) assert.ok(!isYes(t), t);
  assert.ok(isNo("vendam") && isNo("cancel") && !isNo("no problem at all, go ahead"));
  for (const t of ["leads today", "payments this week", "quotation for Texspares", "innaiku yaaru kitta pesanum"]) assert.ok(looksLikeFounderAction(t), t);
});
