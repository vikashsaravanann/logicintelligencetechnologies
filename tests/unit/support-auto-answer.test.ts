import assert from "node:assert/strict";
import test from "node:test";
import { canAutoAnswer, parseAutoAnswer } from "../../src/lib/support/auto-answer-pure";

const base = { category: "product", priority: "Medium", subject: "What does Groundline do?", message: "Can you explain Groundline's features for a school?" };

test("simple product questions may be auto-answered", () => {
  assert.equal(canAutoAnswer(base), true);
  assert.equal(canAutoAnswer({ ...base, category: "other" }), true);
});

test("bugs, money, accounts, security and urgent tickets always go to a human", () => {
  assert.equal(canAutoAnswer({ ...base, category: "website" }), false);
  assert.equal(canAutoAnswer({ ...base, category: "payment" }), false);
  assert.equal(canAutoAnswer({ ...base, category: "account" }), false);
  assert.equal(canAutoAnswer({ ...base, priority: "High" }), false);
  assert.equal(canAutoAnswer({ ...base, priority: "Critical" }), false);
  for (const w of ["the page shows an error", "I want a refund", "my account was hacked", "OTP not coming", "this is not working"]) {
    assert.equal(canAutoAnswer({ ...base, message: w }), false, w);
  }
});

test("only a clear 'answerable' JSON verdict closes a ticket", () => {
  const good = parseAutoAnswer('{"answerable": true, "answer": "Groundline turns photos into checked, labelled facts with human review before use."}');
  assert.equal(good.answerable, true);
  assert.equal(parseAutoAnswer('{"answerable": false, "answer": ""}').answerable, false);
  assert.equal(parseAutoAnswer("I think yes").answerable, false);
  assert.equal(parseAutoAnswer('{"answerable": true, "answer": "Yes."}').answerable, false);
});
