import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { recordFailure } from "@/lib/ops/failure";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ENDING: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
const Body = z.object({ type: z.string().max(40), size: z.number().int().min(1).max(25 * 1024 * 1024) });

/** A place for one picture or one short recording of a fault. The browser sends the file straight to our private folder; the folder checks size and kind again. */
export async function POST(request: Request) {
  if (!(await rateLimit(`repair-files:${clientIp(request)}`, 12, 60 * 60_000))) return NextResponse.json({ ok: false, error: "Too many files. Please send the rest by email." }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null)), ending = parsed.success ? ENDING[parsed.data.type] : undefined;
  if (!parsed.success || !ending) return NextResponse.json({ ok: false, error: "Please choose a picture (JPG, PNG) or a short video (MP4) up to 25 MB." }, { status: 400 });
  const name = `${crypto.randomUUID()}.${ending}`;
  const { data, error } = await supabaseAdmin.storage.from("intake-files").createSignedUploadUrl(name);
  if (error || !data) {
    await recordFailure("repair form: file", error);
    return NextResponse.json({ ok: false, error: "The file could not be sent just now. You can send the form without it." }, { status: 503 });
  }
  return NextResponse.json({ ok: true, name, url: data.signedUrl });
}
