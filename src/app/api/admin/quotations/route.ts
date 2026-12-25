import { NextRequest, NextResponse } from "next/server";
import { requireCapabilityApi } from "@/lib/auth/session";
import { createQuotation, type CreateQuotationInput } from "@/lib/quotations/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  // Policy 1: Only Super Admin may create commercial quotations with unit prices.
  // Staff must use /api/admin/quotations/technical-drafts for non-commercial technical preparation.
  const auth = await requireCapabilityApi(req, "quotation.price.write");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.message }, { status: auth.status });
  }

  try {
    const body = (await req.json()) as CreateQuotationInput;
    if (!body.companyName?.trim() || !body.contactEmail?.trim() || !body.projectTitle?.trim()) {
      return NextResponse.json(
        { error: "Company name, contact email, and project title are required." },
        { status: 400 }
      );
    }

    const result = await createQuotation(body, { userId: auth.session.userId });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ ok: true, quotation: result.quotation }, { status: 201 });
  } catch (err: any) {
    console.error("[api/admin/quotations POST] error:", err);
    return NextResponse.json({ error: err.message || "Failed to create quotation" }, { status: 500 });
  }
}

