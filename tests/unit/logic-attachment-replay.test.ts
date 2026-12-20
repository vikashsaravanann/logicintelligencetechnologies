import assert from "node:assert/strict";
import test from "node:test";
import { buildAttachmentReplay, REPLAY_CHARS } from "../../src/lib/logic/attachment-replay";

test("a PDF sent earlier is replayed on the follow-up, with far more than 6,000 characters", () => {
  const long = "x".repeat(15_000);
  const r = buildAttachmentReplay([
    { role: "user", content: "summarise this", attachments: [{ name: "report.pdf", kind: "pdf", excerpt: long }] },
    { role: "assistant", content: "Here is the summary" },
  ]);
  assert.match(r.turns[0].content, /\[Previously attached files\]\n--- report\.pdf ---/);
  assert.ok(r.turns[0].content.includes(long), "the whole 15,000-character excerpt is kept");
  assert.equal(r.turns[1].content, "Here is the summary");
});

test("older files are shortened, the newest file keeps the larger budget", () => {
  const big = "y".repeat(30_000);
  const r = buildAttachmentReplay([
    { role: "user", content: "a", attachments: [{ name: "old.pdf", kind: "pdf", excerpt: big }] },
    { role: "assistant", content: "ok" },
    { role: "user", content: "b", attachments: [{ name: "new.pdf", kind: "pdf", excerpt: big }] },
  ]);
  assert.ok(r.turns[0].content.length < REPLAY_CHARS.older + 200);
  assert.ok(r.turns[2].content.length > REPLAY_CHARS.latest);
});

test("images from the newest image turn are re-attached by storage path", () => {
  const r = buildAttachmentReplay([
    { role: "user", content: "old", attachments: [{ name: "a.png", kind: "image", path: "u/1-a.png" }] },
    { role: "assistant", content: "it shows a chart" },
    { role: "user", content: "what is this", attachments: [{ name: "b.png", kind: "image", path: "u/2-b.png" }, { name: "scan.pdf", kind: "pdf", path: "u/3-scan.pdf" }] },
  ]);
  assert.deepEqual(r.imagePaths, ["u/2-b.png", "u/3-scan.pdf"]);
  assert.match(r.turns[0].content, /a\.png --- \(image, described in the earlier reply\)/);
  assert.match(r.turns[2].content, /b\.png --- \(image, re-attached below\)/);
});

test("no attachments, nothing replayed", () => {
  const r = buildAttachmentReplay([{ role: "user", content: "hi" }]);
  assert.deepEqual(r, { turns: [{ role: "user", content: "hi" }], imagePaths: [] });
});
