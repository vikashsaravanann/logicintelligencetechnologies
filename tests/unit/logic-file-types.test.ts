import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

// attachments.ts imports "server-only"; stub it for a plain Node test.
const req = createRequire(import.meta.url);
req.cache[req.resolve("server-only")] = { exports: {} } as NodeJS.Module;

const load = async () => ({
  ...(await import("../../src/config/logic-attachments.ts")),
  ...(await import("../../src/lib/logic/attachments.ts")),
});

test("everyday text and code files are accepted and upload as plain text", async () => {
  const { checkAttachment, attachmentType, ACCEPT_ATTR } = await load();
  for (const name of ["notes.md", "data.csv", "page.html", "a.txt", "config.json", "feed.xml", "ci.yaml", "ci.yml", "sheet.tsv", "app.log", "main.py", "index.ts", "App.tsx", "query.sql", "style.css", "run.sh"]) {
    assert.equal(checkAttachment(name, 100), null, name);
    assert.ok(attachmentType(name), name);
    assert.ok(ACCEPT_ATTR.includes(name.slice(name.lastIndexOf("."))), `${name} is in the picker`);
  }
  for (const name of ["config.json", "main.py", "query.sql"]) assert.equal(attachmentType(name)?.mime, "text/plain", name);
});

test("videos and secrets files stay blocked", async () => {
  const { checkAttachment } = await load();
  assert.match(checkAttachment("clip.mp4", 100) ?? "", /Videos/);
  assert.ok(checkAttachment(".env", 100));
  assert.ok(checkAttachment("tool.exe", 100));
});

test("each text type is read back with its content", async () => {
  const { readFileBuffer } = await load();
  const cases: Array<[string, string, RegExp]> = [
    ["notes.md", "# Budget\n- Venue: 12000", /Venue: 12000/],
    ["data.csv", "item,amount\nvenue,12000\nfood,8000", /food/],
    ["page.html", "<html><body><h1>Revenue</h1><p>42000</p><script>x()</script></body></html>", /Revenue[\s\S]*42000/],
    ["config.json", '{"event":"Women Entrepreneurs Meet","total":42000}', /Women Entrepreneurs Meet/],
    ["main.py", "def total():\n    return 42000\n", /return 42000/],
    ["a.txt", "Plain text body", /Plain text body/],
  ];
  for (const [name, body, re] of cases) {
    const r = await readFileBuffer(name, Buffer.from(body, "utf8"));
    assert.equal(r.error, undefined, `${name}: ${r.error}`);
    assert.match(r.text ?? "", re, name);
  }
});

test("a text PDF is read back with its words", async () => {
  const { readFileBuffer } = await load();
  const pdf = Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
      "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 144]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n" +
      "4 0 obj<</Length 52>>stream\nBT /F1 18 Tf 20 100 Td (Revenue 42000 INR) Tj ET\nendstream endobj\n" +
      "5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF",
  );
  const r = await readFileBuffer("Financial_Report.pdf", pdf);
  assert.equal(r.error, undefined, r.error);
  assert.match(r.text ?? "", /Revenue 42000 INR/);
});
