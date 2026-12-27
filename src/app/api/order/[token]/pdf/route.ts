import { NextResponse } from "next/server";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { recordFailure } from "@/lib/ops/failure";
import { orderByToken } from "@/lib/orders/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The quotation as a PDF. WhatsApp fetches it here, and the customer can save it. The secret link is the key. */
export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  if (!(await rateLimit(`order-pdf:${clientIp(request)}`, 30, 10 * 60_000))) return new NextResponse("Too many requests", { status: 429 });
  try {
    const o = await orderByToken(token);
    if (!o || o.kind !== "repair" || ["ask", "held", "stopped"].includes(o.status)) return new NextResponse("Not found", { status: 404 });
    const { orderPdf, pdfName } = await import("@/lib/orders/pdf");
    const bytes = await orderPdf(o);
    return new NextResponse(new Uint8Array(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${pdfName(o)}"`, "Content-Length": String(bytes.length), "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" } });
  } catch (e) {
    await recordFailure("order: PDF", e);
    return new NextResponse("The PDF is not available just now. Please try again in a minute.", { status: 503 });
  }
}
