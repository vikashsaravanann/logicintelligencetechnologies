import "server-only";
import { BrandedDocument, newDocument } from "@/lib/pdf/branded/document";
import { factBoxes, sentence, table, title } from "@/lib/pdf/branded/blocks";
import type { ExportReport } from "./types";

/** An admin report in the company's document design. */
export async function exportPdf(report: ExportReport): Promise<Buffer> {
  const { doc, f, lit } = await newDocument(report);
  const r = new BrandedDocument(doc, f, lit);
  title(r, report.title, report.subtitle);
  factBoxes(r, report.facts);
  for (const block of report.summary) {
    r.heading(block.title, 60);
    const share = block.rows.every((row) => row[2].endsWith("%"));
    table(r, [{ title: block.label, width: 60, bold: true }, { title: "Number", width: 18, align: "right" }, { title: share ? "Share" : "Amount", width: 22, align: "right", bold: true }], block.rows);
  }
  r.heading(report.list.title, 60);
  if (report.list.rows.length) table(r, report.list.columns, report.list.rows);
  else {
    r.y += 4;
    sentence(r, report.list.empty);
  }
  r.footers("Confidential");
  doc.setTitle(report.title);
  doc.setAuthor("Logic Intelligence Technologies");
  return Buffer.from(await doc.save());
}
