// Stub server-only for standalone Node.js test runner
require.cache[require.resolve("server-only")] = {
  id: require.resolve("server-only"),
  filename: require.resolve("server-only"),
  loaded: true,
  exports: {},
} as unknown as NodeModule;

import { CANONICAL_SERVICES_CATALOG } from "../../src/lib/quotations/catalog-seed-data.ts";
import assert from "node:assert/strict";
import test from "node:test";

// Local requires after server-only stub so TS server modules load cleanly under Node.
const { detectComingSoonCapability } = require("../../src/config/logic-capabilities") as typeof import("../../src/config/logic-capabilities");
const { generateExportDocument, sanitizeFilename } = require("../../src/lib/logic/document-export") as typeof import("../../src/lib/logic/document-export");
const { activeLogicPlan } = require("../../src/lib/logic/plans") as typeof import("../../src/lib/logic/plans");
const { buildSystemPrompt } = require("../../src/lib/logic/server") as typeof import("../../src/lib/logic/server");
const { DEFAULT_SETTINGS } = require("../../src/config/logic-ai") as typeof import("../../src/config/logic-ai");
const { companyDigest } = require("../../src/lib/logic/knowledge") as typeof import("../../src/lib/logic/knowledge");

test("Coming Soon capability matrix detects image generation & HTML file export without false positives", () => {
  const img = detectComingSoonCapability("Can you generate an image of a futuristic hospital?");
  assert.equal(img?.id, "image_generation");
  assert.match(img?.reply ?? "", /beta/i);

  const html = detectComingSoonCapability("Create a downloadable HTML file for my landing page");
  assert.equal(html?.id, "html_file_export");
  assert.match(html?.reply ?? "", /beta/i);

  // Coding help / uploaded image reading must NOT trigger Coming Soon blocks
  assert.equal(detectComingSoonCapability("Explain how this React HTML button works"), null);
  assert.equal(detectComingSoonCapability("Solve every question from this uploaded image", true), null);
});

test("Founder account createwithvikash@gmail.com always resolves to Max plan", async () => {
  const plan = await activeLogicPlan("00000000-0000-4000-8000-000000000001", "createwithvikash@gmail.com");
  assert.equal(plan.id, "max");
  assert.equal(plan.name, "Max");
});

test("Document exporter creates valid .md, .docx, and .pdf binaries cleanly", async () => {
  const sample = [
    "# 2027 12th Public Exam Revision Guide",
    "",
    "Key priorities for **Tamil Nadu HSE** & **CBSE Physics**:",
    "",
    "- Electrostatics (Gauss Law, Capacitor derivations)",
    "- Current Electricity (Kirchhoff rules, Wheatstone bridge)",
    "",
    "| Chapter | Priority | Marks |",
    "| :--- | :--- | :--- |",
    "| Electrostatics | High | 5 + 3 |",
    "| Optics | Very High | 5 + 2 |",
    "",
    "```python",
    "def capacitance(q, v):",
    "    return q / v",
    "```",
  ].join("\n");

  const md = await generateExportDocument({ format: "md", title: "Physics Guide", content: sample });
  assert.equal(sanitizeFilename("Physics Guide!", "md"), "Physics-Guide.md");
  assert.ok(new TextDecoder().decode(md.bytes).includes("Electrostatics"));

  const docx = await generateExportDocument({ format: "docx", title: "Physics Guide", content: sample });
  assert.equal(docx.bytes[0], 0x50); // 'P'
  assert.equal(docx.bytes[1], 0x4b); // 'K' (ZIP / OpenXML)
  assert.ok(docx.bytes.length > 2000);

  const pdf = await generateExportDocument({ format: "pdf", title: "Physics Guide", content: sample });
  assert.equal(String.fromCharCode(...pdf.bytes.slice(0, 5)), "%PDF-");
  assert.ok(pdf.bytes.length > 2000);
  assert.equal(pdf.indicNotice, false);

  const tamilPdf = await generateExportDocument({
    format: "pdf",
    title: "Tamil Study Sheet",
    content: "வணக்கம் மாணவர்களே! Electrostatics summary: **Rs. 499** guide.",
  });
  assert.equal(String.fromCharCode(...tamilPdf.bytes.slice(0, 5)), "%PDF-");
  // Tamil is printed properly now, so nobody is told to choose another format. Other Indian scripts still get the notice.
  assert.equal(tamilPdf.indicNotice, false);
  assert.equal((await generateExportDocument({ format: "pdf", title: "Hindi", content: "नमस्ते" })).indicNotice, true);
});

test("System prompt & company digest include clarify-first, exam weightage, CLI cards, and fee facts", () => {
  const sys = buildSystemPrompt(DEFAULT_SETTINGS, "Student");
  assert.match(sys, /CLARIFY-FIRST/i);
  assert.match(sys, /16-Mark/);
  assert.match(sys, /:::lit-doc/);
  assert.match(sys, /```prompt/);

  const digest = companyDigest();
  assert.ok(digest.includes(`${CANONICAL_SERVICES_CATALOG.length} billable service items`), "the number comes from the real service list");
  assert.match(digest, /USD/);
  assert.match(digest, /4\.0%/);
  assert.match(digest, /₹49/);
});

test("identity rule hides the provider's name but never claims no outside models are used", () => {
  const { buildSystemPrompt: build } = require("../../src/lib/logic/server") as typeof import("../../src/lib/logic/server");
  const { DEFAULT_SETTINGS: defaults } = require("../../src/config/logic-ai") as typeof import("../../src/config/logic-ai");
  const sys = build(defaults, "Student");
  assert.match(sys, /Never name or guess any third-party AI provider/);
  assert.match(sys, /hosted open-source models that Logic Intelligence Technologies configures/);
  assert.doesNotMatch(sys, /own Logic models and infrastructure\.?"?$/m);
  assert.match(sys, /never claim that no outside model or provider is involved/i);
  assert.match(sys, /never say the model answering now was trained, fine-tuned or refined by LIT/);
  assert.match(sys, /still in testing/);
});

test("identity answer can't be read as 'OpenAI' and model docs name all five models", async () => {
  const { readFileSync } = await import("node:fs");
  const server = readFileSync("src/lib/logic/server.ts", "utf8");
  assert.doesNotMatch(server, /open AI models/);
  assert.match(server, /open-source models/);
  const mcp = readFileSync("src/lib/mcp/server.ts", "utf8");
  for (const n of ["Swift", "Core", "Prism", "Forge", "Apex"]) assert.match(mcp, new RegExp(`Logic ${n} 1\\.0[^"]*`), n);
  const models = readFileSync("src/config/logic-models.ts", "utf8");
  assert.match(models, /description: "Images, long documents/);
});
