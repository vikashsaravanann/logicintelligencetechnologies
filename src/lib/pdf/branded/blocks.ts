import type { PDFFont, PDFImage } from "pdf-lib";
import { wrap } from "./kit";
import { BAND, BLACK, BOX, BrandedDocument, CW, EDGE, EDGE_STRONG, fitSize, L, R, ROW_LINE, SKY_FILL, TOP, WHITE, type Style } from "./document";
import { emphasise } from "./emphasis";

/** Parts that several documents share: title, parties, fact boxes, tables, signatures. */

const LABEL_SIZE = 5.625;

export function title(r: BrandedDocument, text: string, subtitle?: string): void {
  const upper = text.toUpperCase();
  let style: Style = { font: r.f.title, size: 16.5, color: BLACK, spacing: 1.5 };
  const width = (s: Style) => s.font.widthOfTextAtSize(upper.replace(/[^\x20-\x7e]/g, "x"), s.size) + (s.spacing ?? 0) * upper.length;
  while (style.size > 12.5 && width(style) > CW) style = { ...style, size: style.size - 0.25, spacing: (style.spacing ?? 0) - 0.04 };
  const lines = width(style) > CW ? wrap(upper, r.f.title, style.size, CW - 90) : [upper];
  lines.forEach((line, i) => r.centred(line, 297.6, 127.5 + i * 19, style));
  let y = 127.5 + (lines.length - 1) * 19;
  if (subtitle) {
    const s: Style = { font: r.f.brand, size: 7.5, color: BLACK, spacing: 0.3 };
    wrap(subtitle, r.f.brand, 7.5, CW - 60).forEach((line, i) => r.centred(line, 297.6, y + 16.5 + i * 11, s));
    y += 16.5 + (wrap(subtitle, r.f.brand, 7.5, CW - 60).length - 1) * 11;
  }
  r.y = y + 13;
}

export interface Party {
  label: string;
  name: string;
  lines: string[];
}

export function parties(r: BrandedDocument, both: readonly [Party, Party]): void {
  const cells = both.map((p, i) => ({ x: i ? 306.4 : 43.1, ...p, title: wrap(p.name, r.f.bold, 8.25, 227), lines: p.lines.filter(Boolean).flatMap((line) => wrap(line, r.f.regular, 7.5, 227)) }));
  const h = 23.5 + Math.max(...cells.map((p) => p.title.length * 11.6 + p.lines.length * 10.8));
  for (const p of cells) {
    r.box(p.x, r.y, 246, h, { fill: BOX, stroke: EDGE });
    r.centred(p.label.toUpperCase(), p.x + 123, r.y + 13, { font: r.f.semi, size: LABEL_SIZE, color: BLACK, spacing: 0.975 });
    p.title.forEach((line, i) => r.centred(line, p.x + 123, r.y + 26.5 + i * 11.6, { font: r.f.bold, size: 8.25, color: BLACK }));
    p.lines.forEach((line, i) => r.centred(line, p.x + 123, r.y + 26.5 + p.title.length * 11.6 + i * 10.8, { font: r.f.regular, size: 7.5, color: BLACK }));
  }
  r.y += h + 12;
}

/** The subject of the document in a wide band. */
export function subject(r: BrandedDocument, label: string, text: string): void {
  const lines = wrap(text, r.f.title, 11.25, CW - 50);
  const h = 41.6 + (lines.length - 1) * 15;
  r.box(43.1, r.y, 509.3, h, { fill: BAND, stroke: EDGE_STRONG });
  r.centred(label.toUpperCase(), 297.6, r.y + 13.1, { font: r.f.semi, size: LABEL_SIZE, color: BLACK, spacing: 0.975 });
  lines.forEach((line, i) => r.centred(line, 297.6, r.y + 30.3 + i * 15, { font: r.f.title, size: 11.25, color: BLACK, spacing: 0.225 }));
  r.y += h + 12;
}

/** Four small boxes in a row; the last one stands out. */
export function factBoxes(r: BrandedDocument, facts: readonly (readonly [label: string, value: string])[]): void {
  const w = (509.3 - (facts.length - 1) * 6.7) / facts.length;
  const cells = facts.map(([label, value]) => {
    const size = fitSize(value, r.f.title, 9.75, 7, w - 15);
    // A long value, such as a fee in words, goes on in the next lines and the whole row grows with it.
    const lines = wrap(value, r.f.title, size, w - 15);
    return { label, size, lines };
  });
  const h = 37.5 + (Math.max(...cells.map((c) => c.lines.length)) - 1) * 9.5;
  cells.forEach(({ label, size, lines }, i) => {
    const x = 43.1 + i * (w + 6.7);
    const last = i === facts.length - 1;
    r.box(x, r.y, w, h, { fill: last ? SKY_FILL : undefined, stroke: EDGE_STRONG });
    r.centred(label.toUpperCase(), x + w / 2, r.y + 12.3, { font: r.f.regular, size: LABEL_SIZE, color: BLACK, spacing: 0.825 });
    lines.forEach((line, n) => r.centred(line, x + w / 2, r.y + 26.4 + n * 9.5, { font: r.f.title, size, color: BLACK }));
  });
  r.y += h + 0.4;
}

export interface Column {
  title: string;
  width: number;
  align?: "right";
  bold?: boolean;
  /** The first line of the text (up to the first line break) is bold, such as the name of a service. */
  lead?: boolean;
}

/** A table that repeats its header on every page. A row is never split unless it is longer than a page. */
export function table(r: BrandedDocument, columns: readonly Column[], rows: readonly (readonly string[])[], size = 7.5): void {
  const scale = CW / columns.reduce((sum, c) => sum + c.width, 0);
  const cols = columns.reduce<(Column & { x: number; w: number })[]>((all, c) => [...all, { ...c, x: all.length ? all[all.length - 1].x + all[all.length - 1].w : L, w: c.width * scale }], []);
  const leading = size + 3.3;
  const cell = (text: string, c: (typeof cols)[number], y: number, font: PDFFont, color = BLACK, s = size) =>
    c.align === "right" ? r.right(text, c.x + c.w - 6, y, { font, size: s, color }) : r.text(text, c.x + 6, y, { font, size: s, color });
  const headLines = cols.map((c) => wrap(c.title, r.f.semi, 6.5, c.w - 12));
  const headH = Math.max(...headLines.map((l) => l.length)) * 9 + 8;
  const header = () => {
    r.c.rect(L, r.y, CW, headH, { fill: SKY_FILL });
    cols.forEach((c, i) => headLines[i].forEach((line, n) => cell(line, c, r.y + 11.5 + n * 9, r.f.semi, BLACK, 6.5)));
    r.y += headH;
  };
  const wrapped = rows.map((row) => cols.map((c, i) => {
    const text = row[i] ?? "";
    const cut = c.lead ? text.indexOf("\n") : -1;
    const lead = cut > 0 ? wrap(text.slice(0, cut), r.f.semi, size, c.w - 12) : [];
    return [
      ...lead.map((line) => ({ line, font: r.f.semi })),
      ...wrap(cut > 0 ? text.slice(cut + 1) : text, c.bold ? r.f.semi : r.f.regular, size, c.w - 12).map((line) => ({ line, font: c.bold ? r.f.semi : r.f.regular })),
    ];
  }));
  // The head of a table is never left alone or with a single row at the end of a page.
  r.ensure(headH + wrapped.slice(0, 2).reduce((sum, row) => sum + Math.min(12, Math.max(...row.map((l) => l.length))) * leading + 8, 0));
  if (r.y === TOP) r.y += 8.5;
  header();
  for (const row of wrapped) {
    let from = 0;
    const total = Math.max(...row.map((l) => l.length));
    while (from < total) {
      const room = Math.floor((776 - r.y - 9) / leading);
      if (room < Math.min(total - from, 50)) {
        r.newPage();
        r.y += 8.5;
        header();
      }
      const count = Math.min(total - from, Math.max(1, Math.floor((776 - r.y - 9) / leading)));
      cols.forEach((c, i) => row[i].slice(from, from + count).forEach(({ line, font }, n) => cell(line, c, r.y + 11.5 + n * leading, font)));
      r.y += count * leading + 7;
      r.c.rect(L, r.y - 0.75, CW, 0.75, { fill: ROW_LINE });
      from += count;
    }
  }
  r.y += 6;
}

export interface Signature {
  party: string;
  name: string;
  role: string;
  date: string;
  /** Drawn as handwriting. */
  signature?: string;
  /** Printed instead of a signature. */
  hint?: string;
}

export const SIGNATURE_BOX = 124;

export function signatures(r: BrandedDocument, both: readonly [Signature, Signature]): void {
  both.forEach((s, side) => {
    const x = side ? 306.4 : 43.1;
    const w = 246;
    const mid = x + w / 2;
    r.box(x, r.y, w, SIGNATURE_BOX, { stroke: EDGE_STRONG });
    // Two lines at most: a longer name is printed smaller, never cut.
    let partySize = 8.25;
    while (partySize > 5 && wrap(s.party, r.f.bold, partySize, w - 20).length > 2) partySize -= 0.25;
    const party = wrap(s.party, r.f.bold, partySize, w - 20);
    party.forEach((line, i) => r.centred(line, mid, r.y + 18 - (party.length - 1) * 4.6 + i * 10, { font: r.f.bold, size: partySize, color: BLACK }));
    if (s.signature) r.centred(s.signature, mid, r.y + 52, { font: r.f.script, size: fitSize(s.signature, r.f.script, 25, 8, w - 50), color: BLACK });
    else if (s.hint) wrap(s.hint, r.f.regular, 7.125, w - 50).forEach((line, i, all) => r.centred(line, mid, r.y + 50 - (all.length - 1 - i) * 9.5, { font: r.f.regular, size: 7.125, color: BLACK, slant: true }));
    r.c.rect(x + 22.9, r.y + 59, w - 45.8, 0.75, { fill: BLACK });
    r.centred("SIGNATURE", mid, r.y + 67.4, { font: r.f.regular, size: 5.25, color: BLACK, spacing: 0.75 });
    r.centred(s.name, mid, r.y + 83, { font: r.f.bold, size: fitSize(s.name, r.f.bold, 8.25, 5.5, w - 20), color: BLACK });
    r.centred(s.role, mid, r.y + 94, { font: r.f.regular, size: fitSize(s.role, r.f.regular, 7.5, 5, w - 20), color: BLACK });
    r.centred(s.date ? `Date: ${s.date}` : "Date: ____ / ____ / ________", mid, r.y + 109, { font: r.f.regular, size: 6.75, color: BLACK });
  });
  r.y += SIGNATURE_BOX + 2;
}

/** Label and value rows, with a QR code at the right when there is one. */
export function certificate(r: BrandedDocument, rows: [string, string][], qr: PDFImage | null): void {
  const top = r.y;
  r.facts(rows, qr ? R - 84 : R);
  if (!qr || r.y < top) return;
  const h = r.y - top;
  const size = Math.min(72, h - 16);
  r.c.rect(R - 84, top, 84, h - 0.75, { fill: WHITE });
  r.c.image(qr, R - 4 - size, top + (h - size) / 2, size, size);
}

export const sentence = (r: BrandedDocument, text: string, small = false) =>
  r.paragraph(small ? [{ text, strong: false }] : emphasise(text, r.names), small ? 7.125 : 7.5, small ? 10.3 : 10.9, BLACK);
