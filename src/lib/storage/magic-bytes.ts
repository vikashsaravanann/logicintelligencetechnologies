import type { AttachmentKind } from "@/config/logic-attachments";

/**
 * Magic-byte signature validation for uploaded files so renamed executables,
 * videos, or spoofed MIME types are rejected before parsing.
 */
export function verifyMagicBytes(kind: AttachmentKind, buf: Buffer, ext: string): string | null {
  if (buf.length === 0) return "file is empty";

  if (kind === "pdf") {
    if (buf.length < 5 || buf.subarray(0, 5).toString("ascii") !== "%PDF-") {
      return "invalid PDF header";
    }
    return null;
  }

  if (kind === "docx") {
    // DOCX is an OOXML ZIP container starting with PK\x03\x04 (or empty ZIP PK\x05\x06)
    const isZip = buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05);
    if (!isZip) return "invalid DOCX archive signature";
    return null;
  }

  if (kind === "image") {
    if (ext === "png") {
      const ok =
        buf.length >= 8 &&
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a;
      return ok ? null : "invalid PNG signature";
    }
    if (ext === "jpg" || ext === "jpeg") {
      const ok = buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
      return ok ? null : "invalid JPEG signature";
    }
    if (ext === "webp") {
      const ok =
        buf.length >= 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP";
      return ok ? null : "invalid WebP signature";
    }
    return "unsupported image format";
  }

  // Text formats (txt, md, csv, html): reject binary executables / media containers (NUL bytes in header)
  const sample = buf.subarray(0, Math.min(buf.length, 512));
  if (sample.includes(0x00)) return "binary content in text file";
  return null;
}
