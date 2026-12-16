/**
 * Wiz Zero-Knowledge Structural Private File Debugger (TypeScript CLI).
 * DPDP Act 2023 safe: outputs ONLY structural metrics (bytes, page count,
 * header type, char counts per page, parser error codes). NEVER outputs or logs
 * document body text, filenames containing PII, Author, Title, Subject, or Creator.
 *
 * Usage: npx tsx scripts/diagnose-file-structure.ts <path-to-file>
 */
import { readFileSync } from "node:fs";
import { extname } from "node:path";

async function inspectStructure(filePath: string) {
  const buf = readFileSync(filePath);
  const ext = extname(filePath).toLowerCase();
  const report: Record<string, unknown> = {
    extension: ext || "unknown",
    byteSize: buf.length,
    headerMagic: buf.subarray(0, 8).toString("hex"),
    strippedMetadata: ["Author", "Title", "Subject", "Creator", "BodyText"],
    dpdpZeroKnowledge: true,
  };

  if (ext === ".pdf") {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: new Uint8Array(buf) });
    try {
      const info = (await parser.getText({ first: 40 })) as {
        total?: number;
        pages?: Array<{ text?: string }>;
        text?: string;
      };
      report.pageCount = info.total ?? info.pages?.length ?? 0;
      report.perPageCharCounts = Array.isArray(info.pages)
        ? info.pages.map((p) => (p.text ?? "").trim().length)
        : [(info.text ?? "").trim().length];
      report.likelyScanned = Array.isArray(report.perPageCharCounts)
        ? report.perPageCharCounts.every((n) => Number(n) < 20)
        : true;
    } catch (err) {
      report.parserErrorCode = err instanceof Error ? err.name : "ParseError";
    } finally {
      await parser.destroy().catch(() => undefined);
    }
  } else {
    const text = buf.toString("utf8");
    report.lineCount = text.split(/\r?\n/).length;
    report.charCount = text.length;
    report.pipeTableRows = text.split(/\r?\n/).filter((l) => l.includes("|")).length;
  }

  console.log(JSON.stringify(report, null, 2));
}

const target = process.argv[2];
if (!target) {
  console.log(JSON.stringify({ usage: "npx tsx scripts/diagnose-file-structure.ts <file>", dpdpZeroKnowledge: true }));
} else {
  void inspectStructure(target);
}
