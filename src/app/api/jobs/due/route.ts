import { NextResponse } from "next/server";
import { GET as drainMail } from "@/app/api/cron/email-outbox/route";
import { runDueJobs } from "@/lib/ops/due-jobs";
import { JOBS } from "@/lib/ops/job-list";
import { recordFailure } from "@/lib/ops/failure";
import { siteUrl } from "@/lib/payments/checkout";
import { withQStashSignature } from "@/lib/qstash/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Every half hour, on the minute: waiting emails and answers first, then every job whose time has come. */
async function handle(): Promise<Response> {
  const secret = process.env.CRON_SECRET?.trim();
  let mail = "no secret";
  if (secret) {
    const res = await drainMail(new Request(`${siteUrl()}/api/cron/email-outbox`, { headers: { authorization: `Bearer ${secret}` } })).catch(async (e: unknown) => { await recordFailure("email queue", e); return null; });
    mail = res ? `HTTP ${res.status}` : "failed";
  }
  const jobs = await runDueJobs(JOBS);
  // Always 200: a failed job is in the failure log and runs again next time. A retry would only cost time.
  return NextResponse.json({ ok: true, mail, jobs });
}

export const POST = withQStashSignature("/api/jobs/due", handle);
