import { NextRequest, NextResponse } from "next/server";
import { agreementFile } from "@/lib/agreements/agreement-file";
import { getDigitalAgreementByToken } from "@/lib/agreements/db";
import { recordFailure } from "@/lib/ops/failure";
import { limitByIp } from "@/lib/security/rate-limit-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The agreement as a PDF for whoever holds its secret link, before and after signing. */
export async function GET(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  const limited = await limitByIp(req, "agreement-pdf", 30);
  if (limited) return limited;
  const { token } = await context.params;
  const record = await getDigitalAgreementByToken(token);
  if (!record) return NextResponse.json({ error: "Agreement not found." }, { status: 404 });
  try {
    const { filename, content } = await agreementFile(record);
    return new NextResponse(new Uint8Array(content), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${req.nextUrl.searchParams.get("inline") === "1" ? "inline" : "attachment"}; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (error) {
    await recordFailure("agreement PDF", error);
    return NextResponse.json({ error: "The PDF could not be created. Please try again." }, { status: 503 });
  }
}
