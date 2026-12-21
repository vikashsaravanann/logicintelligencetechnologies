/** Attachment rules for Logic Super Intelligence. Shared by client and server. */

export const ATTACH = {
  maxBytes: 10 * 1024 * 1024,
  maxFiles: 3,
  maxPdfPages: 30,
  /** Text from files that fits one request (the models allow about 8K tokens a minute). */
  maxChars: 60_000,
  bucket: "logic-uploads",
} as const;

export const ATTACH_LIMIT_TEXT = "PDF, Word, text, Markdown, CSV, HTML, JSON, code files and images. Up to 10 MB each (PDF up to 30 pages), max 3 per message. Videos aren't supported.";

const TYPES: Record<string, { mime: string; kind: "pdf" | "docx" | "text" | "html" | "image" }> = {
  pdf: { mime: "application/pdf", kind: "pdf" },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", kind: "docx" },
  txt: { mime: "text/plain", kind: "text" },
  md: { mime: "text/markdown", kind: "text" },
  csv: { mime: "text/csv", kind: "text" },
  html: { mime: "text/html", kind: "html" },
  // Data, config and code files are read as plain text and uploaded as text/plain,
  // which the logic-uploads bucket already allows.
  ...Object.fromEntries(
    [
      "json", "xml", "yaml", "yml", "tsv", "log", "toml", "ini",
      "js", "jsx", "ts", "tsx", "mjs", "cjs", "py", "java", "kt", "c", "h", "cpp", "hpp", "cs", "go", "rs", "rb", "php", "swift",
      "sql", "css", "scss", "sh", "bash", "zsh", "ps1", "r", "dart", "vue", "svelte", "tex", "srt", "vtt",
    ].map((e) => [e, { mime: "text/plain", kind: "text" as const }]),
  ),
  htm: { mime: "text/html", kind: "html" },
  png: { mime: "image/png", kind: "image" },
  jpg: { mime: "image/jpeg", kind: "image" },
  jpeg: { mime: "image/jpeg", kind: "image" },
  webp: { mime: "image/webp", kind: "image" },
};

export const ACCEPT_ATTR = Object.keys(TYPES).map((e) => `.${e}`).join(",");
export const IMAGE_ACCEPT = ".png,.jpg,.jpeg,.webp";

const VIDEO = /\.(mp4|mov|webm|mkv|avi|m4v|wmv|flv|3gp|mpeg|mpg)$/i;

export type AttachmentKind = (typeof TYPES)[string]["kind"];

export function extOf(name: string): string {
  const m = /\.([a-z0-9]+)$/i.exec(name.trim());
  return m ? m[1].toLowerCase() : "";
}

/** Returns an error message, or null when the file is allowed. */
export function checkAttachment(name: string, size: number, mimeType?: string): string | null {
  if (VIDEO.test(name) || (mimeType ?? "").startsWith("video/")) return "Videos aren't supported. You can attach PDFs, documents, HTML files and images.";
  const ext = extOf(name);
  if (!TYPES[ext]) return `"${name}" isn't a supported file. You can attach PDF, DOCX, TXT, MD, CSV, HTML, JSON, XML, YAML, code files, PNG, JPG or WEBP.`;
  if (size <= 0) return `"${name}" is empty.`;
  if (size > ATTACH.maxBytes) return `"${name}" is ${(size / 1024 / 1024).toFixed(1)} MB. The limit is 10 MB per file.`;
  return null;
}

export function attachmentType(name: string): { mime: string; kind: AttachmentKind } | null {
  return TYPES[extOf(name)] ?? null;
}

export type AttachmentRef = { path: string; name: string; size: number };
