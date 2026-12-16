import "server-only";
import fs from "fs";
import path from "path";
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
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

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

function loadFontBytes(name: string): Uint8Array | null {
  try {
    const full = path.join(process.cwd(), "src/lib/pdf/fonts", name);
    if (fs.existsSync(full)) return fs.readFileSync(full);
  } catch {
    /* fallback to standard fonts */
  }
  return null;
}

/** Strip/replace glyphs unencodable by the chosen font so PDF serialization never fails. */
function makeSafeText(font: PDFFont): (text: string) => string {
  const cache = new Map<string, string>();
  return (raw: string) => {
    const clean = raw
      .replace(/[\t]/g, "  ")
      .replace(/[•◦]/g, "-")
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/[–—]/g, "-");
    if (cache.has(clean)) return cache.get(clean)!;
    let out = "";
    for (const ch of clean) {
      if (ch === "\n" || ch === "\r") continue;
      try {
        font.encodeText(ch);
        out += ch;
      } catch {
        out += ch === "₹" ? "Rs." : " ";
      }
    }
    cache.set(clean, out);
    return out;
  };
}

function wrapLines(text: string, font: PDFFont, size: number, maxWidth: number, sanitize: (s: string) => string): string[] {
  const safe = sanitize(text);
  const words = safe.split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${line} ${words[i]}`;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      line = next;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

export async function generatePdfBytes(content: string, title?: string): Promise<{ bytes: Uint8Array; indicNotice: boolean }> {
  const indicNotice = INDIC_RE.test(content) || (title ? INDIC_RE.test(title) : false);
  const doc = await PDFDocument.create();
  doc.setTitle(title?.trim() || "Logic Super Intelligence Document");
  doc.setCreator("Logic Intelligence Technologies");
  doc.registerFontkit(fontkit);

  const regularBytes = loadFontBytes("DejaVuSans.ttf") ?? loadFontBytes("Poppins-Regular.ttf");
  const boldBytes = loadFontBytes("DejaVuSans-Bold.ttf") ?? loadFontBytes("Poppins-Bold.ttf");
  const regular = regularBytes ? await doc.embedFont(regularBytes) : await doc.embedFont(StandardFonts.Helvetica);
  const bold = boldBytes ? await doc.embedFont(boldBytes) : await doc.embedFont(StandardFonts.HelveticaBold);
  const sanitizeRegular = makeSafeText(regular);
  const sanitizeBold = makeSafeText(bold);

  const width = 595.28;
  const height = 841.89;
  const margin = 48;
  const bodyWidth = width - margin * 2;
  const navy = rgb(11 / 255, 37 / 255, 69 / 255);
  const teal = rgb(31 / 255, 169 / 255, 162 / 255);
  const ink = rgb(18 / 255, 24 / 255, 38 / 255);
  const muted = rgb(82 / 255, 103 / 255, 124 / 255);
  const lineClr = rgb(223 / 255, 231 / 255, 239 / 255);
  const codeBg = rgb(241 / 255, 245 / 255, 249 / 255);

  const pages: PDFPage[] = [];
  let page = doc.addPage([width, height]);
  pages.push(page);
  // Top accent bar
  page.drawRectangle({ x: 0, y: height - 6, width, height: 6, color: teal });
  let y = height - 48;

  const ensureSpace = (needed: number) => {
    if (y - needed >= 56) return;
    page = doc.addPage([width, height]);
    pages.push(page);
    page.drawRectangle({ x: 0, y: height - 4, width, height: 4, color: navy });
    y = height - 48;
  };

  const blocks = parseMarkdownBlocks(content);
  if (title && !(blocks[0]?.type === "heading" && blocks[0].level === 1)) {
    for (const ln of wrapLines(title.trim(), bold, 17, bodyWidth, sanitizeBold)) {
      ensureSpace(24);
      page.drawText(ln, { x: margin, y, size: 17, font: bold, color: navy });
      y -= 24;
    }
    y -= 6;
  }

  for (const b of blocks) {
    if (b.type === "heading") {
      const sz = b.level === 1 ? 16 : b.level === 2 ? 13 : 11.5;
      const step = sz + 7;
      y -= 4;
      for (const ln of wrapLines(b.text.replace(/\*\*/g, ""), bold, sz, bodyWidth, sanitizeBold)) {
        ensureSpace(step + 4);
        page.drawText(ln, { x: margin, y, size: sz, font: bold, color: navy });
        y -= step;
      }
      y -= 4;
    } else if (b.type === "paragraph" || b.type === "quote") {
      const plain = b.text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/`([^`]+)`/g, "$1");
      const indent = b.type === "quote" ? 14 : 0;
      for (const ln of wrapLines(plain, regular, 10.5, bodyWidth - indent, sanitizeRegular)) {
        ensureSpace(16);
        if (b.type === "quote") {
          page.drawRectangle({ x: margin, y: y - 2, width: 2.5, height: 12, color: teal });
        }
        page.drawText(ln, { x: margin + indent, y, size: 10.5, font: regular, color: b.type === "quote" ? muted : ink });
        y -= 15.5;
      }
      y -= 6;
    } else if (b.type === "bullet" || b.type === "numbered") {
      const plain = b.text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/`([^`]+)`/g, "$1");
      const prefix = b.type === "bullet" ? "-" : b.num;
      const wrapped = wrapLines(plain, regular, 10.5, bodyWidth - 18, sanitizeRegular);
      wrapped.forEach((ln, idx) => {
        ensureSpace(16);
        if (idx === 0) page.drawText(sanitizeBold(prefix), { x: margin + 2, y, size: 10.5, font: bold, color: navy });
        page.drawText(ln, { x: margin + 18, y, size: 10.5, font: regular, color: ink });
        y -= 15;
      });
      y -= 3;
    } else if (b.type === "code") {
      const rawLines = b.code.split("\n").flatMap((l) => wrapLines(l || " ", regular, 9, bodyWidth - 16, sanitizeRegular));
      const boxH = rawLines.length * 13 + 12;
      if (boxH < 500) ensureSpace(boxH + 8);
      for (const ln of rawLines) {
        ensureSpace(16);
        page.drawRectangle({ x: margin, y: y - 3, width: bodyWidth, height: 14, color: codeBg });
        page.drawText(ln, { x: margin + 8, y, size: 9, font: regular, color: navy });
        y -= 13.5;
      }
      y -= 8;
    } else if (b.type === "hr") {
      ensureSpace(14);
      page.drawLine({ start: { x: margin, y: y + 4 }, end: { x: width - margin, y: y + 4 }, thickness: 0.8, color: lineClr });
      y -= 12;
    } else if (b.type === "table" && b.rows.length > 0) {
      for (let rIdx = 0; rIdx < b.rows.length; rIdx++) {
        const line = b.rows[rIdx].map((c) => c.replace(/\*\*/g, "")).join("  |  ");
        const font = rIdx === 0 ? bold : regular;
        const sanitize = rIdx === 0 ? sanitizeBold : sanitizeRegular;
        for (const ln of wrapLines(line, font, 9.5, bodyWidth - 12, sanitize)) {
          ensureSpace(16);
          if (rIdx === 0) page.drawRectangle({ x: margin, y: y - 3, width: bodyWidth, height: 14.5, color: codeBg });
          page.drawText(ln, { x: margin + 6, y, size: 9.5, font, color: rIdx === 0 ? navy : ink });
          y -= 14.5;
        }
      }
      y -= 8;
    }
  }

  pages.forEach((p, idx) => {
    p.drawLine({ start: { x: margin, y: 38 }, end: { x: width - margin, y: 38 }, thickness: 0.6, color: lineClr });
    p.drawText(
      sanitizeRegular(`Logic Super Intelligence · Logic Intelligence Technologies     Page ${idx + 1} of ${pages.length}`),
      { x: margin, y: 24, size: 8.5, font: regular, color: muted },
    );
  });

  return { bytes: new Uint8Array(await doc.save()), indicNotice };
}

export async function generateExportDocument(opts: {
  format: ExportFormat;
  content: string;
  title?: string;
  filename?: string;
}): Promise<DocumentExportResult> {
  const filename = sanitizeFilename(opts.filename || opts.title, opts.format);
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
