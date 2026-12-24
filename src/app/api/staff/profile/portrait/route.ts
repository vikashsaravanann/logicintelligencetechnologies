import { MAX_PORTRAIT_BYTES, portraitType } from "@/lib/pure/portrait";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { env } from "@/config/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getSelfStaffWorkspace } from "@/lib/workspaces/service";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient(
      { cookies: () => cookieStore as any },
      { supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL, supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY }
    );
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();
    if (authErr || !user || user.is_anonymous) {
      return NextResponse.json({ success: false, error: "UNAUTHORIZED" }, { status: 401 });
    }

    const self = await getSelfStaffWorkspace(user.id);
    if (!self.hasActiveWorkspace || !self.workspaceId) {
      return NextResponse.json({ success: false, error: "NO_WORKSPACE" }, { status: 403 });
    }

    const form = await req.formData();
    const file = form.get("file") || form.get("portrait") || form.get("photo");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ success: false, error: "FILE_REQUIRED" }, { status: 400 });
    }
    if (file.size > MAX_PORTRAIT_BYTES) {
      return NextResponse.json({ success: false, error: "The photo must be smaller than 4 MB." }, { status: 400 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const type = portraitType(bytes);
    if (!type) {
      return NextResponse.json({ success: false, error: "Please choose a JPG, PNG or WebP photo." }, { status: 400 });
    }
    const path = `${user.id}/portrait-${Date.now()}.${type.ext}`;

    const { error: upErr } = await supabaseAdmin.storage
      .from("staff-avatars")
      .upload(path, bytes, { contentType: type.mime, upsert: true });

    if (upErr) {
      return NextResponse.json({ success: false, error: upErr.message }, { status: 500 });
    }

    const { data: pub } = supabaseAdmin.storage.from("staff-avatars").getPublicUrl(path);
    const portraitUrl = pub?.publicUrl || path;

    // Schema: staff_profile_details.user_id (PK), portrait_url
    const { error: upsertErr } = await supabaseAdmin.from("staff_profile_details").upsert(
      {
        user_id: user.id,
        portrait_url: portraitUrl,
        avatar_url: portraitUrl,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

    if (upsertErr) {
      return NextResponse.json({ success: false, error: upsertErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      portraitUrl,
      profile: { portraitUrl },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "UPLOAD_FAILED";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
