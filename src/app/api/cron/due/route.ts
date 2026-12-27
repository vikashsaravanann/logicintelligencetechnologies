import { NextResponse } from "next/server";
import { isScheduledCall } from "@/lib/ops/cron-auth";
import { runDueJobs } from "@/lib/ops/due-jobs";
import { JOBS } from "@/lib/ops/job-list";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

/** One call from the schedule runs everything that is due. */
export async function GET(request: Request) {
  if (!isScheduledCall(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const jobs = await runDueJobs(JOBS);
  const failed = Object.values(jobs).some((r) => r.startsWith("failed") || r === "could not check");
  return NextResponse.json({ ok: !failed, jobs }, { status: failed ? 503 : 200, headers: { "Cache-Control": "no-store" } });
}
