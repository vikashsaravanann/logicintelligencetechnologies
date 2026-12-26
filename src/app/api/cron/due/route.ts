import { NextResponse } from "next/server";
import { getGoogleHealth } from "@/lib/google/health";
import { runHandoffReminders } from "@/lib/omnichannel/channels";
import { ensureIceBreakers, getInstagramHealth } from "@/lib/omnichannel/instagram-health";
import { isScheduledCall } from "@/lib/ops/cron-auth";
import { blockedBy } from "@/lib/ops/domain-reputation";
import { runDueJobs, type DueJob } from "@/lib/ops/due-jobs";
import { recordFailure } from "@/lib/ops/failure";
import { deleteOldLogs } from "@/lib/ops/retention";
import { calculate72hSlot, executeCycle } from "@/lib/seo/scheduler";
import { ALL_SITE_CODES, CANONICAL_GSC_SITES, submitSitemap } from "@/lib/seo/gsc-client";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

const DAY = 23 * 60; // A little under a day, so that the time does not drift later and later.

const JOBS: ReadonlyArray<DueJob> = [
  {
    name: "handoff-reminders",
    everyMinutes: 55,
    run: async () => {
      const r = await runHandoffReminders();
      return `${r.open} waiting, ${r.reminded} reminded, ${r.fellBack} back to the AI`;
    },
  },
  {
    name: "connections",
    everyMinutes: DAY,
    // The Instagram check is also the read-only call that Meta's App Review asks for.
    run: async () => {
      const [google, instagram] = await Promise.all([getGoogleHealth(), getInstagramHealth()]);
      const states = { "Search Console": google.searchConsole.state, "Calendar and Meet": google.calendarMeet.state, Drive: google.drive.state, Instagram: instagram.state };
      if (instagram.state === "OK") await ensureIceBreakers();
      const broken = Object.entries(states).filter(([, state]) => state !== "OK").map(([name]) => name);
      if (broken.length) throw new Error(`Not working: ${broken.join(", ")}. Open Admin, SEO or Integrations to reconnect.`);
      return "all connected";
    },
  },
  {
    name: "our-domain",
    everyMinutes: 3 * 24 * 60 - 60,
    // A block needs a letter to the filter, not a red job every day: the founder gets a message, the run stays green.
    run: async () => {
      const names = await blockedBy();
      if (!names.length) return "not blocked by any filter";
      await recordFailure("Our domain is blocked", new Error(`${names.join(", ")} show a warning instead of our website. Ask Spamhaus and Cisco Talos to remove the entry, and send no letters until then.`));
      return `blocked by ${names.join(", ")}`;
    },
  },
  {
    name: "sitemaps",
    everyMinutes: DAY,
    run: async () => {
      const sites = ALL_SITE_CODES.filter((code) => !CANONICAL_GSC_SITES[code].section);
      const sent = await Promise.all(
        sites.map(async (code) => {
          const r = await submitSitemap(code, CANONICAL_GSC_SITES[code].sitemapUrl).catch((e: unknown) => ({ ok: false, message: e instanceof Error ? e.message : "no answer" }));
          return { name: CANONICAL_GSC_SITES[code].name, ...r };
        }),
      );
      // A website that is not in the connected Google account needs a person, not a daily failure.
      const noAccess = sent.filter((r) => !r.ok && /permission|forbidden|403|not found/i.test(r.message));
      const failed = sent.filter((r) => !r.ok && !noAccess.includes(r));
      if (failed.length) throw new Error(failed.map((r) => `${r.name}: ${r.message}`).join("; ").slice(0, 300));
      const done = `${sent.filter((r) => r.ok).length} sent`;
      return noAccess.length ? `${done}; add to Search Console first: ${noAccess.map((r) => r.name).join(", ")}` : done;
    },
  },
  {
    name: "old-logs",
    everyMinutes: DAY,
    run: async () => `${await deleteOldLogs()} old log entries deleted`,
  },
  {
    name: "search-check",
    everyMinutes: 6 * 60,
    run: async () => {
      const { count, error } = await supabaseAdmin.from("seo_cycle_runs").select("id", { count: "exact", head: true }).gte("created_at", calculate72hSlot().slotStartUtc);
      if (error) throw new Error(error.message);
      if (count) return "already checked in this 72-hour window";
      const cycle = await executeCycle({ reason: "scheduled", actorEmail: "scheduler" });
      return `${cycle.results.length} sites checked`;
    },
  },
];

/** One call from the schedule runs everything that is due. */
export async function GET(request: Request) {
  if (!isScheduledCall(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const jobs = await runDueJobs(JOBS);
  const failed = Object.values(jobs).some((r) => r.startsWith("failed") || r === "could not check");
  return NextResponse.json({ ok: !failed, jobs }, { status: failed ? 503 : 200, headers: { "Cache-Control": "no-store" } });
}
