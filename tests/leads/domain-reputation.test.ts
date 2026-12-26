import { test } from "node:test";
import assert from "node:assert/strict";
import { blockedBy, type Lookup } from "@/lib/ops/domain-reputation";

const answers = (table: Record<string, string[] | null>): Lookup => async (server) => {
  const a = table[server];
  if (!a) throw new Error("no answer");
  return a;
};

test("a warning page in place of our address counts as a block", async () => {
  assert.deepEqual(await blockedBy("x.test", answers({ "208.67.222.222": ["146.112.61.108"], "1.1.1.2": ["216.198.79.1"], "76.76.2.1": ["0.0.0.0"] })), ["OpenDNS (Cisco)", "Control D"]);
});
test("our normal address, or no answer at all, is not a block", async () => {
  assert.deepEqual(await blockedBy("x.test", answers({ "208.67.222.222": ["64.29.17.65"], "1.1.1.2": ["216.198.79.1"], "76.76.2.1": null })), []);
});
