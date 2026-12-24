import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildTrainingNetwork } from "@/lib/admin/ai-lab-network";

const lab = {
  examples: { conversation: 45, rating: 0, teacher: 96, correction: 0 },
  curriculum: [{ unit: "Neurons", done: 8, total: 8 }, { unit: "Tamil", done: 0, total: 5 }],
  scores: [{ day: "2026-12-23", score: 0.4 }, { day: "2026-12-22", score: null }],
};

test("neurons show the real numbers", () => {
  const n = buildTrainingNetwork(lab);
  const get = (id: string) => n.neurons.find((x) => x.id === id)!;
  assert.equal(get("teacher").level, 1);
  assert.equal(get("rating").level, 0);
  assert.equal(get("unit:Neurons").detail, "8 of 8 taught");
  assert.equal(get("unit:Tamil").level, 0);
  assert.equal(get("model").detail, "best score 0.400");
  assert.deepEqual(n.neurons.filter((x) => x.layer === 2).map((x) => x.label), ["2026-12-22", "2026-12-23"]);
});

test("signals travel only where data exists", () => {
  const n = buildTrainingNetwork(lab);
  for (const l of n.links) {
    assert.ok(l.from >= 0 && l.to >= 0);
    if (l.strength > 0) assert.ok(n.neurons[l.from].level > 0);
    if (n.neurons[l.to].detail === "no score") assert.equal(l.strength, 0);
  }
  assert.equal(buildTrainingNetwork({ examples: { conversation: 0, rating: 0, teacher: 0, correction: 0 }, curriculum: [], scores: [] }).links.length, 0);
});

test("the drawing contains no random values", () => {
  assert.doesNotMatch(readFileSync("src/app/admin/ai-lab/NeuralNetwork.tsx", "utf8"), /Math\.random/);
});
