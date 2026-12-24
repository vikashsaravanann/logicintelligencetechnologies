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

test("the schedule wakes the site at most every 30 minutes, and no job depends on the minute it starts", () => {
  const yml = readFileSync(".github/workflows/scheduled-ops.yml", "utf8");
  const minutes = (/cron:\s*"([\d,]+) \* \* \* \*"/.exec(yml)?.[1] ?? "").split(",").map(Number);
  assert.equal(minutes.length, 2, "two runs an hour");
  assert.ok(minutes[1] - minutes[0] >= 30);
  assert.ok(!/date -u/.test(yml), "GitHub starts runs late, so a clock check would skip almost every one");
  assert.equal(yml.match(/www\.logicintelligencetechnologies\.in\/api/g)?.length, 2, "two calls per run");
});

test("the live board asks for data, not for the whole page, and stops when nobody uses it", () => {
  const board = readFileSync("src/app/admin/ai-live/AiLiveBoard.tsx", "utf8");
  assert.ok(!board.includes("router.refresh"));
  assert.ok(Number(/POLL_MS = ([\d_]+)/.exec(board)![1].replace("_", "")) >= 15_000);
  assert.match(board, /IDLE_STOP_MS/);
});

test("the Logic Voice ping goes to Render, not Vercel", () => {
  const awake = readFileSync(".github/workflows/keep-logic-voice-awake.yml", "utf8");
  assert.match(awake, /logicvoice-backend\.onrender\.com\/health/);
  assert.ok(!awake.includes("logicintelligencetechnologies.in"), "the keep-awake ping must never call Vercel");
});
