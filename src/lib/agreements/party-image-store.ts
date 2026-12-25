import "server-only";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { PartyImageKind } from "./party-image";

/** Private storage: the pictures are only shown on the agreement's own page and in its PDF. */
const BUCKET = "agreement-images";
const SIZE = 480;
const pathOf = (agreementId: string) => `${agreementId}.png`;

/**
 * Draws the picture as a circle on white. A photo fills the circle. A logo is made only as small as it must be, so that
 * nothing of it is cut off by the circle.
 */
export async function circlePicture(file: Buffer, kind: PartyImageKind): Promise<Buffer> {
  const picture = await loadImage(file);
  if (!picture.width || !picture.height || picture.width * picture.height > 25_000_000) throw new Error("This picture cannot be used.");
  const middle = SIZE / 2;

  const draw = (scale: number) => {
    const canvas = createCanvas(SIZE, SIZE);
    const c = canvas.getContext("2d");
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, SIZE, SIZE);
    const w = picture.width * scale;
    const h = picture.height * scale;
    c.drawImage(picture, middle - w / 2, middle - h / 2, w, h);
    return { canvas, c };
  };

  let scale = SIZE / (kind === "photo" ? Math.min(picture.width, picture.height) : Math.max(picture.width, picture.height));
  if (kind === "logo") {
    // The distance of the outermost point that is not white decides how large the logo can be.
    const { data } = draw(scale).c.getImageData(0, 0, SIZE, SIZE);
    let reach = 0;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4;
      if (data[i] < 244 || data[i + 1] < 244 || data[i + 2] < 244) reach = Math.max(reach, Math.hypot(x - middle + 0.5, y - middle + 0.5));
    }
    const room = middle - 6;
    if (reach > room) scale *= room / reach;
  }

  const { canvas: square } = draw(scale);
  const round = createCanvas(SIZE, SIZE);
  const c = round.getContext("2d");
  c.beginPath();
  c.arc(middle, middle, middle, 0, Math.PI * 2);
  c.clip();
  c.drawImage(square, 0, 0);
  return round.toBuffer("image/png");
}

export async function savePartyImage(agreementId: string, png: Buffer): Promise<void> {
  const upload = () => supabaseAdmin.storage.from(BUCKET).upload(pathOf(agreementId), png, { contentType: "image/png", upsert: true });
  let { error } = await upload();
  if (error && /bucket|not found/i.test(error.message)) {
    await supabaseAdmin.storage.createBucket(BUCKET, { public: false, allowedMimeTypes: ["image/png"], fileSizeLimit: 2 * 1024 * 1024 });
    ({ error } = await upload());
  }
  if (error) throw new Error(error.message);
}

export async function removePartyImage(agreementId: string): Promise<void> {
  const { error } = await supabaseAdmin.storage.from(BUCKET).remove([pathOf(agreementId)]);
  if (error) throw new Error(error.message);
}

/** The picture of the second party, or null when there is none. A storage problem never stops the agreement itself. */
export async function readPartyImage(agreementId: string): Promise<Buffer | null> {
  try {
    const { data } = await supabaseAdmin.storage.from(BUCKET).download(pathOf(agreementId));
    return data ? Buffer.from(await data.arrayBuffer()) : null;
  } catch {
    return null;
  }
}
