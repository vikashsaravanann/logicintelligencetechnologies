import { NextResponse } from "next/server";
import { z } from "zod";
import { getSignedInUser } from "@/lib/logic/server";
import { generateExportDocument } from "@/lib/logic/document-export";
import { checkRateLimit, rateLimitHeaders } from "@/lib/ai/rate-limit";

export const runtime = "nodejs";

const Body = z.object({
  format: z.enum(["md", "docx", "pdf"]),
  title: z.string().trim().max(160).optional(),
  filename: z.string().trim().max(120).optional(),
  content: z.string().trim().min(1).max(120_000),
});

export async function POST(req: Request) {
  const user = await getSignedInUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to download documents." }, { status: 401 });
  }

  const rl = await checkRateLimit(`logic:export:${user.id}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many downloads right now. Please wait a moment." }, { status: 429, headers: rateLimitHeaders(rl) });
  }

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid export request" }, { status: 422 });
  }

  try {
    const out = await generateExportDocument(parsed.data);
    return new Response(Buffer.from(out.bytes), {
      status: 200,
      headers: {
        "Content-Type": out.contentType,
        "Content-Disposition": `attachment; filename="${out.filename}"`,
        "Cache-Control": "no-store",
        ...(out.indicNotice ? { "X-Logic-Indic-Notice": "prefer-docx-or-md" } : {}),
      },
    });
  } catch (err) {
    console.error("[logic/export] failed", err instanceof Error ? err.message : "");
    return NextResponse.json({ error: "Could not build document. Please try .docx or .md format." }, { status: 500 });
  }
}
