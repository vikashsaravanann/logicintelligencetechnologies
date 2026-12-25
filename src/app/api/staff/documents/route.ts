import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { getStaffSession } from "@/lib/auth/session";
import { env } from "@/config/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getWalletDocumentSignedUrl, WALLET_BUCKET } from "@/lib/workspaces/wallet-service";
import { getSelfStaffWorkspace } from "@/lib/workspaces/service";
import { staffModules } from "@/lib/workspaces/modules";

export const runtime = "nodejs";

// The hosting platform accepts at most 4.5 MB per request.
const MAX = 4 * 1024 * 1024;
const ALLOWED = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

/** Open one of your own documents: a private link that works for 15 minutes. */
export async function GET(req: NextRequest) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  try {
    const { signedUrl } = await getWalletDocumentSignedUrl(id, session.userId, false);
    return NextResponse.redirect(signedUrl, { status: 302, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "This document could not be opened." }, { status: 404 });
  }
}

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
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const self = await getSelfStaffWorkspace(user.id);
    if (!self.hasActiveWorkspace) {
      return NextResponse.json({ error: "NO_WORKSPACE" }, { status: 403 });
    }
    if (!self.isSuperAdmin && !(await staffModules(user.id)).includes("documents.upload")) {
      return NextResponse.json({ error: "Uploading is not part of your workspace. Please ask the founder to add it." }, { status: 403 });
    }

    const form = await req.formData();
    const file = form.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "FILE_REQUIRED" }, { status: 400 });
    }
    if (file.size > MAX) {
      return NextResponse.json({ error: "The file must be smaller than 4 MB." }, { status: 400 });
    }
    if (!ALLOWED.has(file.type)) {
      return NextResponse.json({ error: "Please choose a PDF, Word, text, JPG, PNG or WebP file." }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const safeName = file.name.replace(/[^\w.\-]+/g, "_").slice(0, 120);
    const path = `${user.id}/${Date.now()}-${safeName}`;

    // Private bucket only. Staff photos live in a public one, so documents never go there.
    const up = await supabaseAdmin.storage.from(WALLET_BUCKET).upload(path, bytes, {
      contentType: file.type,
      upsert: false,
    });
    if (up.error) {
      console.error("[staff/documents] upload failed:", up.error.message);
      return NextResponse.json({ error: "Could not store the document. Please try again." }, { status: 500 });
    }
    const { data: row, error: insErr } = await supabaseAdmin
      .from("staff_document_wallet")
      .insert({
        owner_user_id: user.id,
        file_name: file.name,
        file_size_bytes: file.size,
        mime_type: file.type || null,
        storage_path: path,
        category: "other",
        description: null,
      })
      .select("id, file_name, file_size_bytes, mime_type, category, description, created_at")
      .single();

    if (insErr || !row) {
      await supabaseAdmin.storage.from(WALLET_BUCKET).remove([path]);
      return NextResponse.json({ error: insErr?.message || "INSERT_FAILED" }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      document: {
        id: row.id,
        fileName: row.file_name,
        sizeBytes: row.file_size_bytes,
        mimeType: row.mime_type,
        category: row.category,
        description: row.description,
        createdAt: row.created_at,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "UPLOAD_FAILED";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
