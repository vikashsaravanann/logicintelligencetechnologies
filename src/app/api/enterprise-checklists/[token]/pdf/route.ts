import { NextResponse } from "next/server";
import fs from "fs";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { getInvitationByToken } from "@/lib/enterprise-checklist/invitations";
import { CHECKLIST_PDF_FILENAME, resolveChecklistPdfPath } from "@/lib/checklist-pdf/pdf-resolver";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Inline checklist PDF for holders of a valid enterprise checklist invitation link. */
export async function GET(req: Request, ctx: { params: Promise<{ token: string }> }) {
  if (!(await rateLimit(`checklist-inline:${clientIp(req)}`, 60, 15 * 60_000))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  const { token } = await ctx.params;
  const { invitation, state } = await getInvitationByToken(token);
  if (!invitation || state === "invalid" || state === "revoked") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const filePath = resolveChecklistPdfPath();
  if (!filePath) return NextResponse.json({ error: "Checklist unavailable" }, { status: 404 });
  return new NextResponse(fs.readFileSync(filePath), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${CHECKLIST_PDF_FILENAME}"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
