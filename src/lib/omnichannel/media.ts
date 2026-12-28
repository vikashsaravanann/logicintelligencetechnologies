import "server-only";
import { createHash } from "node:crypto";
import { readFileBuffer, type ReadAttachment } from "@/lib/logic/attachments";
import { extractAgreementCodes } from "./media-pure";

/**
 * Photos, screenshots and documents people send on WhatsApp and Instagram.
 * The file is fetched from Meta (WhatsApp media API with our token, or the
 * Instagram CDN link in the webhook), checked, then read the same way as a
 * file uploaded in Logic: images go to the vision model, PDFs become text.
 */

export type InboundMedia = {
  kind: "image" | "document" | "audio" | "video" | "sticker" | "other";
  /** WhatsApp media id (needs our token to download). */
  id?: string;
  /** Direct link (Instagram attachments). */
  url?: string;
  mime?: string;
  filename?: string;
};

export type ReadMedia = {
  attachment: ReadAttachment | null;
  /** SHA-256 of the file bytes, for the agreement check. */
  fileSha256: string | null;
  /** 64-hex codes printed in the document text. */
  printedCodes: string[];
  error?: string;
};

const MAX_BYTES = 10 * 1024 * 1024;
const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "text/plain": "txt",
  "text/csv": "csv",
};

/** Instagram attachment links must be Meta CDN hosts; nothing else is fetched. */
export function isMetaCdn(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return false;
    return /(^|\.)(fbcdn\.net|cdninstagram\.com|fbsbx\.com)$/i.test(u.hostname);
  } catch {
    return false;
  }
}

async function readCapped(res: Response): Promise<Buffer | null> {
  const declared = Number(res.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  return buf.length > MAX_BYTES ? null : buf;
}

async function downloadWhatsApp(id: string): Promise<{ buf: Buffer; mime: string } | null> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  if (!token || !/^[0-9]{5,40}$/.test(id)) return null;
  const meta = await fetch(`https://graph.facebook.com/v23.0/${id}`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(8_000),
  }).catch(() => null);
  if (!meta?.ok) return null;
  const info = (await meta.json().catch(() => null)) as { url?: string; mime_type?: string; file_size?: number } | null;
  if (!info?.url || (info.file_size ?? 0) > MAX_BYTES) return null;
  const file = await fetch(info.url, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!file?.ok) return null;
  const buf = await readCapped(file);
  return buf ? { buf, mime: (info.mime_type ?? file.headers.get("content-type") ?? "").split(";")[0].trim() } : null;
}

async function downloadUrl(url: string): Promise<{ buf: Buffer; mime: string } | null> {
  if (!isMetaCdn(url)) return null;
  const file = await fetch(url, { signal: AbortSignal.timeout(15_000), redirect: "error" }).catch(() => null);
  if (!file?.ok) return null;
  const buf = await readCapped(file);
  return buf ? { buf, mime: (file.headers.get("content-type") ?? "").split(";")[0].trim() } : null;
}

/** The file itself, as Meta gives it to us. Null when it cannot be fetched or is too large. */
export async function fetchMedia(media: InboundMedia): Promise<{ buf: Buffer; mime: string } | null> {
  return media.id ? downloadWhatsApp(media.id) : media.url ? downloadUrl(media.url) : null;
}

function fileName(media: InboundMedia, mime: string): string {
  const ext = MIME_EXT[mime] ?? (media.kind === "image" || media.kind === "sticker" ? "jpg" : "");
  const given = media.filename?.trim().replace(/[^\w.\- ]+/g, "_").slice(0, 80);
  if (given && /\.[a-z0-9]{2,5}$/i.test(given)) return given;
  return `${given || (media.kind === "document" ? "document" : "photo")}${ext ? `.${ext}` : ""}`;
}

/** Download and read one inbound file. Never throws. */
export async function readInboundMedia(media: InboundMedia): Promise<ReadMedia> {
  try {
    if (media.kind === "audio" || media.kind === "video") {
      return { attachment: null, fileSha256: null, printedCodes: [], error: media.kind === "video" ? "video" : "audio" };
    }
    const got = await fetchMedia(media);
    if (!got) return { attachment: null, fileSha256: null, printedCodes: [], error: "download" };
    const mime = media.mime?.split(";")[0].trim() || got.mime;
    const attachment = await readFileBuffer(fileName(media, mime), got.buf, 12_000);
    return {
      attachment,
      fileSha256: createHash("sha256").update(got.buf).digest("hex"),
      printedCodes: extractAgreementCodes(attachment.text ?? ""),
      error: attachment.error,
    };
  } catch {
    return { attachment: null, fileSha256: null, printedCodes: [], error: "read" };
  }
}

/** A voice message as text: Tamil, Tanglish or English. Null when it cannot be read. */
export async function transcribe(media: InboundMedia): Promise<string | null> {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) return null;
  try {
    const got = await fetchMedia(media);
    if (!got) return null;
    const type = got.mime || "audio/ogg", form = new FormData();
    form.append("file", new Blob([new Uint8Array(got.buf)], { type }), `voice.${type.includes("mp4") || type.includes("aac") ? "m4a" : type.includes("mpeg") ? "mp3" : type.includes("wav") ? "wav" : "ogg"}`);
    form.append("model", "whisper-large-v3");
    form.append("response_format", "json");
    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { authorization: `Bearer ${key}` }, body: form, signal: AbortSignal.timeout(25_000) });
    const text = res.ok ? ((await res.json()) as { text?: string }).text?.trim() : "";
    return text ? text.slice(0, 3000) : null;
  } catch {
    return null;
  }
}
