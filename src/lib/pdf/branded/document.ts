import "server-only";
import { readFile } from "node:fs/promises";
import { degrees, PDFDocument, setCharacterSpacing, type Color, type PDFFont, type PDFImage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { Canvas, clean, documentAsset, embedDocFont, fontRuns, hex, setFallbacks, tamilFonts, widthOf, wrap } from "./kit";
import { emphasise, splitClause, type TextRun } from "./emphasis";

/**
 * The document design of Logic Intelligence Technologies: A4, logos at the top left, the company's address at the top
 * right, section headings with a rule, and a footer with the reference, the logo and the page number. It is the same
 * layout as the documents of the Coimbatore Startup Community with other colours: all text is black, the page is white,
 * and light sky blue is used only for lines, boxes and the heads of tables. Every distance is in points from the top
 * left of the page.
 */

export const W = 594.96;
export const H = 841.92;
export const L = 42.75;
export const R = 552.75;
export const CW = R - L;
export const TOP = 100.5;
export const BOTTOM = 776;

/** All text. */
export const BLACK = hex("#000000");
export const WHITE = hex("#ffffff");
/** Lines that stand out, such as the rule below a section heading. */
export const SKY = hex("#38bdf8");
/** Boxes that stand out, with black text on them: the head of a table, the status and the total. */
export const SKY_FILL = hex("#bae6fd");
export const BAND = hex("#e8f6fe");
export const BOX = hex("#f6fcff");
export const EDGE = hex("#c5e8fa");
export const EDGE_STRONG = hex("#9ddaf7");
export const ROW_LINE = hex("#d9f0fc");
const LOGO_RING = hex("#9ddaf7");

export interface DocumentFonts {
  regular: PDFFont;
  semi: PDFFont;
  bold: PDFFont;
  title: PDFFont;
  brand: PDFFont;
  brandSemi: PDFFont;
  /** Handwriting, for signatures. */
  script: PDFFont;
}

export interface Style {
  font: PDFFont;
  size: number;
  color: Color;
  /** Extra space after every letter. */
  spacing?: number;
  slant?: boolean;
}

export interface Logo {
  image: PDFImage | null;
  initials: string;
}

const COMPANY_NAME = "LOGIC INTELLIGENCE TECHNOLOGIES";

type Segment = { text: string; font: PDFFont };
type Word = Segment[];

/** Text of a clause: large enough to read comfortably on a printed A4 page. */
const BODY = 8.4;
const LINE = 12.4;
const TEXT_X = 72;
export const TEXT_RIGHT = R - 4.5;

/** The fonts of every document. A Tamil font is added when `content` contains Tamil. */
export async function newDocument(content: unknown): Promise<{ doc: PDFDocument; f: DocumentFonts; lit: Logo }> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const [regular, semi, bold, title, brand, brandSemi] = await Promise.all(
    ["Inter-Regular.ttf", "Inter-SemiBold.ttf", "Inter-Bold.ttf", "Poppins-Bold.ttf", "Montserrat-Medium.ttf", "Montserrat-SemiBold.ttf"].map((file) => embedDocFont(doc, file)),
  );
  // Embedded whole: pdf-lib loses letters of this font when it is reduced to the letters in use.
  const script = await doc.embedFont(new Uint8Array(await readFile(documentAsset("Caveat.ttf"))), {
    features: { calt: false, liga: false, clig: false, rlig: false, dlig: false, ccmp: false, kern: false },
  });
  const tamil = await tamilFonts(doc, content);
  setFallbacks(regular, tamil.regular);
  setFallbacks(brand, [regular, ...tamil.regular]);
  for (const font of [semi, bold]) setFallbacks(font, tamil.bold);
  for (const font of [title, brandSemi]) setFallbacks(font, [bold, ...tamil.bold]);
  return { doc, f: { regular, semi, bold, title, brand, brandSemi, script }, lit: await builtinLogo(doc, "lit") };
}

/** One of the two logos that come with the design. */
export async function builtinLogo(doc: PDFDocument, name: "lit" | "csc"): Promise<Logo> {
  return { image: await doc.embedPng(new Uint8Array(await readFile(documentAsset(`${name}.png`)))), initials: name.toUpperCase() };
}

export function spacedWidth(text: string, s: Style): number {
  return widthOf(text, s.font, s.size) + (s.spacing ?? 0) * [...clean(text, s.font)].length;
}

/** Draws the parts that every page and every CSC document share. */
export class BrandedDocument {
  c!: Canvas;
  y = TOP;
  readonly pages: Canvas[] = [];

  constructor(
    readonly doc: PDFDocument,
    readonly f: DocumentFonts,
    readonly lit: Logo,
    /** The other party's logo, when there is one. */
    readonly partners: Logo[] = [],
    /** Names that are printed in bold wherever they occur. */
    readonly names: string[] = [],
    /** The first page is a cover: it has no small logo and no address at the top. */
    cover = false,
  ) {
    this.newPage(cover);
  }

  newPage(plain = false) {
    this.c = new Canvas(this.doc.addPage([W, H]), H);
    this.pages.push(this.c);
    this.y = TOP;
    if (plain) return;
    [this.lit, ...this.partners].forEach((logo, i) => this.logo(logo, 43.1 + i * 52.15, 40.1, 44.4));
    // The three lines are centred below each other, and the block has the same middle as the logos.
    const name: Style = { font: this.f.brandSemi, size: 7.5, color: BLACK, spacing: 0.9 };
    const middle = R - spacedWidth(COMPANY_NAME, name) / 2;
    this.centred(COMPANY_NAME, middle, 53.4, name);
    this.centred("www.logicintelligencetechnologies.in", middle, 64.6, { font: this.f.regular, size: 7, color: BLACK });
    this.centred("hello@logicintelligencetechnologies.in", middle, 75.2, { font: this.f.regular, size: 7, color: BLACK });
  }

  ensure(height: number) {
    if (this.y + height > BOTTOM) this.newPage();
  }

  text(str: string, x: number, y: number, s: Style) {
    const page = this.c.page;
    if (s.spacing) page.pushOperators(setCharacterSpacing(s.spacing));
    let cx = x;
    for (const run of fontRuns(clean(str, s.font), s.font)) {
      page.drawText(run.text, {
        x: cx, y: H - y, size: s.size, font: run.font, color: s.color, ...(s.slant ? { ySkew: degrees(12) } : {}),
      });
      cx += spacedWidth(run.text, { ...s, font: run.font });
    }
    if (s.spacing) page.pushOperators(setCharacterSpacing(0));
  }

  right(str: string, xRight: number, y: number, s: Style) {
    this.text(str, xRight - spacedWidth(str, s), y, s);
  }

  centred(str: string, x: number, y: number, s: Style) {
    this.text(str, x - spacedWidth(str, s) / 2, y, s);
  }

  /** A rounded box. `corners` limits the rounding to the top corners. */
  box(x: number, y: number, w: number, h: number, o: { fill?: Color; stroke?: Color; radius?: number; topOnly?: boolean }) {
    const r = o.radius ?? 5.7;
    const b = o.topOnly ? 0 : r;
    const d = `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${h - b} Q ${w} ${h} ${w - b} ${h} H ${b} Q 0 ${h} 0 ${h - b} V ${r} Q 0 0 ${r} 0 Z`;
    this.c.page.drawSvgPath(d, { x, y: H - y, color: o.fill, borderColor: o.stroke, borderWidth: o.stroke ? 0.75 : 0 });
  }

  logo(logo: Logo, x: number, y: number, size: number) {
    if (logo.image) this.c.image(logo.image, x + 0.4, y + 0.4, size - 0.8, size - 0.8);
    this.c.page.drawCircle({
      x: x + size / 2, y: H - y - size / 2, size: size / 2, borderColor: LOGO_RING, borderWidth: 0.75, ...(logo.image ? {} : { color: BAND }),
    });
    if (!logo.image) {
      const fs = size * 0.3;
      this.centred(logo.initials, x + size / 2, y + size / 2 + fs * 0.36, { font: this.f.title, size: fs, color: BLACK });
    }
  }

  /** Section heading with its rule. Starts a new page when `keep` points of content would not fit below it. */
  heading(title: string, keep: number) {
    const style: Style = { font: this.f.title, size: 8.625, color: BLACK, spacing: 0.9 };
    const lines = this.wrapSpaced(title.toUpperCase(), style, CW);
    if (this.y + 20.3 + 14.3 + (lines.length - 1) * 12.5 + keep > BOTTOM) this.newPage();
    this.y += this.y === TOP ? 9 : 14.3;
    lines.forEach((line, i) => this.text(line, L, this.y + 9 + i * 12.5, style));
    this.y += 14.3 + (lines.length - 1) * 12.5;
    this.c.rect(L, this.y, CW, 1.5, { fill: SKY });
    this.y += 6;
  }

  private wrapSpaced(text: string, s: Style, max: number): string[] {
    const lines: string[] = [];
    let line = "";
    for (const word of text.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && spacedWidth(next, s) > max) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    return [...lines, line];
  }

  /** The footer of every page. `left` prints a short text, such as a reference number, at the left edge. */
  footers(left?: string) {
    this.pages.forEach((c, i) => {
      this.c = c;
      c.rect(L, 782.25, CW, 0.75, { fill: EDGE });
      this.logo(this.lit, 285.4, 787.1, 24.7);
      this.centred("Logic Intelligence Technologies, Coimbatore, Tamil Nadu", 297.6, 819, { font: this.f.brandSemi, size: 5.625, color: BLACK, spacing: 0.6 });
      if (left) this.text(left, L, 819, { font: this.f.regular, size: 6, color: BLACK });
      this.right(`Page ${i + 1} of ${this.pages.length}`, R, 819, { font: this.f.regular, size: 6, color: BLACK });
    });
  }

  /** Breaks text with bold parts into lines. Every word keeps its own font. */
  rich(parts: TextRun[], size: number, width: number, first = 0): Word[][] {
    const space = widthOf(" ", this.f.regular, size);
    const words: Word[] = [];
    let open = false;
    for (const part of parts) {
      const font = part.strong ? this.f.bold : this.f.regular;
      part.text.split(/(\s+)/).forEach((piece) => {
        if (!piece) return;
        if (/^\s+$/.test(piece)) { open = false; return; }
        if (open) words[words.length - 1].push({ text: piece, font });
        else words.push([{ text: piece, font }]);
        open = true;
      });
    }
    const measure = (word: Word) => word.reduce((sum, s) => sum + widthOf(s.text, s.font, size), 0);
    const lines: Word[][] = [[]];
    let used = first;
    for (const word of words.flatMap((w) => (measure(w) <= width ? [w] : this.breakLong(w, size, width)))) {
      const w = measure(word);
      const gap = used > 0 ? space : 0;
      if (used > 0 && used + gap + w > width) {
        lines.push([word]);
        used = w;
      } else {
        lines[lines.length - 1].push(word);
        used += gap + w;
      }
    }
    return lines;
  }

  /** A word that is wider than the line, such as a long address, is broken into pieces. */
  private breakLong(word: Word, size: number, width: number): Word[] {
    return word.flatMap((s) => wrap(s.text, s.font, size, width).map((text) => [{ text, font: s.font }]));
  }

  drawLine(words: Word[], x: number, y: number, size: number, color = BLACK) {
    const space = widthOf(" ", this.f.regular, size);
    let cx = x;
    words.forEach((word, index) => {
      if (index > 0) cx += space;
      for (const s of word) {
        this.text(s.text, cx, y, { font: s.font, size, color });
        cx += widthOf(s.text, s.font, size);
      }
    });
  }

  layoutClause(clause: string) {
    const { number, title, body } = splitClause(clause);
    const parts = [...(title ? [{ text: `${title} `, strong: true }] : []), ...emphasise(body, this.names)];
    const x = number ? TEXT_X : 47.25;
    const lines = this.rich(parts, BODY, TEXT_RIGHT - x);
    return { number, x, lines, height: lines.length * LINE + 9.6 };
  }

  clause(layout: ReturnType<BrandedDocument["layoutClause"]>) {
    const { number, x, lines, height } = layout;
    this.ensure(height);
    if (this.y === TOP) this.y += 8.5;
    const base = this.y + 13.1;
    if (number) this.text(number, 47.25, base, { font: this.f.bold, size: BODY, color: BLACK });
    lines.forEach((line, i) => this.drawLine(line, x, base + i * LINE, BODY));
    this.y += height;
    this.c.rect(L, this.y - 0.75, CW, 0.75, { fill: ROW_LINE });
  }

  /** A paragraph with bold parts. */
  paragraph(parts: TextRun[], size = 7.5, leading = 10.9, color = BLACK) {
    const lines = this.rich(parts, size, CW);
    this.ensure(lines.length * leading);
    lines.forEach((line, i) => this.drawLine(line, L, this.y + 8 + i * leading, size, color));
    this.y += lines.length * leading;
  }

  /** A line of small print that must not be missed. */
  notice(lead: string, text: string) {
    const lines = this.rich([{ text: `${lead} `, strong: true }, ...emphasise(text)], 7.875, CW - 24);
    const h = lines.length * 11.4 + 11;
    this.c.rect(L, this.y, CW, h, { fill: BAND });
    this.c.rect(L, this.y, 2.25, h, { fill: SKY });
    lines.forEach((line, i) => this.drawLine(line, L + 13, this.y + 14 + i * 11.4, 7.875));
    this.y += h;
  }

  /** Rows with a small label on the left and its value beside it, as in the certificate. Amounts stand at the right edge, above the total. */
  facts(rows: [label: string, value: string][], right = R, amounts = false) {
    for (const [label, value] of rows) {
      const lines = wrap(value, this.f.regular, 7.5, right - 158);
      const h = lines.length * 10.6 + 6.4;
      this.ensure(h);
      this.text(label, 52.5, this.y + 11.2, { font: this.f.regular, size: 7.125, color: BLACK });
      const style: Style = { font: this.f.semi, size: 7.5, color: BLACK };
      lines.forEach((line, i) => (amounts ? this.right(line, 541, this.y + 11.2 + i * 10.6, style) : this.text(line, 150, this.y + 11.2 + i * 10.6, style)));
      this.y += h;
      this.c.rect(L, this.y - 0.75, CW, 0.75, { fill: ROW_LINE });
    }
  }
}

/** The largest size at which a text fits on one line. */
export function fitSize(text: string, font: PDFFont, size: number, smallest: number, width: number): number {
  let result = size;
  while (result > smallest && widthOf(text, font, result) > width) result -= 0.125;
  return result;
}
