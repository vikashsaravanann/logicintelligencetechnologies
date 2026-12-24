import { NextResponse } from "next/server";
import { loadAiLive } from "@/app/admin/ai-live/load";
import { requireCapabilityApi } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/** The numbers behind the Live AI Activity board. One small query instead of rendering the whole page again. */
export async function GET(request: Request) {
  const access = await requireCapabilityApi(request, "status.read");
  if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status });
  try {
    return NextResponse.json(await loadAiLive(), { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "The live numbers could not be loaded." }, { status: 503 });
  }
}
