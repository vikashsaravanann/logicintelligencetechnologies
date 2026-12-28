import { NextResponse } from "next/server";
import { requireCapabilityApi } from "@/lib/auth/session";
import { previewSchema, renderComposePreview } from "@/lib/email/compose-send";
import { sameOrigin } from "@/lib/security/same-origin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** The letter as it will look. Nothing is saved or sent. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ ok: false }, { status: 403 });
  const auth = await requireCapabilityApi(request, "emails.send");
  if (!auth.ok) return NextResponse.json({ ok: false, message: auth.message }, { status: auth.status });
  try {
    const parsed = previewSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ ok: false, message: "The message is too long." }, { status: 400 });
    return NextResponse.json({ ok: true, html: await renderComposePreview(parsed.data) });
  } catch (error) {
    console.error("[admin compose preview]", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, message: "The preview could not be made." }, { status: 500 });
  }
}
