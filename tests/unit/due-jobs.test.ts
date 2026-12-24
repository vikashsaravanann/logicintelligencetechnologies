require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.test";
process.env.SUPABASE_SERVICE_ROLE_KEY = "service";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { usageAlerts } from "../../src/lib/billing/usage-alert";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

test("runs what is due, skips what is not, and one failure does not stop the rest", async () => {
  const calls: string[] = [];
  const updates: Record<string, unknown>[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const json = (v: unknown) => new Response(JSON.stringify(v), { headers: { "content-type": "application/json" } });
    if (url.includes("/rpc/claim_job")) return json((JSON.parse(String(init?.body)) as { p_name: string }).p_name !== "early");
    if (url.includes("/job_runs")) updates.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    return json([]);
  }) as typeof fetch;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { runDueJobs } = require("../../src/lib/ops/due-jobs") as typeof import("../../src/lib/ops/due-jobs");
  const job = (name: string, run: () => Promise<string>) => ({ name, everyMinutes: 60, run });
  const result = await runDueJobs([
    job("early", async () => { calls.push("early"); return ""; }),
    job("broken", async () => { throw new Error("no connection"); }),
    job("fine", async () => { calls.push("fine"); return "3 done"; }),
  ]);
  assert.deepEqual(result, { early: "not due", broken: "failed: no connection", fine: "ran: 3 done" });
  assert.deepEqual(calls, ["fine"]);
  assert.deepEqual(updates.map((u) => u.ok), [false, true]);
});

test("an alert is raised only by the request that crosses a line", () => {
  assert.deepEqual(usageAlerts({ cost: 40, day_cost: 29_000, tokens: 5, key_hour_tokens: 5 }), []);
  assert.equal(usageAlerts({ cost: 40, day_cost: 30_010, tokens: 5, key_hour_tokens: 5 })[0].key, "day-30000");
  assert.deepEqual(usageAlerts({ cost: 40, day_cost: 31_000, tokens: 5, key_hour_tokens: 5 }), []);
  assert.equal(usageAlerts({ cost: 1, day_cost: 2, tokens: 5000, key_hour_tokens: 1_002_000 })[0].key, "key-hour");
});
