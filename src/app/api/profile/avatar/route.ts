import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { env } from "@/config/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";

export const runtime = "nodejs";

const BUCKET = "avatars";
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB, matches the bucket limit

/** Detect the real image type from the file's first bytes; the browser's MIME label is not trusted. */
function sniffImage(bytes: Uint8Array): { mime: string; ext: string } | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

async function currentUser() {
  const cookieStore = await cookies();
  const supabase = createRouteHandlerClient(
    { cookies: () => cookieStore as never },
    { supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL, supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
  );
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user || data.user.is_anonymous || !data.user.email_confirmed_at) return null;
  return data.user;
}

/** Remove every earlier upload in the user's own folder. */
async function clearOwnFolder(userId: string) {
  const { data: existing } = await supabaseAdmin.storage.from(BUCKET).list(userId, { limit: 100 });
  const paths = (existing || []).map((f) => `${userId}/${f.name}`);
  if (paths.length) await supabaseAdmin.storage.from(BUCKET).remove(paths);
}

/** Upload or replace the signed-in user's profile photo. */
export async function POST(req: NextRequest) {
  if (!(await rateLimit(`avatar:${clientIp(req)}`, 10, 10 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many uploads. Please try again in a few minutes." }, { status: 429 });
  }

  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let file: File | null = null;
  try {
    const form = await req.formData();
    const value = form.get("file");
    file = value instanceof File ? value : null;
  } catch {
    file = null;
  }
  if (!file) return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
  if (file.size < 1 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: "The photo must be smaller than 2 MB." }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) {
    return NextResponse.json({ error: "Use a JPG, PNG or WebP image." }, { status: 400 });
  }

  // A new file name per upload so browsers and the image CDN never show a stale photo.
  const path = `${user.id}/avatar-${Date.now()}.${kind.ext}`;
  await clearOwnFolder(user.id);
  const { error: uploadError } = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType: kind.mime, cacheControl: "31536000", upsert: false });
  if (uploadError) {
    console.error("[profile/avatar] upload:", uploadError.message);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }

  const { data: pub } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path);
  const avatarUrl = pub.publicUrl;
  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .update({ avatar_url: avatarUrl, updated_at: new Date().toISOString() })
    .eq("id", user.id);
  if (profileError) {
    console.error("[profile/avatar] profile update:", profileError.message);
    return NextResponse.json({ error: "Photo uploaded but could not be saved. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ avatarUrl });
}

/** Remove the custom photo; the Google picture (or initial) shows again. */
export async function DELETE(req: NextRequest) {
  if (!(await rateLimit(`avatar:${clientIp(req)}`, 10, 10 * 60 * 1000))) return NextResponse.json({ error: "Too many requests." }, { status: 429 });

  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  await clearOwnFolder(user.id);
  const { error } = await supabaseAdmin
    .from("profiles")
    .update({ avatar_url: null, updated_at: new Date().toISOString() })
    .eq("id", user.id);
  if (error) return NextResponse.json({ error: "The photo could not be removed. Please try again." }, { status: 503 });
  return NextResponse.json({ avatarUrl: null });
}
