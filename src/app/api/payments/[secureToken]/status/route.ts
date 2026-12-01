import { NextResponse } from "next/server";
import { getPaymentRequestByToken } from "@/lib/payments/db";

export async function GET(
  _req: Request,
  context: { params: Promise<{ secureToken: string }> }
) {
  const { secureToken } = await context.params;
  const cleanToken = (secureToken || "").trim();
  if (!cleanToken) {
    return NextResponse.json({ error: "Token is required" }, { status: 400 });
  }

  const data = await getPaymentRequestByToken(cleanToken);
  if (!data) {
    return NextResponse.json({ error: "Payment request not found" }, { status: 404 });
  }

  const reqRow = data.request as typeof data.request & { verification_started_at?: string | null };
  return NextResponse.json(
    {
      status: reqRow.status,
      verificationStartedAt: reqRow.verification_started_at ?? null,
      serverNow: new Date().toISOString(),
      latestAttemptStatus: data.attempts[0]?.status ?? null,
      latestUtr: data.attempts[0]?.utr ?? null,
      invoiceId: data.request.invoice_id ?? data.documents.find((d) => d.doc_type === "invoice")?.id ?? null,
      receiptId: data.request.receipt_id ?? data.documents.find((d) => d.doc_type === "receipt")?.id ?? null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
