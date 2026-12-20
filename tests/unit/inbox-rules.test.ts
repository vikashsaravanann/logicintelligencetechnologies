import { test } from "node:test";
import assert from "node:assert/strict";
import { shouldAutoReply, replySubject } from "../../src/lib/email/inbox-rules";

const ok = { from: "ravi@acme.in", subject: "Website quote", headers: {} };

test("a normal email from a person gets a reply", () => {
  assert.equal(shouldAutoReply(ok), true);
});

test("bots, newsletters, auto-replies and our own mail never get a reply", () => {
  assert.equal(shouldAutoReply({ ...ok, from: "no-reply@bank.com" }), false);
  assert.equal(shouldAutoReply({ ...ok, from: "MAILER-DAEMON@mx.zoho.in" }), false);
  assert.equal(shouldAutoReply({ ...ok, from: "hello@logicintelligencetechnologies.in" }), false);
  assert.equal(shouldAutoReply({ ...ok, headers: { "auto-submitted": "auto-replied" } }), false);
  assert.equal(shouldAutoReply({ ...ok, headers: { "list-unsubscribe": "<mailto:x>" } }), false);
  assert.equal(shouldAutoReply({ ...ok, headers: { precedence: "bulk" } }), false);
  assert.equal(shouldAutoReply({ ...ok, subject: "Automatic reply: away" }), false);
  assert.equal(shouldAutoReply({ ...ok, subject: "Out of Office" }), false);
  assert.equal(shouldAutoReply({ ...ok, headers: { "auto-submitted": "no" } }), true);
});

test("reply subjects get one Re:", () => {
  assert.equal(replySubject("Website quote"), "Re: Website quote");
  assert.equal(replySubject("RE: Website quote"), "RE: Website quote");
  assert.equal(replySubject(""), "Re: Your message to Logic Intelligence Technologies");
});
