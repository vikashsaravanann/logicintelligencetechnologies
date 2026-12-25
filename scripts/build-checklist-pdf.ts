/**
 * Writes the 50-point checklist PDF from src/data/enterpriseDeploymentChecklist.ts and puts the page of every point
 * into the data file. Run it after a change to the checklist:  npx tsx scripts/build-checklist-pdf.ts
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;

async function main() {
  const { generateChecklistPdf } = await import("../src/lib/checklist-pdf/checklist-document");
  const { bytes, pages, pageCount } = await generateChecklistPdf();
  writeFileSync("private/checklist/website-development-checklist.pdf", bytes);
  const file = "src/data/enterpriseDeploymentChecklist.ts";
  let source = readFileSync(file, "utf8");
  for (const [point, page] of Object.entries(pages)) {
    source = source.replace(new RegExp(`("number": ${point},[\\s\\S]*?"pdf_page": )\\d+`), `$1${page}`);
  }
  const hash = createHash("sha256").update(bytes).digest("hex");
  source = source.replace(/source_pdf_sha256: "[0-9a-f]{64}"/, `source_pdf_sha256: "${hash}"`).replace(/source_pages: \d+/, `source_pages: ${pageCount}`);
  source = source.replace(/( \* SHA-256: )[0-9a-f]{64}/, `$1${hash}`);
  writeFileSync(file, source);
  console.log(`${pageCount} pages, ${bytes.length} bytes, ${hash}`);
}

void main();
