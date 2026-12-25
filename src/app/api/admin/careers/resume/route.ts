import { NextRequest, NextResponse } from "next/server";
import { requireCapabilityApi } from "@/lib/auth/session";
import { supabaseAdmin, isAdminClientConfigured } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  // A résumé is private: only people who may read applications can open it, not every member of staff.
  const auth = await requireCapabilityApi(req, "leads.read");
  if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });

  const path = req.nextUrl.searchParams.get("path");
  if (!path || path.includes("..") || !path.startsWith("resumes/")) {
    return NextResponse.json({ error: "Invalid resume path." }, { status: 400 });
  }
  if (!isAdminClientConfigured()) {
    return NextResponse.json({ error: "Storage unavailable." }, { status: 503 });
  }

  const { data, error } = await supabaseAdmin.storage
    .from("careers-resumes")
    .download(path);

  if (error || !data) {
    return NextResponse.json({ error: "Resume file not found." }, { status: 404 });
  }

  const arrayBuf = await data.arrayBuffer();
  const filename = path.split("/").pop() || "resume.pdf";
  return new NextResponse(Buffer.from(arrayBuf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
