import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { recordFailure } from "@/lib/ops/failure";

export type DueJob = Readonly<{ name: string; everyMinutes: number; run: () => Promise<string>; /** Only at this time. Asked before the database, so that a job which sleeps costs nothing. */ when?: (now: Date) => boolean }>;

/**
 * Runs every job whose waiting time is over. The schedule on GitHub starts late and skips runs, so a job never depends
 * on the clock: whenever a call arrives, it catches up. One failing job does not stop the others.
 */
export async function runDueJobs(jobs: ReadonlyArray<DueJob>): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  for (const job of jobs) {
    if (job.when && !job.when(new Date())) {
      result[job.name] = "not now";
      continue;
    }
    const { data: due, error } = await supabaseAdmin.rpc("claim_job", { p_name: job.name, p_gap_minutes: job.everyMinutes });
    if (error) {
      result[job.name] = "could not check";
      await recordFailure(`job ${job.name}`, error);
      continue;
    }
    if (!due) {
      result[job.name] = "not due";
      continue;
    }
    let ok = true;
    let detail: string;
    try {
      detail = await job.run();
    } catch (cause) {
      ok = false;
      detail = cause instanceof Error ? cause.message.slice(0, 300) : "failed";
      await recordFailure(`job ${job.name}`, cause);
    }
    await supabaseAdmin.from("job_runs").update({ finished_at: new Date().toISOString(), ok, detail }).eq("name", job.name);
    result[job.name] = ok ? `ran: ${detail}` : `failed: ${detail}`;
  }
  return result;
}
