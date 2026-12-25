/** Our hosting refuses requests above 4.5 MB, so a picture is made smaller in the browser before it is sent. */
const LONGEST_SIDE = 1200;

/** Turns any picture that the browser can open into an upright PNG, WebP or JPEG of a sensible size. */
export async function preparePicture(file: File): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This picture could not be opened. Please choose a PNG, JPEG or WebP file.");
  }
  try {
    const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const [type, quality] of [["image/png", 1], ["image/webp", 0.9], ["image/jpeg", 0.85]] as const) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
      if (blob && blob.type === type && blob.size < 3_500_000) return new File([blob], `picture.${type.slice(6)}`, { type });
    }
  } finally {
    bitmap.close();
  }
  throw new Error("This picture is too large. Please choose a smaller one.");
}
