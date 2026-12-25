import { NextRequest, NextResponse } from "next/server";
import { requireCapabilityApi } from "@/lib/auth/session";
import { duplicateQuotation } from "@/lib/quotations/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireCapabilityApi(req, "quotation.price.write");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.message }, { status: auth.status });
  }

  const { id } = await context.params;
  try {
    const copy = await duplicateQuotation(id, auth.session.userId);
    return NextResponse.json({ ok: true, newId: copy.id });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "The quotation could not be copied." }, { status: 400 });
  }
}
