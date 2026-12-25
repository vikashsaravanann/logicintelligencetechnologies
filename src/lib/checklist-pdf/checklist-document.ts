import "server-only";
import { ENTERPRISE_CHECKPOINTS } from "@/data/enterpriseDeploymentChecklist";
import { BLACK, BrandedDocument, L, newDocument, R, ROW_LINE, SKY } from "@/lib/pdf/branded/document";
import { factBoxes, sentence, table, title } from "@/lib/pdf/branded/blocks";
import { wrap } from "@/lib/pdf/branded/kit";

const TEXT_X = L + 26;
const PARTS = [
  ["Requirement", "engineering_requirement"],
  ["Accepted when", "acceptance_criteria"],
  ["Evidence", "verification_evidence"],
] as const;

/**
 * The 50-point checklist in the design of the company's documents. It is made from the same data as the checklist on
 * the website. Returns the page of every checkpoint as well.
 */
export async function generateChecklistPdf(): Promise<{ bytes: Uint8Array; pages: Record<number, number>; pageCount: number }> {
  const { doc, f, lit } = await newDocument({});
  const r = new BrandedDocument(doc, f, lit, [], ["Logic Intelligence Technologies"]);
  const phases = [...new Map(ENTERPRISE_CHECKPOINTS.map((c) => [c.phase, c.phase_title])).entries()];
  const inPhase = (phase: number) => ENTERPRISE_CHECKPOINTS.filter((c) => c.phase === phase);

  title(r, "50-Point Deployment Checklist", "What Logic Intelligence Technologies checks before a web application or an AI system goes live");
  factBoxes(r, [["Points", String(ENTERPRISE_CHECKPOINTS.length)], ["Phases", String(phases.length)], ["Version", "1.0"], ["Approved by", "Vikash Saravanan"]]);
  r.heading("How to use this checklist", 60);
  r.y += 4;
  sentence(r, "Every point has a requirement, a condition for acceptance and the evidence that a reviewer looks at. Tick a point only when the evidence exists.");
  r.y += 4;
  sentence(r, "Points that do not fit your project, such as phone features on a website without them, are marked as not applicable with a short reason. A named service, such as Vercel or Supabase, stands for the service that your project uses.");
  r.y += 6;
  table(r, [{ title: "Phase", width: 10, bold: true }, { title: "Subject", width: 65 }, { title: "Points", width: 25, align: "right" }],
    phases.map(([no, name]) => { const all = inPhase(no); return [String(no), name, `${all[0].number} to ${all[all.length - 1].number}`]; }));

  const pages: Record<number, number> = {};
  for (const [no, name] of phases) {
    r.heading(`Phase ${no}: ${name}`, 110);
    for (const point of inPhase(no)) {
      const head = wrap(`${point.number}. ${point.title}`, f.bold, 8.6, R - TEXT_X);
      const parts = PARTS.map(([label, key]) => ({ label, lines: wrap(point[key], f.regular, 7.6, R - TEXT_X - 76) }));
      const height = 14 + head.length * 11.5 + parts.reduce((sum, p) => sum + p.lines.length * 10.6 + 3, 0) + 5;
      r.ensure(height);
      if (r.y === 100.5) r.y += 8.5;
      pages[point.number] = r.pages.length;
      r.box(L + 4, r.y + 7, 11, 11, { stroke: SKY, radius: 2 });
      head.forEach((line, i) => r.text(line, TEXT_X, r.y + 16 + i * 11.5, { font: f.bold, size: 8.6, color: BLACK }));
      let y = r.y + 16 + head.length * 11.5;
      for (const part of parts) {
        r.text(part.label, TEXT_X, y, { font: f.semi, size: 7.1, color: BLACK });
        part.lines.forEach((line, i) => r.text(line, TEXT_X + 76, y + i * 10.6, { font: f.regular, size: 7.6, color: BLACK }));
        y += part.lines.length * 10.6 + 3;
      }
      r.y += height;
      r.c.rect(L, r.y - 0.75, R - L, 0.75, { fill: ROW_LINE });
    }
  }
  r.footers("50-Point Deployment Checklist 1.0");
  doc.setTitle("50-Point Deployment Checklist");
  doc.setAuthor("Logic Intelligence Technologies");
  doc.setCreationDate(new Date("2026-12-25T00:00:00Z"));
  doc.setModificationDate(new Date("2026-12-25T00:00:00Z"));
  return { bytes: await doc.save(), pages, pageCount: doc.getPageCount() };
}
