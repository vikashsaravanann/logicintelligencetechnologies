import { NextResponse } from "next/server";
import { getGoogleHealth } from "@/lib/google/health";
import { runHandoffReminders } from "@/lib/omnichannel/channels";
import { ensureIceBreakers, getInstagramHealth } from "@/lib/omnichannel/instagram-health";
import { isScheduledCall } from "@/lib/ops/cron-auth";
import { runDueJobs, type DueJob } from "@/lib/ops/due-jobs";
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
    name: "sitemaps",
    everyMinutes: DAY,
    run: async () => {
      const sites = ALL_SITE_CODES.filter((code) => !CANONICAL_GSC_SITES[code].section);
      const sent = await Promise.all(sites.map((code) => submitSitemap(code, CANONICAL_GSC_SITES[code].sitemapUrl).then((r) => Boolean((r as { ok?: boolean }).ok), () => false)));
      if (sent.some((ok) => !ok)) throw new Error(`${sent.filter((ok) => !ok).length} of ${sent.length} sitemaps were not accepted by Google.`);
      return `${sent.length} sitemaps sent`;
    },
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
