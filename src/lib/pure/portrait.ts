/** Which picture type the file really is, from its first bytes. The name and the browser's type are not trusted. */
export type PortraitType = Readonly<{ ext: "jpg" | "png" | "webp"; mime: string }>;

export const MAX_PORTRAIT_BYTES = 4 * 1024 * 1024;

export function portraitType(bytes: Uint8Array): PortraitType | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { ext: "png", mime: "image/png" };
  const text = (from: number) => String.fromCharCode(...bytes.slice(from, from + 4));
  if (text(0) === "RIFF" && text(8) === "WEBP") return { ext: "webp", mime: "image/webp" };
  return null;
}
