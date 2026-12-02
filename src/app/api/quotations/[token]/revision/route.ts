import { NextRequest, NextResponse } from "next/server";
import { requestQuotationRevision } from "@/lib/quotations/service";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!(await rateLimit(`quote-rev:${clientIp(req)}:${token}`, 12, 60_000))) {
      return NextResponse.json({ error: "Too many requests. Please wait a minute and try again." }, { status: 429 });
    }
    const body = await req.json();

    if (!body.feedbackNotes?.trim()) {
      return NextResponse.json(
        { error: "Please enter your requested changes or feedback notes." },
        { status: 400 }
      );
    }

    const result = await requestQuotationRevision(token, {
      name: body.name || "Client Representative",
      email: body.email || "",
      feedbackNotes: body.feedbackNotes,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      message: "Feedback submitted. Our team will review and update your quotation.",
    });
  } catch (err: any) {
    console.error("[public quotation revision POST] error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to submit revision request" },
      { status: 500 }
    );
  }
}
