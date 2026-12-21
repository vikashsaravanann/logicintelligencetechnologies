import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { signerGate, missingClauseAcceptances } from "../../src/lib/agreements/signing-gate";

// Anyone holding the link could sign before. Only the person the agreement was
// sent to, signed in with that email, may sign, and every clause must be accepted.

test("signing needs a signed-in user whose email is the recipient's", () => {
  assert.equal(signerGate(null, "partner@csc.org"), "sign_in");
  assert.equal(signerGate("someone@else.com", "partner@csc.org"), "wrong_account");
  assert.equal(signerGate("  Partner@CSC.org ", "partner@csc.org"), "ok");
});

test("every clause must be accepted, one by one", () => {
  const ids = ["c1", "c2", "c3"];
  assert.deepEqual(missingClauseAcceptances(ids, ["c1", "c3"]), ["c2"]);
  assert.deepEqual(missingClauseAcceptances(ids, []), ids);
  assert.deepEqual(missingClauseAcceptances(ids, ["c3", "c2", "c1", "extra"]), []);
});

test("the sign API checks the session, clause acceptance and an existing signature", () => {
  const src = readFileSync(new URL("../../src/app/api/agreements/[token]/sign/route.ts", import.meta.url), "utf8");
  assert.match(src, /signerGate\(/);
  assert.match(src, /missingClauseAcceptances\(/);
  assert.match(src, /status === "signed"/);
});

test("Save as PDF hides the skip link and keeps sub-clauses whole", () => {
  const css = readFileSync(new URL("../../src/components/agreements/agreement-print.css", import.meta.url), "utf8");
  assert.match(css, /\.lit-skip/);
  assert.match(css, /\.agreement-subclause[\s\S]*?break-inside:\s*avoid/);
  assert.match(css, /box-decoration-break:\s*clone/);
});
