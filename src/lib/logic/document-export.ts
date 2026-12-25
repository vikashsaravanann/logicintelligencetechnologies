import "server-only";
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { widthOf, wrap } from "@/lib/pdf/branded/kit";
import { withEnglishHeadings } from "./english-headings";

export type ExportFormat = "md" | "docx" | "pdf";

export type DocumentExportResult = {
  bytes: Uint8Array;
  filename: string;
  contentType: string;
  indicNotice?: boolean;
};

const INDIC_RE = /[\u0900-\u0D7F]/;

export function sanitizeFilename(raw: string | undefined, format: ExportFormat): string {
  const base = (raw || "logic-document")
    .replace(/\.[a-z0-9]{1,5}$/i, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  return `${base || "logic-document"}.${format}`;
}

/** Parse inline **bold**, *italic*, and `code` spans into structured segments. */
function parseInlineRuns(text: string): Array<{ text: string; bold?: boolean; italic?: boolean; code?: boolean }> {
  const out: Array<{ text: string; bold?: boolean; italic?: boolean; code?: boolean }> = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ text: text.slice(last, idx) });
    const tok = m[0];
    if (tok.startsWith("**") && tok.endsWith("**")) {
      out.push({ text: tok.slice(2, -2), bold: true });
    } else if (tok.startsWith("*") && tok.endsWith("*")) {
      out.push({ text: tok.slice(1, -1), italic: true });
    } else if (tok.startsWith("`") && tok.endsWith("`")) {
      out.push({ text: tok.slice(1, -1), code: true });
    }
    last = idx + tok.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out.length ? out : [{ text }];
}

function toDocxTextRuns(text: string, opts: { color?: string; sizeHalfPt?: number; baseBold?: boolean } = {}): TextRun[] {
  const size = opts.sizeHalfPt ?? 22;
  const color = opts.color ?? "121826";
  return parseInlineRuns(text).map(
    (seg) =>
      new TextRun({
        text: seg.text,
        bold: Boolean(opts.baseBold || seg.bold),
        italics: Boolean(seg.italic),
        font: seg.code ? "Consolas" : "Calibri",
        size: seg.code ? Math.max(18, size - 2) : size,
        color: seg.code ? "0B2545" : color,
      }),
  );
}

type ParsedBlock =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "bullet"; text: string }
  | { type: "numbered"; num: string; text: string }
  | { type: "quote"; text: string }
  | { type: "code"; lang: string; code: string }
  | { type: "table"; rows: string[][] }
  | { type: "hr" };

export function parseMarkdownBlocks(markdown: string): ParsedBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: ParsedBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) {
      i++;
      continue;
    }

    if (/^```/.test(trimmed)) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: "code", lang, code: codeLines.join("\n") });
      continue;
    }

    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
    if (heading) {
      const level = heading[1].length === 1 ? 1 : heading[1].length === 2 ? 2 : 3;
      blocks.push({ type: "heading", level, text: heading[2].trim() });
      i++;
      continue;
    }

    // Markdown GFM table block
    if (trimmed.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1])) {
      const parseRow = (raw: string) =>
        raw
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());
      const rows: string[][] = [parseRow(trimmed)];
      i += 2; // skip header + separator
      while (i < lines.length && lines[i].trim().includes("|") && lines[i].trim() !== "") {
        rows.push(parseRow(lines[i]));
        i++;
      }
      blocks.push({ type: "table", rows });
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push({ type: "quote", text: quoteLines.join(" ") });
      continue;
    }

    const bullet = /^[-*•]\s+(.*)$/.exec(trimmed);
    if (bullet) {
      blocks.push({ type: "bullet", text: bullet[1].trim() });
      i++;
      continue;
    }

    const num = /^(\d+[.)])\s+(.*)$/.exec(trimmed);
    if (num) {
      blocks.push({ type: "numbered", num: num[1], text: num[2].trim() });
      i++;
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,6}\s|[-*•]\s|\d+[.)]\s|>\s?|```|[-*_]{3,}$)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: "paragraph", text: paraLines.join(" ") });
  }

  return blocks;
}

export async function generateMarkdownBytes(content: string, title?: string): Promise<Uint8Array> {
  const clean = content.trim();
  const hasH1 = /^#\s+/m.test(clean);
  const full = title && !hasH1 ? `# ${title.trim()}\n\n${clean}\n` : `${clean}\n`;
  return new TextEncoder().encode(full);
}

export async function generateDocxBytes(content: string, title?: string): Promise<Uint8Array> {
  const blocks = parseMarkdownBlocks(content);
  const children: Array<Paragraph | Table> = [];

  if (title && !(blocks[0]?.type === "heading" && blocks[0].level === 1)) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 180 },
        children: [new TextRun({ text: title.trim(), bold: true, font: "Calibri", size: 36, color: "0B2545" })],
      }),
    );
  }

  for (const b of blocks) {
    if (b.type === "heading") {
      const lvl = b.level === 1 ? HeadingLevel.HEADING_1 : b.level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3;
      const size = b.level === 1 ? 34 : b.level === 2 ? 28 : 24;
      children.push(
        new Paragraph({
          heading: lvl,
          spacing: { before: 200, after: 100 },
          children: toDocxTextRuns(b.text, { color: "0B2545", sizeHalfPt: size, baseBold: true }),
        }),
      );
    } else if (b.type === "paragraph") {
      children.push(new Paragraph({ spacing: { after: 140 }, children: toDocxTextRuns(b.text) }));
    } else if (b.type === "bullet") {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 80 },
          children: toDocxTextRuns(b.text),
        }),
      );
    } else if (b.type === "numbered") {
      children.push(
        new Paragraph({
          indent: { left: 360, hanging: 240 },
          spacing: { after: 80 },
          children: [
            new TextRun({ text: `${b.num} `, bold: true, font: "Calibri", size: 22, color: "0B2545" }),
            ...toDocxTextRuns(b.text),
          ],
        }),
      );
    } else if (b.type === "quote") {
      children.push(
        new Paragraph({
          indent: { left: 360 },
          border: { left: { style: BorderStyle.SINGLE, size: 12, color: "1FA9A2" } },
          spacing: { before: 80, after: 120 },
          children: toDocxTextRuns(b.text, { color: "52677C" }),
        }),
      );
    } else if (b.type === "code") {
      children.push(
        new Paragraph({
          shading: { type: ShadingType.CLEAR, color: "auto", fill: "F1F5F9" },
          spacing: { before: 100, after: 140 },
          children: [
            new TextRun({
              text: b.code,
              font: "Consolas",
              size: 19,
              color: "0B2545",
            }),
          ],
        }),
      );
    } else if (b.type === "hr") {
      children.push(
        new Paragraph({
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "DFE7EF" } },
          spacing: { before: 100, after: 140 },
          children: [],
        }),
      );
    } else if (b.type === "table" && b.rows.length > 0) {
      const colCount = Math.max(1, ...b.rows.map((r) => r.length));
      const docxRows = b.rows.map(
        (r, rIdx) =>
          new TableRow({
            tableHeader: rIdx === 0,
            children: Array.from({ length: colCount }, (_, cIdx) => {
              const cellText = r[cIdx] ?? "";
              return new TableCell({
                shading: rIdx === 0 ? { type: ShadingType.CLEAR, color: "auto", fill: "0B2545" } : undefined,
                children: [
                  new Paragraph({
                    spacing: { before: 40, after: 40 },
                    children: toDocxTextRuns(cellText, {
                      color: rIdx === 0 ? "FFFFFF" : "121826",
                      sizeHalfPt: 20,
                      baseBold: rIdx === 0,
                    }),
                  }),
                ],
              });
            }),
          }),
      );
      children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: docxRows }));
      children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
    }
  }

  children.push(
    new Paragraph({
      spacing: { before: 280 },
      border: { top: { style: BorderStyle.SINGLE, size: 4, color: "DFE7EF" } },
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: "Prepared by Logic Super Intelligence · Logic Intelligence Technologies (Coimbatore, India)",
          size: 18,
          color: "64748B",
          font: "Calibri",
        }),
      ],
    }),
  );

  const doc = new Document({
    creator: "Logic Intelligence Technologies",
    title: title?.trim() || "Logic Super Intelligence Document",
    sections: [{ properties: {}, children }],
  });
  return new Uint8Array(await Packer.toBuffer(doc));
}

const plain = (text: string) => text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/`([^`]+)`/g, "$1");
/** Bold where the text has **bold**, normal everywhere else. */
const runs = (text: string) => text.split(/\*\*(.+?)\*\*/g).flatMap((part, i) => (part ? [{ text: plain(part), strong: i % 2 === 1 }] : []));

/** A chat answer as a PDF in the company's document design. Tamil is printed with its own font. */
export async function generatePdfBytes(content: string, title?: string): Promise<{ bytes: Uint8Array; indicNotice: boolean }> {
  const { BrandedDocument, newDocument, BAND, BLACK, CW, L, EDGE, SKY } = await import("@/lib/pdf/branded/document");
  const { table, title: documentTitle } = await import("@/lib/pdf/branded/blocks");
  const blocks = parseMarkdownBlocks(content);
  const opening = blocks[0]?.type === "heading" ? blocks[0] : null;
  const name = plain(title?.trim() || (opening?.level === 1 ? opening.text : "") || "Document");
  // The opening heading is not printed a second time under the same title.
  const first = opening && (opening.level === 1 || plain(opening.text) === name) ? opening.text : null;
  // Tamil can be printed. For the other Indian scripts the reader is told to use the Word file.
  const indicNotice = INDIC_RE.test(`${title ?? ""}${content}`.replace(/[\u0b80-\u0bff]/g, ""));
  const { doc, f, lit } = await newDocument([content, title]);
  const r = new BrandedDocument(doc, f, lit);
  documentTitle(r, name);
  r.y += 6;

  const lines = (parts: { text: string; strong: boolean }[], x: number, size = 9, leading = 13.4, color = BLACK, before?: () => void) => {
    r.rich(parts, size, CW - (x - L)).forEach((line, i) => {
      r.ensure(leading);
      if (i === 0) before?.();
      r.drawLine(line, x, r.y + 10, size, color);
      r.y += leading;
    });
  };
  for (const b of first === null ? blocks : blocks.slice(1)) {
    if (b.type === "heading") {
      if (b.level <= 2) {
        r.heading(plain(b.text), 28);
        r.y += 3;
      } else {
        r.ensure(34);
        r.y += 5;
        lines([{ text: plain(b.text), strong: true }], L, 9.5, 14, BLACK);
      }
    } else if (b.type === "paragraph") {
      lines(runs(b.text), L);
      r.y += 5;
    } else if (b.type === "quote") {
      const top = r.y;
      const pages = r.pages.length;
      lines(runs(b.text), L + 12, 9, 13.4, BLACK);
      if (pages === r.pages.length) r.c.rect(L, top + 1, 2.25, r.y - top, { fill: SKY });
      r.y += 5;
    } else if (b.type === "bullet" || b.type === "numbered") {
      lines(runs(b.text), L + 18, 9, 13.4, BLACK, () => r.text(b.type === "bullet" ? "•" : b.num, L + 4, r.y + 10, { font: f.bold, size: 9, color: BLACK }));
      r.y += 2;
    } else if (b.type === "code") {
      const code = b.code.split("\n").flatMap((line) => {
        const indent = (line.length - line.trimStart().length) * widthOf(" ", f.regular, 8);
        return wrap(line.trim(), f.regular, 8, CW - 18 - indent).map((text) => ({ text, indent }));
      });
      for (const { text: line, indent } of code) {
        r.ensure(12);
        r.c.rect(L, r.y, CW, 12.2, { fill: BAND });
        r.text(line, L + 9 + indent, r.y + 8.8, { font: f.regular, size: 8, color: BLACK });
        r.y += 12;
      }
      r.y += 8;
    } else if (b.type === "hr") {
      r.ensure(12);
      r.c.rect(L, r.y + 5, CW, 0.75, { fill: EDGE });
      r.y += 12;
    } else if (b.type === "table" && b.rows.length > 0) {
      r.y += 5;
      const cells = b.rows.map((row) => row.map(plain));
      const widths = cells[0].map((_, i) => Math.min(48, Math.max(7, ...cells.map((row) => (row[i] ?? "").length))));
      table(r, cells[0].map((head, i) => ({ title: head, width: widths[i] })), cells.slice(1), 8);
    }
  }
  r.footers("Prepared by Logic Super Intelligence");
  doc.setTitle(name);
  doc.setCreator("Logic Intelligence Technologies");
  return { bytes: new Uint8Array(await doc.save()), indicNotice };
}

export async function generateExportDocument(opts: {
  format: ExportFormat;
  content: string;
  title?: string;
  filename?: string;
}): Promise<DocumentExportResult> {
  const english = await withEnglishHeadings(opts.content, opts.title);
  const renamed = english.title !== opts.title;
  const filename = renamed ? sanitizeFilename(english.title, opts.format).toLowerCase() : sanitizeFilename(opts.filename || opts.title, opts.format);
  opts = { ...opts, ...english };
  if (opts.format === "md") {
    return {
      bytes: await generateMarkdownBytes(opts.content, opts.title),
      filename,
      contentType: "text/markdown; charset=utf-8",
    };
  }
  if (opts.format === "docx") {
    return {
      bytes: await generateDocxBytes(opts.content, opts.title),
      filename,
      contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };
  }
  const { bytes, indicNotice } = await generatePdfBytes(opts.content, opts.title);
  return {
    bytes,
    filename,
    contentType: "application/pdf",
    indicNotice,
  };
}
