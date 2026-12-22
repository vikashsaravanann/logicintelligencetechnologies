import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/require-admin";
import { timingSafeEqual } from "node:crypto";
import { calculate72hSlot, executeCycle } from "@/lib/seo/scheduler";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** The scheduled GitHub job calls this with the same secret as the other cron jobs. */
function cronAuthorized(request: NextRequest): boolean {
  const auth = request.headers.get("authorization") ?? "";
  return [process.env.CRON_SECRET, process.env.OUTBOX_DRAIN_SECRET]
    .filter((s): s is string => Boolean(s && s.length >= 16))
    .some((s) => {
      const a = Buffer.from(auth);
      const b = Buffer.from(`Bearer ${s}`);
      return a.length === b.length && timingSafeEqual(a, b);
    });
}

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (cronAuthorized(request)) {
    // Scheduled run: at most once per 72-hour window.
    const slot = calculate72hSlot();
    const { count } = await supabaseAdmin
      .from("seo_cycle_runs")
      .select("id", { count: "exact", head: true })
      .gte("created_at", slot.slotStartUtc);
    if ((count ?? 0) > 0) return NextResponse.json({ success: true, skipped: "already checked in this 72-hour window" });
    try {
      const cycle = await executeCycle({ reason: "scheduled", actorEmail: "scheduler" });
      return NextResponse.json({ success: true, sites: cycle.results.length, status: cycle.overallStatus });
    } catch (err) {
      return NextResponse.json({ success: false, message: err instanceof Error ? err.message : "failed" }, { status: 500 });
    }
  }
  const auth = await requireAdminApi(request);
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { forced, site, reason } = body;

    const result = await executeCycle({
      site: typeof site === "string" ? site : undefined,
      forced: Boolean(forced),
      reason: typeof reason === "string" ? reason : undefined,
      actorEmail: auth.email || "admin@logicintelligencetechnologies.in",
    });

    return NextResponse.json({
      success: true,
      cycle: result,
    });
  } catch (err) {
    console.error("[api/admin/seo/v1/cycle/request] Error:", err);
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
