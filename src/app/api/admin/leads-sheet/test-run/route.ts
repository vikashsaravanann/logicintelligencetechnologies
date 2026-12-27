import { NextResponse } from "next/server";
import { requireCapabilityApi } from "@/lib/auth/session";
import { recordFailure } from "@/lib/ops/failure";
import { startTestRun } from "@/lib/orders/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Plays the whole way of a repair with the founder's own number: page, yes, repaired, ₹1, invoice. */
export async function POST(request: Request) {
  const auth = await requireCapabilityApi(request, "outreach.manage");
  if (!auth.ok) return NextResponse.json({ ok: false, error: auth.message }, { status: auth.status });
  try {
    return NextResponse.json({ ok: true, ...(await startTestRun(auth.session.email ?? "")) });
  } catch (e) {
    await recordFailure("test run", e);
    return NextResponse.json({ ok: false, error: "The test run could not start. The reason is in System Status." }, { status: 503 });
  }
}
