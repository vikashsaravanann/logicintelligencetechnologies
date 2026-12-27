import assert from "node:assert/strict";
import { test } from "node:test";
import { AUTO_LIMIT_PAISE, chatText, clearYes, due, emailText, firstPart, founderNote, founderOrder, howToPay, pickOrders, reminderStep, canStart, stateText, type ServiceOrder } from "../../src/lib/orders/rules";
import { WEBSITE_REPAIRS } from "../../src/config/website-repair";

const order = (o: Partial<ServiceOrder> = {}): ServiceOrder => ({
  id: "1", token: "t", number: "LIT-2026-1001", kind: "repair", status: "sent", channel: "whatsapp", chat_id: "919000000001", lead_id: "l", booking_id: null, quotation_id: null,
  customer_name: "Ravi", company_name: "Ravi Stores", customer_email: "ravi@example.com", customer_phone: "+91 90000 00001", billing: {}, country: "IN",
  title: "Website repair for Ravi Stores", facts: [["Website", "example.com"], ["What is wrong", "The call button does not work"]], work: "The correct link on every page", duration: "1 hour", picture: null,
  total_paise: 99_900, first_paise: 0, price_text: null, why: null, send_at: null, sent_at: "2026-12-27T06:00:00Z", opened_at: null, accepted_at: null, first_paid_at: null, repaired_at: null, paid_at: null,
  reminders: 0, reminded_at: null, stars: null, feedback: null, created_at: "2026-12-27T05:50:00Z", updated_at: "2026-12-27T06:00:00Z",
  intake: {}, hours: 1, consent_at: null, consent_text: null, access: {}, access_at: null, access_removed_at: null, change: null, report: {}, ...o,
});

test("a small repair is paid afterwards, a larger one in two halves that add up", () => {
  assert.equal(firstPart(99_900), 0);
  assert.equal(firstPart(499_900), 0);
  assert.equal(firstPart(500_000), 250_000);
  assert.equal(firstPart(699_900), 350_000);
  for (const r of WEBSITE_REPAIRS) {
    const first = firstPart(r.pricePaise), o = order({ total_paise: r.pricePaise, first_paise: first });
    assert.equal(first % 100, 0, "full rupees only");
    assert.ok(r.pricePaise <= AUTO_LIMIT_PAISE, "every fixed price goes out by itself");
    const start = due(o), end = due({ ...o, status: "repaired", first_paid_at: first ? "2026-12-28T00:00:00Z" : null });
    assert.equal((start?.paise ?? 0) + (end?.paise ?? 0), r.pricePaise);
  }
});
test("nothing can be paid before the quotation is out, after it is paid, or with a foreign card", () => {
  for (const status of ["ask", "held", "stopped", "paid"] as const) assert.equal(due(order({ status, total_paise: 699_900, first_paise: 350_000 })), null);
  assert.equal(due(order({ status: "accepted" })), null, "a small repair is not finished yet");
  assert.deepEqual(due(order({ status: "repaired" })), { part: "all", paise: 99_900 });
  assert.equal(due(order({ status: "repaired", country: "GB" })), null);
  assert.equal(due(order({ status: "accepted", total_paise: 699_900, first_paise: 350_000, first_paid_at: "2026-12-28T00:00:00Z" })), null, "the first half is never asked twice");
  assert.deepEqual(due(order({ status: "repaired", total_paise: 699_900, first_paise: 350_000 })), { part: "all", paise: 699_900 }, "repaired before the first half came");
  assert.deepEqual(due(order({ kind: "meeting", total_paise: 4_900, first_paise: 4_900 })), { part: "all", paise: 4_900 });
  assert.equal(due(order({ kind: "project" })), null, "a project is paid on its own page");
  assert.ok(canStart(order()) && !canStart(order({ first_paise: 350_000 })) && !canStart(order({ status: "accepted" })));
});
test("only a yes without an if starts something by itself", () => {
  for (const t of ["Yes", "yes please", "Ok send", "Sure, send it to me", "Send it", "seri anuppunga", "Yes please start", "start", "Go ahead", "Yes.\n\nRegards\nRavi\n> On Monday Vikash wrote: no obligation"]) assert.ok(clearYes(t), t);
  for (const t of ["No", "Yes but we have our own developer", "ok, not now", "Yes, later", "How much?", "Who are you?", "ok vendam", "Yes I already repaired it", "stop"]) assert.ok(!clearYes(t), t);
});
test("the founder stops, releases and finishes orders with short words", () => {
  assert.deepEqual(founderOrder("STOP"), { act: "stop", name: "" });
  assert.deepEqual(founderOrder("stop 1001"), { act: "stop", name: "1001" });
  assert.deepEqual(founderOrder("Send LIT-2026-1001."), { act: "send", name: "LIT-2026-1001" });
  assert.deepEqual(founderOrder("repaired Ravi Stores"), { act: "repaired", name: "Ravi Stores" });
  assert.equal(founderOrder("please stop writing so long texts"), null);
  assert.equal(founderOrder("leads today"), null);
  const all = [order(), order({ number: "LIT-2026-1002", company_name: "Kovai Motors", customer_name: "Kovai Motors" })];
  assert.equal(pickOrders(all, "").length, 2);
  assert.deepEqual(pickOrders(all, "1002").map((o) => o.number), ["LIT-2026-1002"]);
  assert.deepEqual(pickOrders(all, "ravi").map((o) => o.number), ["LIT-2026-1001"]);
  assert.equal(pickOrders(all, "email to Ravi about the invoice").length, 0, "other orders of the founder are not taken for this");
});
test("two reminders, then the founder is told, then silence", () => {
  const at = (days: number) => new Date(Date.parse("2026-12-27T06:00:00Z") + days * 86_400_000);
  assert.equal(reminderStep(order(), at(1.9)), null);
  assert.equal(reminderStep(order(), at(2)), "remind");
  assert.equal(reminderStep(order({ reminders: 1 }), at(4)), null);
  assert.equal(reminderStep(order({ reminders: 1 }), at(5)), "remind");
  assert.equal(reminderStep(order({ reminders: 2 }), at(6)), null);
  assert.equal(reminderStep(order({ reminders: 2 }), at(7)), "tell");
  assert.equal(reminderStep(order({ reminders: 3 }), at(90)), null);
  assert.equal(reminderStep(order({ status: "accepted" }), at(30)), null, "nobody is reminded while we work");
  assert.equal(reminderStep(order({ kind: "meeting" }), at(30)), null);
});
test("the texts show the right amount in both languages and never ask for a password", () => {
  const half = order({ total_paise: 699_900, first_paise: 350_000 });
  for (const language of ["english", "tanglish", "tamil"] as const) {
    const offer = chatText("offer", order(), language), again = chatText("again", half, language);
    assert.match(offer.text, /₹999/); assert.match(offer.text, /The call button does not work/);
    assert.equal(again.button, "Pay ₹3,500"); assert.match(again.text, /₹3,500/);
    assert.ok(!/undefined|null|NaN/.test(offer.text + again.text));
    for (const say of ["wait", "offer", "started", "again", "repaired", "remind", "first", "paid", "no", "later", "meeting", "confirmed", "stars", "access", "bigger", "sorry"] as const) {
      const c = chatText(say, { ...half, change: { paise: 899_900, hours: 15, reason: "The plugin is broken too.", at: "2026-12-28T06:00:00Z" } }, language, "₹3,500");
      assert.ok(c.button.length <= 20, `${say}: WhatsApp allows 20 letters on a button`);
      assert.ok(c.text.length <= 1000, `${say}: too long for a card`);
      assert.ok(!/[\u0B80-\u0BFF]/.test(c.text), "Tamil is written in English letters");
      assert.ok(!/send (us )?(your|the) password/i.test(c.text));
    }
  }
  assert.match(howToPay(half), /₹3,500 before the start and ₹3,499 when everything works/);
  assert.match(emailText("repaired", order({ status: "repaired" })).button, /₹999/);
  assert.match(emailText("offer", order({ country: "GB", price_text: "$25" })).paragraphs.join(" "), /You pay when the repair works/);
  const change = { paise: 299_900, hours: 3, reason: "The plugin behind the button is broken too.", at: "2026-12-28T06:00:00Z" };
  for (const say of ["offer", "started", "access", "bigger", "sorry", "repaired", "remind"] as const) {
    const m = emailText(say, order({ change, report: { sorry: "The source of the plugin is lost." } })), all = [m.subject, m.title, m.button, ...m.paragraphs].join(" ");
    assert.ok(!/undefined|null|NaN|\.\./.test(all), `${say}: ${all}`);
    assert.ok(!/\bfree\b|cashfree|—/i.test(all), say);
  }
  assert.match(emailText("bigger", order({ change })).paragraphs.join(" "), /₹2,999\. Before it was ₹999/);
  assert.match(emailText("sorry", order({ report: { sorry: "The source is lost." }, first_paid_at: "2026-12-28T06:00:00Z", first_paise: 350_000 })).paragraphs.join(" "), /You pay nothing\. The ₹3,500 that you have paid come back/);
  assert.match(emailText("repaired", order({ status: "repaired", report: { changed: "New number in the header" }, repaired_at: "2026-12-28T06:00:00Z" })).paragraphs.join(" "), /What we changed: New number in the header\.[\s\S]*7 days of support are included[\s\S]*4 January 2027/);
});
test("the founder reads the reason for the price and the exact answer to give", () => {
  const ask = founderNote(order({ status: "ask", total_paise: 7_500_000, why: "Need: a shop" }), "ask");
  const text = [ask.title, ...ask.lines].join("\n");
  assert.match(text, /Need: a shop/); assert.match(text, /₹75,000/); assert.match(text, /SEND 1001/); assert.match(text, /STOP 1001/);
  assert.match(founderNote(order(), "waiting").lines.join("\n"), /Answer STOP to hold it/);
  assert.match(founderNote(order({ status: "accepted" }), "accepted").lines.join("\n"), /ACCESS 1001/);
  assert.match(founderNote(order({ status: "accepted" }), "access").lines.join("\n"), /copy of the website first[\s\S]*REPAIRED 1001: what you changed/);
  assert.match(founderNote(order({ status: "accepted" }), "bigger-no").lines.join("\n"), /CANNOT 1001/);
});
test("the state of a repair in one line, for the list of the founder", () => {
  const time = () => "14:05";
  assert.equal(stateText(order({ status: "accepted" }), time), "Said yes: waits for the access");
  assert.equal(stateText(order({ status: "accepted", first_paid_at: "x" }), time), "First half paid: waits for the access");
  assert.equal(stateText(order({ status: "accepted", access_at: "x" }), time), "Access is there since 14:05: repair it now");
  assert.equal(stateText(order({ status: "accepted", access_at: "x", change: { paise: 1, hours: null, reason: "", at: "" } }), time), "Waits for their OK to the new price");
});
