import { NextResponse } from "next/server";
import fs from "fs";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { CHECKLIST_PDF_FILENAME, CHECKLIST_PDF_SLUG, resolveChecklistPdfPath } from "@/lib/checklist-pdf/pdf-resolver";
import { verifyResourceAccessToken } from "@/lib/checklist-pdf/access-token";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Streams the checklist PDF to someone holding a valid, unexpired signed download token. */
export async function GET(req: Request) {
  if (!(await rateLimit(`checklist-dl:${clientIp(req)}`, 30, 15 * 60_000))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  const token = new URL(req.url).searchParams.get("token") || "";
  const verified = verifyResourceAccessToken(token, CHECKLIST_PDF_SLUG);
  if (!verified.ok) {
    return NextResponse.json(
      { error: "Access denied. Request a new download link." },
      { status: verified.reason === "invalid" ? 401 : 403 }
    );
  }
  const filePath = resolveChecklistPdfPath();
  if (!filePath) return NextResponse.json({ error: "Checklist unavailable" }, { status: 404 });
  return new NextResponse(fs.readFileSync(filePath), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${CHECKLIST_PDF_FILENAME}"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
