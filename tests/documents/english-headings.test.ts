require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import test from "node:test";
import { CAPABILITY_BOUNDARY_PROMPT } from "../../src/config/logic-capabilities";
import { documentTitle } from "../../src/features/logic-ai/document-title";

/* eslint-disable @typescript-eslint/no-require-imports */
const { englishPart, withEnglishHeadings } = require("../../src/lib/logic/english-headings") as typeof import("../../src/lib/logic/english-headings");
const { generateExportDocument, generatePdfBytes } = require("../../src/lib/logic/document-export") as typeof import("../../src/lib/logic/document-export");
const { loadPdfParse } = require("../../src/lib/logic/pdf-runtime") as typeof import("../../src/lib/logic/pdf-runtime");
/* eslint-enable @typescript-eslint/no-require-imports */

async function read(bytes: Uint8Array): Promise<{ text: string; title: string }> {
  const { PDFParse } = await loadPdfParse();
  const parser = new PDFParse({ data: new Uint8Array(bytes) });
  const info = (await parser.getInfo()).info as { Title?: string };
  return { text: (await parser.getText()).text, title: info.Title ?? "" };
}

const TAMIL = /[\u0B80-\u0BFF]/;
const words: Record<string, string> = { "விலை price": "Price", "விலை விவரம்": "Price Details", "சேவை": "Service", "தொகை": "Amount", "முகவரி": "Address" };
const translate = async (labels: string[]) => labels.map((label) => words[label] ?? "");

test("titles, section headings and table headings become English; the details stay in Tamil", async () => {
  const content = "# விலை price\n\n## விலை விவரம்\n\n| சேவை | தொகை |\n|---|---|\n| வலைத்தளம் | ₹8,999 |\n\n**முகவரி:**\n\nஈச்சனாரி, கோயம்புத்தூர்\n\n```\n# சேவை\n```";
  const out = await withEnglishHeadings(content, "விலை price", translate);
  assert.equal(out.title, "Price");
  const lines = out.content.split("\n");
  assert.equal(lines[0], "# Price");
  assert.equal(lines[2], "## Price Details");
  assert.match(lines[4], /^\| Service \| Amount \|$/);
  assert.ok(lines[6].includes("வலைத்தளம்"), "table details are not changed");
  assert.equal(lines[8], "**Address:**");
  assert.equal(lines[10], "ஈச்சனாரி, கோயம்புத்தூர்");
  assert.equal(lines[13], "# சேவை", "code is not changed");
});

test("English documents are returned as they are and the model is not called", async () => {
  const never = async (): Promise<string[]> => assert.fail("the model must not be called");
  const content = "# Price\n\nமுகவரி: கோயம்புத்தூர்";
  assert.deepEqual(await withEnglishHeadings(content, "Price", never), { content, title: "Price" });
});

test("a title is never Tamil, even when the model fails or answers badly", async () => {
  assert.equal(englishPart("விலை price"), "Price");
  assert.equal(englishPart("விலை (Price List)"), "Price List");
  assert.equal(englishPart("விலை"), "");
  for (const bad of [async () => null, async () => { throw new Error("offline"); }, async (l: string[]) => l]) {
    assert.equal((await withEnglishHeadings("விலை ₹8,999", "விலை price", bad)).title, "Price");
    assert.equal((await withEnglishHeadings("விலை ₹8,999", "விலை", bad)).title, "Logic Super Intelligence Document");
  }
});

test("the downloaded file has an English title and an English file name", async () => {
  const out = await generateExportDocument({ format: "pdf", title: "விலை price", filename: "price", content: "## விலை price\n\nமுகவரி: ஈச்சனாரி" });
  const { title } = await read(out.bytes);
  assert.ok(title && !TAMIL.test(title), title);
  assert.equal(out.filename, "price.pdf");
  assert.equal(out.indicNotice, false, "a Tamil address can be printed");
});

test("the opening heading is not printed twice", async () => {
  const { bytes } = await generatePdfBytes("## Price List\n\nWebsite ₹8,999", "Price List");
  const { text } = await read(bytes);
  assert.equal(text.match(/price list/gi)?.length, 1);
});

test("an answer is named after its heading, never after a whole sentence", () => {
  assert.equal(documentTitle("Here is the price list you asked for.\n\n## Website Price List\n\n- One"), "Website Price List");
  assert.equal(documentTitle("**Price Details:**\n\n₹8,999"), "Price Details");
  assert.equal(documentTitle("Website plan\n\nStep one."), "Website plan");
  assert.equal(documentTitle("Sure, this is a complete answer in one long sentence."), "Logic Super Intelligence Answer");
  assert.match(CAPABILITY_BOUNDARY_PROMPT, /every table column heading are in professional English/);
});
