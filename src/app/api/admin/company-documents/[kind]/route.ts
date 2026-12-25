import { NextResponse } from "next/server";
import { recordAdminAction } from "@/lib/admin/audit";
import { FOUNDER_ONLY_MESSAGE, isFounderAccount } from "@/lib/auth/founder-account";
import { requireCapabilityApi } from "@/lib/auth/session";
import { makeCompanyDocument } from "@/lib/company-documents";
import { COMPANY_DOCUMENTS, DOCUMENT_FIELDS, isCompanyDocument, type DocumentInput } from "@/lib/company-documents/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Makes one of the documents about the company. What was typed in goes into the PDF only: it is neither saved nor logged. */
export async function POST(req: Request, ctx: { params: Promise<{ kind: string }> }) {
  const { kind } = await ctx.params;
  if (!isCompanyDocument(kind)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const auth = await requireCapabilityApi(req, "dashboard.view");
  if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });
  const log = (outcome: "succeeded" | "failed" | "denied") =>
    recordAdminAction({ actor: auth.session, action: "company.document", capability: "dashboard.view", target: { type: "company-document", id: kind }, outcome, metadata: {}, request: req });
  if (COMPANY_DOCUMENTS[kind].founderOnly && !isFounderAccount(auth.session)) {
    await log("denied");
    return NextResponse.json({ error: FOUNDER_ONLY_MESSAGE, reserved: true }, { status: 403 });
  }

  const body: unknown = await req.json().catch(() => null);
  const typed = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const input: DocumentInput = {};
  for (const field of DOCUMENT_FIELDS[kind]) {
    const value = typed[field.name];
    if (field.type === "choices") input[field.name] = Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && (field.options ?? []).includes(v)) : [];
    else if (typeof value === "string") input[field.name] = value.slice(0, 300);
  }

  try {
    const pdf = await makeCompanyDocument(kind, input);
    await log("succeeded");
    return new NextResponse(new Uint8Array(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${COMPANY_DOCUMENTS[kind].filename}.pdf"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
    });
  } catch (error) {
    console.error("[company-document]", kind, error instanceof Error ? error.message : "failed");
    await log("failed");
    return NextResponse.json({ error: "The document could not be made. Please try again." }, { status: 500 });
  }
}
