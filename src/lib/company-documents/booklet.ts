import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { appendBezierCurve, clip, closePath, endPath, LineCapStyle, lineTo, moveTo, popGraphicsState, pushGraphicsState, type Color, type PDFFont, type PDFImage } from "pdf-lib";
import { COMPANY } from "@/config/company";
import { emphasise } from "@/lib/pdf/branded/emphasis";
import { BAND, BLACK, BrandedDocument, CW, EDGE, EDGE_STRONG, H, L, R, ROW_LINE, SKY_FILL, TOP, WHITE } from "@/lib/pdf/branded/document";
import { embedPlainFont, fullDate, hex, setFallbacks, widthOf, wrap } from "@/lib/pdf/branded/kit";
import { ICONS, type IconName } from "./icons";
import { companyDocument } from "./parts";

/** The layout that the company profile and the brand book share: cover, contents, and chapters with headings and lines. */

/** The colours of the brand, for lines and small icons only: all text is black, as in the other documents. */
export const BLUE = hex("#0B94DE");
const TEAL = hex("#45D9D2");
const VIOLET = hex("#A17ED7");
const NAVY = hex("#0D1B3E");
const ACCENTS = [BLUE, TEAL, VIOLET, NAVY];

export const SIZE = 8.8;
export const LEADING = 13;
const COLUMN = L + 158;
export const MIDDLE = L + CW / 2;

const asset = (name: string) => path.join(process.cwd(), "src/lib/company-documents/assets", name);

/** The fonts of the website that the other documents do not need. */
export type WebsiteFont = "Lora-Medium" | "Lora-Italic" | "Poppins-Regular" | "Poppins-SemiBold" | "Poppins-ExtraBold" | "JetBrainsMono-Medium";

/** Wrapped text whose last line is not left with a single short word. */
export function evenLines(text: string, font: PDFFont, size: number, width: number, always = true): string[] {
  const lines = wrap(text, font, size, width);
  if (lines.length < 2 || (!always && widthOf(lines[lines.length - 1], font, size) > width * 0.3)) return lines;
  let best = lines;
  for (let w = width - 4; w > width * 0.6; w -= 4) {
    const next = wrap(text, font, size, w);
    if (next.length > lines.length) break;
    best = next;
    if (!always && widthOf(next[next.length - 1], font, size) > width * 0.45) break;
  }
  return best;
}

/** Name, text, and a small line below the text. */
export type Entry = readonly [name: string, body: string, note?: string];

/** Groups up to this height are not divided between two pages. */
const KEEP = 250;

export interface CoverFact {
  icon: IconName;
  label: string;
  value: string;
}

export class Booklet {
  private section = 0;
  /** A chapter begins below the one before when that one ends above this height. */
  joinAbove = 0;
  readonly contents: { title: string; about: string; page: number }[] = [];
  private readonly images = new Map<string, Promise<PDFImage>>();

  private constructor(
    readonly r: BrandedDocument,
    /** Lora, the font of the headline on the website. */
    readonly slogan: PDFFont,
  ) {}

  static async create(names: string[]): Promise<Booklet> {
    const r = await companyDocument(null, names, true);
    return new Booklet(r, await Booklet.websiteFont(r, "Lora-Italic"));
  }

  private static async websiteFont(r: BrandedDocument, name: WebsiteFont): Promise<PDFFont> {
    const font = await embedPlainFont(r.doc, new Uint8Array(await readFile(asset(`${name}.ttf`))));
    setFallbacks(font, [r.f.regular]);
    return font;
  }

  font(name: WebsiteFont): Promise<PDFFont> {
    return Booklet.websiteFont(this.r, name);
  }

  picture(name: string): Promise<PDFImage> {
    let image = this.images.get(name);
    if (!image) {
      image = readFile(asset(name)).then((bytes) => (name.endsWith(".jpg") ? this.r.doc.embedJpg(new Uint8Array(bytes)) : this.r.doc.embedPng(new Uint8Array(bytes))));
      this.images.set(name, image);
    }
    return image;
  }

  /** A picture with curved corners and a thin line around it. */
  async framed(file: string, x: number, y: number, w: number, h: number, radius: number) {
    const { r } = this;
    const image = await this.picture(file);
    const [left, right, top, bottom] = [x, x + w, H - y, H - y - h];
    const k = radius * 0.4477;
    r.c.page.pushOperators(
      pushGraphicsState(), moveTo(left + radius, top), lineTo(right - radius, top), appendBezierCurve(right - k, top, right, top - k, right, top - radius),
      lineTo(right, bottom + radius), appendBezierCurve(right, bottom + k, right - k, bottom, right - radius, bottom),
      lineTo(left + radius, bottom), appendBezierCurve(left + k, bottom, left, bottom + k, left, bottom + radius),
      lineTo(left, top - radius), appendBezierCurve(left, top - k, left + k, top, left + radius, top), closePath(), clip(), endPath(),
    );
    r.c.image(image, x, y, w, h);
    r.c.page.pushOperators(popGraphicsState());
    r.box(x, y, w, h, { stroke: EDGE_STRONG, radius });
  }

  icon(name: IconName, middleX: number, middleY: number, size: number, color: Color = BLUE) {
    this.r.c.page.drawSvgPath(ICONS[name], { x: middleX - size / 2, y: H - middleY + size / 2, scale: size / 24, borderColor: color, borderWidth: 1.8, borderLineCap: LineCapStyle.Round });
  }

  /** An icon in a small circle. */
  badge(name: IconName, middleX: number, middleY: number, radius = 11.5) {
    this.r.c.page.drawCircle({ x: middleX, y: H - middleY, size: radius, color: BAND, borderColor: EDGE_STRONG, borderWidth: 0.75 });
    this.icon(name, middleX, middleY, radius * 1.14);
  }

  /** The first page: logo, title, and one frame with the facts, a second part and the ways to reach the company. */
  async cover(o: { label: string; intro: string; factsTitle: string; facts: readonly CoverFact[]; partTitle: string; partHeight: number; part: (top: number) => void; today: Date }) {
    const { r } = this;
    const page = r.c.page;
    const logo = await this.picture("logo-lit.png");
    // The logo stands in the middle of two fine rings.
    for (const [radius, color] of [[92, EDGE], [82, EDGE_STRONG]] as const) page.drawCircle({ x: MIDDLE, y: H - 132, size: radius, borderColor: color, borderWidth: 0.75 });
    r.c.image(logo, MIDDLE - 72, 60, 144, 144);
    page.drawCircle({ x: MIDDLE, y: H - 132, size: 71.6, borderColor: EDGE_STRONG, borderWidth: 1.2 });

    const label = { font: r.f.brandSemi, size: 8.6, color: BLACK, spacing: 2.4 };
    const width = r.f.brandSemi.widthOfTextAtSize(o.label, 8.6) + o.label.length * 2.4 + 32;
    r.box(MIDDLE - width / 2, 240, width, 22, { fill: SKY_FILL, stroke: EDGE_STRONG, radius: 11 });
    r.centred(o.label, MIDDLE + 1.2, 254.2, label);
    r.centred("LOGIC INTELLIGENCE TECHNOLOGIES", MIDDLE, 297, { font: r.f.title, size: 24, color: BLACK, spacing: 0.6 });
    r.centred(COMPANY.tagline, MIDDLE, 322, { font: this.slogan, size: 15.5, color: BLACK });
    evenLines(o.intro, r.f.regular, 9.2, 430).forEach((line, i) => r.centred(line, MIDDLE, 346 + i * 14, { font: r.f.regular, size: 9.2, color: BLACK }));

    const HEAD = 24;
    const ROW = 71;
    const CONTACT = 36;
    const top = 392;
    const rows = Math.ceil(o.facts.length / 3);
    const height = HEAD + rows * ROW + HEAD + o.partHeight + CONTACT;
    const bottom = top + height;
    const radius = 14;
    r.box(L, top, CW, height, { fill: SKY_FILL, radius });
    r.box(L, bottom - CONTACT - radius, CW, CONTACT + radius, { fill: BAND, radius });
    r.c.rect(L, top + HEAD, CW, height - HEAD - CONTACT, { fill: WHITE });
    const second = top + HEAD + rows * ROW;
    r.c.rect(L, second, CW, HEAD, { fill: SKY_FILL });
    r.box(L, top, CW, height, { stroke: EDGE_STRONG, radius });
    r.c.rect(L, bottom - CONTACT, CW, 0.75, { fill: EDGE_STRONG });
    const head = { font: r.f.brandSemi, size: 7.8, color: BLACK, spacing: 1.6 };
    r.centred(o.factsTitle, MIDDLE, top + 15, head);
    r.centred(o.partTitle, MIDDLE, second + 15, head);

    o.facts.forEach(({ icon, label: name, value }, i) => {
      const x = this.third(i % 3);
      const y = top + HEAD + Math.floor(i / 3) * ROW;
      this.badge(icon, x, y + 20);
      r.centred(name, x, y + 43, { font: r.f.brandSemi, size: 6.4, color: BLACK, spacing: 1 });
      r.centred(value, x, y + 57, { font: r.f.bold, size: 9.2, color: BLACK });
      if (i % 3) r.c.rect(L + (CW / 3) * (i % 3), y, 0.75, ROW, { fill: EDGE });
      if (i % 3 === 0 && i > 0) r.c.rect(L, y, CW, 0.75, { fill: EDGE });
    });
    o.part(second + HEAD);
    r.centred(`${COMPANY.phone}   |   ${COMPANY.email}   |   www.logicintelligencetechnologies.in`, MIDDLE, bottom - 14.8, { font: r.f.semi, size: 8.2, color: BLACK });
    r.centred(`Logic. Intelligence. Scale.   |   As of ${fullDate(o.today)}`, MIDDLE, 768, { font: r.f.brandSemi, size: 7.2, color: BLACK, spacing: 0.5 });
    r.newPage(); // The contents are written at the end, when all page numbers are known.
  }

  /** The middle of one of three equal columns. */
  third(n: number) {
    return L + (CW / 3) * (n + 0.5);
  }

  /** Three columns with an icon, a name and a text, for the second part of the cover. */
  columns(top: number, height: number, items: readonly { icon: IconName; name: string; text: string }[]) {
    const { r } = this;
    items.forEach(({ icon, name, text }, i) => {
      const x = this.third(i);
      this.badge(icon, x, top + 21);
      r.centred(name, x, top + 48, { font: r.f.bold, size: 9.4, color: BLACK });
      evenLines(text, r.f.regular, 8, CW / 3 - 24).forEach((line, n) => r.centred(line, x, top + 63 + n * 11.6, { font: r.f.regular, size: 8, color: BLACK }));
      if (i) r.c.rect(L + (CW / 3) * i, top, 0.75, height, { fill: EDGE });
    });
  }

  /**
   * A numbered chapter with a coloured line across the page. It begins on a new page, or below the chapter before when
   * enough of the page is still empty. `about` is its description in the contents.
   */
  chapter(title: string, about: string, intro: string) {
    const { r } = this;
    const follows = this.section > 0 && r.y < this.joinAbove;
    if (!follows) r.newPage();
    this.section += 1;
    this.contents.push({ title, about, page: r.pages.length });
    const line = follows ? r.y + 62 : 144;
    r.text(String(this.section).padStart(2, "0"), L, line - 10, { font: r.f.brandSemi, size: 11, color: BLACK });
    r.text(title, L + 26, line - 9.6, { font: r.f.title, size: 17, color: BLACK });
    r.box(L, line, CW, 2.2, { fill: ACCENTS[(this.section - 1) % ACCENTS.length], radius: 1.1 });
    r.y = line + 10;
    this.paragraph(intro);
    r.y += 4;
  }

  heading(title: string, keep = 46) {
    this.r.heading(title, keep);
    this.r.y += 2;
  }

  paragraph(text: string) {
    const { r } = this;
    if (r.y === TOP) r.y += 8;
    r.paragraph(emphasise(text, r.names), SIZE, LEADING);
    r.y += 6;
  }

  /** Lines and height of one row: a name at the left and its text at the right. */
  private measureEntry([name, body, note]: Entry) {
    const { r } = this;
    const left = wrap(name, r.f.bold, SIZE, COLUMN - L - 16);
    const right = r.rich(emphasise(body, r.names), SIZE, R - COLUMN);
    const small = note ? wrap(note, r.f.regular, 7.6, R - COLUMN) : [];
    return { left, right, small, h: Math.max(left.length * LEADING, right.length * LEADING + (small.length ? small.length * 11 + 2 : 0)) + 12 };
  }

  /** Rows, each closed by a thin line. A row never stands alone on the next page. */
  entries(rows: readonly Entry[]) {
    const { r } = this;
    const measured = rows.map((row) => this.measureEntry(row));
    measured.forEach(({ left, right, small, h }, i) => {
      const last = measured[i + 1];
      r.ensure(last && (i === 0 || i === measured.length - 2) ? h + last.h : h);
      if (r.y === TOP) r.y += 8;
      left.forEach((line, n) => r.text(line, L, r.y + 14 + n * LEADING, { font: r.f.bold, size: SIZE, color: BLACK }));
      right.forEach((line, n) => r.drawLine(line, COLUMN, r.y + 14 + n * LEADING, SIZE));
      small.forEach((line, n) => r.text(line, COLUMN, r.y + 16 + right.length * LEADING + n * 11, { font: r.f.regular, size: 7.6, color: BLACK }));
      r.y += h;
      r.c.rect(L, r.y - 0.75, CW, 0.75, { fill: ROW_LINE });
    });
  }

  /** A heading with its rows. Short groups stay on one page; of a long group at least the first rows stand below the heading. */
  group(title: string, rows: readonly Entry[]) {
    const heights = rows.map((row) => this.measureEntry(row).h);
    const all = heights.reduce((sum, h) => sum + h, 0);
    this.heading(title, all <= KEEP ? all + 2 : heights[0] + (heights[1] ?? 0) + 2);
    this.entries(rows);
  }

  /** A heading with its list. */
  list(title: string, items: readonly string[]) {
    const { r } = this;
    const all = items.reduce((sum, item) => sum + r.rich(emphasise(item, r.names), SIZE, R - L - 16).length * LEADING + 4, 0);
    this.heading(title, Math.min(all, KEEP) + 2);
    this.points(items);
  }

  /** A curved frame with its title in a band, like the frame on the cover. `draw` receives the top of the white part. */
  frame(title: string, height: number, draw: (top: number) => void) {
    const { r } = this;
    const HEAD = 24;
    const radius = 12;
    r.ensure(height + HEAD + 14);
    r.y += r.y === TOP ? 9 : 14;
    const top = r.y;
    r.box(L, top, CW, HEAD + radius, { fill: SKY_FILL, radius });
    r.box(L, top + HEAD, CW, height, { fill: WHITE, radius });
    r.c.rect(L, top + HEAD, CW, radius, { fill: WHITE });
    draw(top + HEAD);
    r.box(L, top, CW, HEAD + height, { stroke: EDGE_STRONG, radius });
    r.centred(title.toUpperCase(), MIDDLE, top + 15, { font: r.f.brandSemi, size: 7.8, color: BLACK, spacing: 1.6 });
    r.y = top + HEAD + height + 6;
  }

  /** Thin lines between equal columns and rows inside a frame. */
  grid(top: number, height: number, columns: number, rows = 1) {
    const { r } = this;
    for (let i = 1; i < columns; i += 1) r.c.rect(L + (CW / columns) * i, top, 0.75, height, { fill: EDGE });
    for (let i = 1; i < rows; i += 1) r.c.rect(L, top + (height / rows) * i, CW, 0.75, { fill: EDGE });
  }

  points(items: readonly string[]) {
    const { r } = this;
    for (const item of items) {
      const lines = r.rich(emphasise(item, r.names), SIZE, R - L - 16);
      r.ensure(lines.length * LEADING + 4);
      if (r.y === TOP) r.y += 8;
      r.box(L + 2, r.y + 8.4, 3.4, 3.4, { fill: BLUE, radius: 1.7 });
      lines.forEach((line, i) => r.drawLine(line, L + 14, r.y + 13 + i * LEADING, SIZE));
      r.y += lines.length * LEADING + 4;
    }
    r.y += 4;
  }

  /** The list of chapters on the second page, each with its description, spread evenly over the page. */
  private writeContents() {
    const { r } = this;
    r.c = r.pages[1];
    r.text("Contents", L, 134.4, { font: r.f.title, size: 17, color: BLACK });
    r.box(L, 144, CW, 2.2, { fill: BLUE, radius: 1.1 });
    const top = 148;
    const row = (770 - top) / this.contents.length;
    this.contents.forEach(({ title, about, page }, i) => {
      const y = top + i * row;
      const lines = evenLines(about, r.f.regular, 8.4, R - L - 38 - 40, false);
      const text = y + (row - (10 + lines.length * 11.8)) / 2;
      r.text(String(i + 1).padStart(2, "0"), L, text + 8.6, { font: r.f.title, size: 13, color: BLACK });
      r.text(title, L + 38, text + 8.2, { font: r.f.bold, size: 10.5, color: BLACK });
      lines.forEach((line, n) => r.text(line, L + 38, text + 22 + n * 11.8, { font: r.f.regular, size: 8.4, color: BLACK }));
      r.right(String(page), R, text + 8.2, { font: r.f.bold, size: 10.5, color: BLACK });
      if (i < this.contents.length - 1) r.c.rect(L, y + row - 0.4, CW, 0.75, { fill: ROW_LINE });
    });
  }

  async finish(title: string): Promise<Buffer> {
    this.writeContents();
    this.r.footers(title);
    this.r.doc.setTitle(`${title} ${COMPANY.legalName}`);
    return Buffer.from(await this.r.doc.save());
  }
}
