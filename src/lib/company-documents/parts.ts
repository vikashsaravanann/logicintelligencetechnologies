import "server-only";
import { COMPANY } from "@/config/company";
import { wrap } from "@/lib/pdf/branded/kit";
import { BLACK, BOX, BrandedDocument, CW, EDGE, EDGE_STRONG, fitSize, L, newDocument, R, ROW_LINE, SKY } from "@/lib/pdf/branded/document";
import type { DocumentInput } from "./types";

/** Parts that the declaration and the consent letter share. */

export const text = (input: DocumentInput, name: string): string => {
  const value = input[name];
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, 300) : "";
};

/** The day in India, for the reference number: "20261226". */
export const dayCode = (today: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(today).replace(/-/g, "");

export async function companyDocument(input: unknown, names: string[] = [], cover = false) {
  const { doc, f, lit } = await newDocument(input);
  doc.setAuthor(COMPANY.legalName);
  return new BrandedDocument(doc, f, lit, [], [COMPANY.legalName, COMPANY.founder.name, ...names.filter(Boolean)], cover);
}

/** Label and value. Without a value there is a line, with room to write on it. */
export function particulars(r: BrandedDocument, rows: readonly (readonly [label: string, value: string, lines?: number])[]) {
  const x = L + 178;
  for (const [label, value, blanks = 1] of rows) {
    const lines = value ? wrap(value, r.f.semi, 8, R - x - 8) : [];
    const name = wrap(label, r.f.regular, 8, x - L - 18);
    const h = Math.max(value ? lines.length * 11 + 8 : 21 * blanks + 3, name.length * 11 + 8);
    r.ensure(h);
    name.forEach((line, i) => r.text(line, L + 6, r.y + (value ? 12.6 : 15.5) + i * 11, { font: r.f.regular, size: 8, color: BLACK }));
    if (value) lines.forEach((line, i) => r.text(line, x, r.y + 12.6 + i * 11, { font: r.f.semi, size: 8, color: BLACK }));
    else for (let i = 0; i < blanks; i++) r.c.rect(x, r.y + 17.5 + i * 21, R - x - 6, 0.6, { fill: BLACK });
    r.y += h;
    r.c.rect(L, r.y - 0.75, CW, 0.75, { fill: ROW_LINE });
  }
}

/** Boxes to tick, two in a row. */
export function checkboxes(r: BrandedDocument, label: string, options: readonly string[], chosen: readonly string[]) {
  const x = L + 178;
  const w = (R - x) / 2;
  const h = Math.ceil(options.length / 2) * 15 + 7;
  r.ensure(h);
  r.text(label, L + 6, r.y + 13.5, { font: r.f.regular, size: 8, color: BLACK });
  options.forEach((option, i) => {
    const bx = x + (i % 2) * w;
    const by = r.y + 6 + Math.floor(i / 2) * 15;
    r.box(bx, by, 9, 9, { stroke: BLACK, radius: 1.8 });
    if (chosen.includes(option)) r.centred("X", bx + 4.5, by + 7.4, { font: r.f.bold, size: 7.5, color: BLACK });
    r.text(option, bx + 14, by + 7.4, { font: r.f.semi, size: 8, color: BLACK });
  });
  r.y += h;
  r.c.rect(L, r.y - 0.75, CW, 0.75, { fill: ROW_LINE });
}

export interface SignBox {
  title: string;
  name?: string;
  role?: string;
  /** Lines to fill in below the signature. */
  blanks?: string[];
  /** A box for a stamp has no line for a signature. */
  stamp?: boolean;
}

/** Boxes of the same size, side by side, for a signature with a pen. */
export function signBoxes(r: BrandedDocument, boxes: readonly SignBox[], h: number) {
  r.ensure(h + 4);
  const w = (CW - (boxes.length - 1) * 14) / boxes.length;
  boxes.forEach((b, i) => {
    const x = L + i * (w + 14);
    const mid = x + w / 2;
    r.box(x, r.y, w, h, { fill: b.stamp ? BOX : undefined, stroke: EDGE_STRONG, radius: 8 });
    r.centred(b.title, mid, r.y + 17, { font: r.f.bold, size: fitSize(b.title, r.f.bold, 8.25, 6, w - 16), color: BLACK });
    if (b.stamp) return;
    const line = r.y + 62;
    r.c.rect(x + 22, line, w - 44, 0.75, { fill: BLACK });
    r.centred("SIGNATURE", mid, line + 8.5, { font: r.f.regular, size: 5.25, color: BLACK, spacing: 0.75 });
    let y = line + 23;
    if (b.name) { r.centred(b.name, mid, y, { font: r.f.bold, size: 8.25, color: BLACK }); y += 11.5; }
    if (b.role) wrap(b.role, r.f.regular, 7.5, w - 20).forEach((part) => { r.centred(part, mid, y, { font: r.f.regular, size: 7.5, color: BLACK }); y += 10.5; });
    for (const blank of b.blanks ?? []) {
      y += 5;
      r.text(blank, x + 12, y, { font: r.f.regular, size: 7.5, color: BLACK });
      const from = x + 12 + r.f.regular.widthOfTextAtSize(blank, 7.5) + 5;
      r.c.rect(from, y + 1.5, x + w - 12 - from, 0.6, { fill: BLACK });
      y += 12;
    }
  });
  r.y += h + 4;
}

/** "To", with the name of the bank or partner. */
export function addressee(r: BrandedDocument, to: string) {
  r.y += 6;
  r.box(43.1, r.y, 509.3, 27, { stroke: EDGE });
  r.centred(`To: ${to}`, 297.6, r.y + 16.6, { font: r.f.semi, size: fitSize(`To: ${to}`, r.f.semi, 8.5, 6, 490), color: BLACK });
  r.y += 27;
}

export const curvedLine = (r: BrandedDocument, mid: number, y: number, w = 26, color = SKY) => r.box(mid - w / 2, y, w, 2.2, { fill: color, radius: 1.1 });
