import { NextResponse } from "next/server";
import { isSmtpConfigured } from "@/lib/email/smtp";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(
    { status: isSmtpConfigured() ? "configured" : "not_configured" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
