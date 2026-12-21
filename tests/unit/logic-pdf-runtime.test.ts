import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// On Vercel every PDF failed with "DOMMatrix is not defined": pdfjs loads
// @napi-rs/canvas with a dynamic require, so the file tracer never shipped it.
// The reader must set up the canvas globals itself, from a static import.

test("installPdfGlobals provides DOMMatrix, ImageData and Path2D when they are missing", async () => {
  const g = globalThis as Record<string, unknown>;
  const saved = { DOMMatrix: g.DOMMatrix, ImageData: g.ImageData, Path2D: g.Path2D };
  delete g.DOMMatrix;
  delete g.ImageData;
  delete g.Path2D;
  try {
    const { installPdfGlobals } = await import("../../src/lib/logic/pdf-runtime.ts");
    installPdfGlobals();
    assert.equal(typeof g.DOMMatrix, "function");
    assert.equal(typeof g.ImageData, "function");
    assert.equal(typeof g.Path2D, "function");
    const m = new (g.DOMMatrix as new () => { a: number })();
    assert.equal(m.a, 1);
  } finally {
    Object.assign(g, saved);
  }
});

test("a real PDF parses after the globals are installed", async () => {
  const { loadPdfParse } = await import("../../src/lib/logic/pdf-runtime.ts");
  const { PDFParse } = await loadPdfParse();
  const pdf = Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
      "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 144]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n" +
      "4 0 obj<</Length 52>>stream\nBT /F1 18 Tf 20 100 Td (Revenue 42000 INR) Tj ET\nendstream endobj\n" +
      "5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF",
  );
  const parser = new PDFParse({ data: new Uint8Array(pdf) });
  try {
    const out = (await parser.getText()) as { text?: string };
    assert.match(out.text ?? "", /Revenue 42000 INR/);
  } finally {
    await parser.destroy();
  }
});

test("the attachment reader loads pdf-parse only through the runtime helper", () => {
  const src = readFileSync(new URL("../../src/lib/logic/attachments.ts", import.meta.url), "utf8");
  assert.doesNotMatch(src, /import\(\s*["']pdf-parse["']\s*\)/);
  assert.match(src, /loadPdfParse\(\)/);
});

test("the canvas package ships with every API function", () => {
  const cfg = readFileSync(new URL("../../next.config.ts", import.meta.url), "utf8");
  assert.match(cfg, /serverExternalPackages:[^\]]*'@napi-rs\/canvas'/);
  assert.match(cfg, /\.\/node_modules\/@napi-rs\/canvas\/\*\*\/\*/);
  assert.match(cfg, /\.\/node_modules\/@napi-rs\/canvas-linux-x64-gnu\/\*\*\/\*/);
});
