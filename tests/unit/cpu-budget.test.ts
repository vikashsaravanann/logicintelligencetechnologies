import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Vercel Hobby includes 4 h of Active CPU a month. These guards stop cheap-to-miss settings
// from quietly spending it.

test("jobs pages refresh at most hourly (a filled role refreshes them on demand)", () => {
  for (const f of ["src/app/(marketing)/jobs/page.tsx", "src/app/(marketing)/jobs/apply/[roleId]/page.tsx", "src/app/(marketing)/jobs/category/[slug]/page.tsx"]) {
    const m = /export const revalidate = (\d+);/.exec(readFileSync(f, "utf8"));
    assert.ok(m && Number(m[1]) >= 3600, `${f}: ${m?.[1]}`);
  }
  assert.match(readFileSync("src/lib/jobs/filled-roles.ts", "utf8"), /revalidatePath\("\/jobs", "layout"\)/);
});

test("the scheduled-ops workflow wakes the site at most every 30 minutes", () => {
  const yml = readFileSync(".github/workflows/scheduled-ops.yml", "utf8");
  const cron = /cron:\s*"([^"]+)"/.exec(yml)?.[1] ?? "";
  const step = /^\*\/(\d+) /.exec(cron);
  assert.ok(step && Number(step[1]) >= 30, cron);
  // The once-a-day (03:3x UTC) and once-an-hour (minute < 10) gates must still be hit by the schedule.
  assert.match(yml, /cut -c1-3\)" = "033"/);
  assert.match(yml, /date -u \+%M\)" -lt 10/);
});

test("handoff reminders run once an hour; the Logic Voice ping (Render, not Vercel) has its own schedule", () => {
  const yml = readFileSync(".github/workflows/scheduled-ops.yml", "utf8");
  const handoff = yml.slice(yml.indexOf("handoff-reminders") - 600, yml.indexOf("handoff-reminders") + 100);
  assert.match(handoff, /date -u \+%M\)" -lt 10/);
  assert.ok(!yml.includes("logicvoice-backend.onrender.com"));
  const awake = readFileSync(".github/workflows/keep-logic-voice-awake.yml", "utf8");
  assert.match(awake, /logicvoice-backend\.onrender\.com\/health/);
  assert.ok(!awake.includes("logicintelligencetechnologies.in"), "the keep-awake ping must never call Vercel");
});
