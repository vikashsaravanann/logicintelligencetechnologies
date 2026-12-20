import assert from "node:assert/strict";
import test from "node:test";
import { parseChatSse } from "../../src/lib/console/sse-reply";

const ev = (o: object) => `data: ${JSON.stringify(o)}\n\n`;

test("status labels are not mixed into the Workbench answer", () => {
  const raw = ev({ type: "status", text: "Thinking" }) + ev({ type: "delta", text: "Hello" }) + ev({ type: "status", text: "Analyzing" }) + ev({ type: "delta", text: " world" }) + ev({ type: "done", model: "Logic Core 1.0" });
  const r = parseChatSse(raw);
  assert.equal(r.text, "Hello world");
  assert.equal(r.model, "Logic Core 1.0");
  assert.equal(r.lastStatus, "Analyzing");
});

test("errors are reported and junk lines are ignored", () => {
  const r = parseChatSse(": ping\n" + "data: {not json\n" + ev({ type: "error", error: "Daily limit reached" }));
  assert.equal(r.text, "");
  assert.equal(r.error, "Daily limit reached");
});
