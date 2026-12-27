import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { emailStatus, outboxHref, readOutboxQuery, searchFilter } from "../../src/app/admin/emails/components/email-status";

test("every status that the code writes has its own word", () => {
  const written = ["sent", "queued", "processing", "retrying", "failed", "dead_letter", "simulated", "cancelled", "suppressed", "pending", "skipped"];
  for (const status of written) assert.notEqual(emailStatus(status).label, status, status);
  assert.deepEqual(emailStatus("sent"), { label: "Sent", tone: "green" });
  // An unknown word is shown as it is, never as waiting.
  assert.deepEqual(emailStatus("greylisted"), { label: "greylisted", tone: "neutral" });
  assert.deepEqual(emailStatus(null), { label: "No status", tone: "neutral" });
  assert.equal(emailStatus("constructor").label, "constructor");
  const now = Date.parse("2026-12-27T10:00:00Z");
  assert.equal(emailStatus("queued", "2026-12-28T10:00:00Z", now).label, "Scheduled");
  assert.equal(emailStatus("queued", "2026-12-27T09:00:00Z", now).label, "Waiting");
});

test("the search and the filter come from the address and are cleaned", () => {
  assert.deepEqual(readOutboxQuery({ q: " a@b.in ", status: "failed", page: "3" }), { q: "a@b.in", status: "failed", page: 3 });
  assert.deepEqual(readOutboxQuery({ status: "nonsense", page: "-2", q: ["x", "y"] }), { q: "x", status: "", page: 1 });
  assert.equal(outboxHref({ q: "a b", status: "sent", page: 2 }), "/admin/emails/outbox?q=a+b&status=sent&page=2");
  assert.equal(searchFilter('%"\\*'), null);
  // Quotes keep commas and brackets inside the search term.
  assert.equal(searchFilter('a,status.eq.x"),('), 'recipient.ilike."%a,status.eq.x),(%",subject.ilike."%a,status.eq.x),(%"');
});

test("the outbox page awaits its address values and uses the shared badge", () => {
  const read = (file: string) => readFileSync(file, "utf8");
  assert.match(read("src/app/admin/emails/outbox/page.tsx"), /await searchParams/);
  for (const page of ["src/app/admin/emails/page.tsx", "src/app/admin/emails/outbox/page.tsx"]) assert.match(read(page), /<OutboxTable/);
  assert.match(read("src/app/admin/emails/components/OutboxTable.tsx"), /<StatusBadge/);
});
