import "server-only";
import { loadPdfParse } from "./pdf-runtime";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ATTACH, attachmentType, checkAttachment, extOf, type AttachmentRef } from "@/config/logic-attachments";
import { verifyMagicBytes } from "@/lib/storage/magic-bytes";
import { extractGroundedFacts, formatGroundedSummary, type GroundedExtraction } from "@/lib/lang/extract";

const storage = supabaseAdmin.storage.from(ATTACH.bucket);

export type ReadAttachment = {
  name: string;
  kind: string;
  text?: string;
  image?: string;
  images?: string[];
  error?: string;
  grounded?: GroundedExtraction[];
  /** Storage path kept for follow-up messages (images and scanned PDFs only). */
  path?: string;
};

function stripHtml(html: string): string {
  return html
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n\n")
    .trim();
}

let workerConfigured = false;

function configurePdfWorker(PDFParse: { setWorker?: (src?: string) => string }) {
  if (workerConfigured || typeof PDFParse.setWorker !== "function") return;
  try {
    const req = createRequire(import.meta.url);
    const workerPath = req.resolve("pdfjs-dist/legacy/build/pdf.worker.mjs");
    PDFParse.setWorker(pathToFileURL(workerPath).href);
    workerConfigured = true;
  } catch {
    /* Let pdfjs fall back to default worker resolution if path lookup fails. */
  }
}

/** Reconstruct multi-column PDF tables (2+ space/tab gaps across consecutive rows) into Markdown tables. */
export function reconstructMarkdownTables(raw: string): string {
  const lines = raw.split(/\r?\n/);
  const out: string[] = [];
  let pending: string[][] = [];

  const flushTable = () => {
    if (pending.length >= 2) {
      const cols = Math.max(...pending.map((r) => r.length));
      const pad = (r: string[]) => Array.from({ length: cols }, (_, i) => (r[i] ?? "").replace(/\|/g, "\\|")).join(" | ");
      out.push(`| ${pad(pending[0])} |`);
      out.push(`| ${Array.from({ length: cols }, () => "---").join(" | ")} |`);
      for (let i = 1; i < pending.length; i++) out.push(`| ${pad(pending[i])} |`);
    } else if (pending.length === 1) {
      out.push(pending[0].join("  "));
    }
    pending = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    const cells = trimmed ? trimmed.split(/\t+|\s{3,}/).map((c) => c.trim()).filter(Boolean) : [];
    if (cells.length >= 2 && cells.length <= 10) {
      pending.push(cells);
    } else {
      flushTable();
      out.push(line);
    }
  }
  flushTable();
  return out.join("\n");
}

async function pdfText(buf: Buffer): Promise<{ text: string; pages: number; images: string[] }> {
  const { PDFParse } = await loadPdfParse();
  configurePdfWorker(PDFParse);
  const parser = new PDFParse({ data: new Uint8Array(buf) });
  try {
    const info = (await parser.getText({ first: ATTACH.maxPdfPages })) as {
      text?: string;
      total?: number;
      pages?: Array<{ num?: number; text?: string }>;
    };
    const body = Array.isArray(info.pages) && info.pages.length > 0
      ? info.pages
          .map((p, idx) => `--- Page ${p.num ?? idx + 1} ---\n${reconstructMarkdownTables(p.text ?? "")}`)
          .join("\n\n")
      : reconstructMarkdownTables(info.text ?? "");
    const meaningfulChars = body.replace(/---\s*Page\s*\d+\s*---/g, "").replace(/\s+/g, "").length;
    let images: string[] = [];
    if (meaningfulChars < 40) {
      try {
        const shot = await parser.getScreenshot({ partial: [1, 2, 3, 4], scale: 1.5 });
        images = (shot.pages ?? []).map((p) => p.dataUrl).filter((d): d is string => Boolean(d?.startsWith("data:image/")));
      } catch {
        images = [];
      }
    }
    return { text: body, pages: info.total ?? 0, images };
  } finally {
    await parser.destroy().catch(() => undefined);
  }
}

async function docxText(buf: Buffer): Promise<string> {
  const mammoth = await import("mammoth");
  const out = await (mammoth.default ?? mammoth).extractRawText({ buffer: buf });
  return out.value ?? "";
}

/** Extract readable text from one file already in memory (used by the Logic API). */
export async function readFileBuffer(name: string, buf: Buffer, budget: number = ATTACH.maxChars): Promise<ReadAttachment> {
  const bad = checkAttachment(name, buf.length);
  const type = attachmentType(name);
  if (bad || !type) return { name, kind: "unknown", error: bad ?? "unsupported" };
  const magicErr = verifyMagicBytes(type.kind, buf, extOf(name));
  if (magicErr) return { name, kind: type.kind, error: magicErr };
  try {
    if (type.kind === "image") return { name, kind: "image", image: `data:${type.mime};base64,${buf.toString("base64")}` };
    let text = "";
    let note = "";
    let pdfImages: string[] = [];
    if (type.kind === "pdf") {
      const r = await pdfText(buf);
      text = r.text;
      pdfImages = r.images;
      if (r.pages > ATTACH.maxPdfPages) note = `\n[Only the first ${ATTACH.maxPdfPages} of ${r.pages} pages were read.]`;
    } else if (type.kind === "docx") text = await docxText(buf);
    else if (type.kind === "html") text = stripHtml(buf.toString("utf8"));
    else text = buf.toString("utf8");
    text = text.replace(/\u0000/g, "").trim();
    const meaningfulChars = text.replace(/---\s*Page\s*\d+\s*---/g, "").replace(/\s+/g, "").length;
    if (meaningfulChars < 20 && pdfImages.length > 0) {
      return {
        name,
        kind: "pdf",
        images: pdfImages,
        text: `[Scanned PDF detected: rendered ${pdfImages.length} page(s) as high-resolution images for direct visual inspection.${note ? ` ${note.trim()}` : ""}]${meaningfulChars > 0 ? `\n${text}` : ""}`,
      };
    }
    if (!text) return { name, kind: type.kind, error: "has no readable text (it may be a scanned image)" };
    const clipped = text.slice(0, Math.max(0, budget));
    const finalText = clipped + (clipped.length < text.length ? "\n[Text shortened to fit.]" : "") + note;
    return { name, kind: type.kind, text: finalText, grounded: extractGroundedFacts(name, finalText) };
  } catch {
    return { name, kind: type.kind, error: "could not be read" };
  }
}

/**
 * Read the user's uploaded files (only from their own folder) and return text
 * or an image data URL for each. Files are removed after reading.
 */
export async function readAttachments(userId: string, refs: AttachmentRef[]): Promise<ReadAttachment[]> {
  const out: ReadAttachment[] = [];
  let budget: number = ATTACH.maxChars;
  for (const ref of refs.slice(0, ATTACH.maxFiles)) {
    if (!ref.path.startsWith(`${userId}/`) || ref.path.includes("..")) {
      out.push({ name: ref.name, kind: "unknown", error: "not allowed" });
      continue;
    }
    const bad = checkAttachment(ref.name, ref.size);
    const type = attachmentType(ref.name);
    if (bad || !type) {
      out.push({ name: ref.name, kind: "unknown", error: bad ?? "unsupported" });
      continue;
    }
    const { data, error } = await storage.download(ref.path);
    if (error || !data) {
      out.push({ name: ref.name, kind: type.kind, error: "could not be read" });
      continue;
    }
    const buf = Buffer.from(await data.arrayBuffer());
    if (buf.length > ATTACH.maxBytes) {
      out.push({ name: ref.name, kind: type.kind, error: "larger than 10 MB" });
      continue;
    }
    const magicErr = verifyMagicBytes(type.kind, buf, extOf(ref.name));
    if (magicErr) {
      out.push({ name: ref.name, kind: type.kind, error: magicErr });
      continue;
    }
    try {
      if (type.kind === "image") {
        out.push({ name: ref.name, kind: "image", image: `data:${type.mime};base64,${buf.toString("base64")}`, path: ref.path });
      } else {
        let text = "";
        let note = "";
        let pdfImages: string[] = [];
        if (type.kind === "pdf") {
          const r = await pdfText(buf);
          text = r.text;
          pdfImages = r.images;
          if (r.pages > ATTACH.maxPdfPages) note = `\n[Only the first ${ATTACH.maxPdfPages} of ${r.pages} pages were read.]`;
        } else if (type.kind === "docx") text = await docxText(buf);
        else if (type.kind === "html") text = stripHtml(buf.toString("utf8"));
        else text = buf.toString("utf8");
        text = text.replace(/\u0000/g, "").trim();
        const meaningfulChars = text.replace(/---\s*Page\s*\d+\s*---/g, "").replace(/\s+/g, "").length;
        if (meaningfulChars < 20 && pdfImages.length > 0) {
          out.push({
            name: ref.name,
            kind: "pdf",
            images: pdfImages,
            text: `[Scanned PDF detected: rendered ${pdfImages.length} page(s) as images for visual reading.${note ? ` ${note.trim()}` : ""}]${meaningfulChars > 0 ? `\n${text}` : ""}`,
            path: ref.path,
          });
        } else if (!text) {
          out.push({ name: ref.name, kind: type.kind, error: "has no readable text (it may be a scanned image)" });
        } else {
          const clipped = text.slice(0, Math.max(0, budget));
          budget -= clipped.length;
          const finalText = clipped + (clipped.length < text.length ? "\n[Text shortened to fit.]" : "") + note;
          out.push({ name: ref.name, kind: type.kind, text: finalText, grounded: extractGroundedFacts(ref.name, finalText) });
        }
      }
    } catch (e) {
      console.warn("[logic-attach] read failed", type.kind, e instanceof Error ? e.message : "");
      out.push({ name: ref.name, kind: type.kind, error: "could not be read" });
    }
  }
  // Text files are fully captured in the saved excerpt, so they are deleted now.
  // Images and scanned PDFs stay for follow-up questions and are removed after
  // KEEP_VISUAL_DAYS by the daily cleanup (removeExpiredVisualUploads).
  const kept = new Set(out.map((f) => f.path).filter(Boolean));
  await storage.remove(refs.filter((r) => r.path.startsWith(`${userId}/`) && !kept.has(r.path)).map((r) => r.path)).catch(() => undefined);
  return out;
}

export const KEEP_VISUAL_DAYS = 7;

/** Re-read images (and scanned PDF pages) the user sent earlier in this conversation. */
export async function readKeptVisuals(userId: string, paths: readonly string[]): Promise<string[]> {
  const images: string[] = [];
  for (const path of paths) {
    if (!path.startsWith(`${userId}/`) || path.includes("..")) continue;
    const type = attachmentType(path);
    if (!type || (type.kind !== "image" && type.kind !== "pdf")) continue;
    const { data } = await storage.download(path);
    if (!data) continue; // already cleaned up
    const buf = Buffer.from(await data.arrayBuffer());
    if (buf.length > ATTACH.maxBytes) continue;
    try {
      if (type.kind === "image") images.push(`data:${type.mime};base64,${buf.toString("base64")}`);
      else images.push(...(await pdfText(buf)).images.slice(0, 4));
    } catch {
      /* unreadable now; the earlier reply still describes it */
    }
    if (images.length >= 6) break;
  }
  return images.slice(0, 6);
}

/** Daily cleanup: delete kept images/scanned PDFs older than KEEP_VISUAL_DAYS and drop their paths. */
export async function removeExpiredVisualUploads(limit = 200): Promise<number> {
  // The cleanup runs daily; a 3-day window behind the cut-off covers a missed run.
  const before = new Date(Date.now() - KEEP_VISUAL_DAYS * 86_400_000).toISOString();
  const since = new Date(Date.now() - (KEEP_VISUAL_DAYS + 3) * 86_400_000).toISOString();
  const { data } = await supabaseAdmin
    .from("logic_messages")
    .select("id, attachments")
    .lt("created_at", before)
    .gte("created_at", since)
    .eq("role", "user")
    .not("attachments", "is", null)
    .limit(limit);
  let removed = 0;
  for (const row of (data ?? []) as { id: string; attachments: { path?: string }[] | null }[]) {
    if (!Array.isArray(row.attachments)) continue;
    const paths = row.attachments.map((a) => a.path).filter((p): p is string => Boolean(p));
    if (!paths.length) continue;
    await storage.remove(paths).catch(() => undefined);
    const stripped = row.attachments.map(({ path: _drop, ...rest }) => rest);
    await supabaseAdmin.from("logic_messages").update({ attachments: stripped }).eq("id", row.id);
    removed += paths.length;
  }
  return removed;
}

export function attachmentsBlock(files: ReadAttachment[]): string {
  const docs = files.filter((f) => f.text || f.error);
  if (!docs.length) return "";
  return [
    "ATTACHED FILES (uploaded by the user with this message):",
    ...docs.map((f) => {
      if (!f.text) return `--- ${f.name} --- (${f.error})`;
      const groundedBlock = f.grounded?.length ? `\n\n${formatGroundedSummary(f.name, f.grounded)}` : "";
      return `--- ${f.name} ---\n${f.text}${groundedBlock}`;
    }),
  ].join("\n\n");
}
