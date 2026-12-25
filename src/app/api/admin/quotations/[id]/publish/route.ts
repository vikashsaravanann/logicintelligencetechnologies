import { NextRequest, NextResponse } from "next/server";
import { requireCapabilityApi } from "@/lib/auth/session";
import { publishQuotation } from "@/lib/quotations/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireCapabilityApi(req, "quotation.publish");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.message }, { status: auth.status });
  }

  const { id } = await context.params;
  try {
    // Publishing makes the client link work. Sending the email is a separate button.
    return NextResponse.json({ ok: true, quotation: await publishQuotation(id, auth.session.userId) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "The quotation could not be published." }, { status: 400 });
  }
}

