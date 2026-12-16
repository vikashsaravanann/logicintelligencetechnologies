import "server-only";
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
  error?: string;
  grounded?: GroundedExtraction[];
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

async function pdfText(buf: Buffer): Promise<{ text: string; pages: number }> {
  const { PDFParse } = await import("pdf-parse");
  configurePdfWorker(PDFParse);
  const parser = new PDFParse({ data: new Uint8Array(buf) });
  try {
    const info = await parser.getText({ first: ATTACH.maxPdfPages });
    return { text: info.text ?? "", pages: info.total ?? 0 };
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
    if (type.kind === "pdf") {
      const r = await pdfText(buf);
      text = r.text;
      if (r.pages > ATTACH.maxPdfPages) note = `\n[Only the first ${ATTACH.maxPdfPages} of ${r.pages} pages were read.]`;
    } else if (type.kind === "docx") text = await docxText(buf);
    else if (type.kind === "html") text = stripHtml(buf.toString("utf8"));
    else text = buf.toString("utf8");
    text = text.replace(/\u0000/g, "").trim();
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
        out.push({ name: ref.name, kind: "image", image: `data:${type.mime};base64,${buf.toString("base64")}` });
      } else {
        let text = "";
        let note = "";
        if (type.kind === "pdf") {
          const r = await pdfText(buf);
          text = r.text;
          if (r.pages > ATTACH.maxPdfPages) note = `\n[Only the first ${ATTACH.maxPdfPages} of ${r.pages} pages were read.]`;
        } else if (type.kind === "docx") text = await docxText(buf);
        else if (type.kind === "html") text = stripHtml(buf.toString("utf8"));
        else text = buf.toString("utf8");
        text = text.replace(/\u0000/g, "").trim();
        if (!text) {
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
  await storage.remove(refs.filter((r) => r.path.startsWith(`${userId}/`)).map((r) => r.path)).catch(() => undefined);
  return out;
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
