/** Turns the real training numbers into the network drawn on the AI Lab page. Nothing here is random or invented. */
export type NetworkInput = Readonly<{
  examples: Readonly<{ conversation: number; rating: number; teacher: number; correction: number }>;
  curriculum: ReadonlyArray<Readonly<{ unit: string; done: number; total: number }>>;
  scores: ReadonlyArray<Readonly<{ day: string; score: number | null }>>;
}>;

/** level 0 = nothing yet (the neuron stays dark), 1 = full. */
export type NetNeuron = Readonly<{ id: string; layer: number; label: string; detail: string; level: number }>;
export type NetLink = Readonly<{ from: number; to: number; strength: number }>;
export type Network = Readonly<{ layers: ReadonlyArray<string>; neurons: ReadonlyArray<NetNeuron>; links: ReadonlyArray<NetLink> }>;

const clamp = (n: number) => Math.min(1, Math.max(0, n));

export function buildTrainingNetwork(lab: NetworkInput): Network {
  const most = Math.max(1, ...Object.values(lab.examples));
  const sources = ([["conversation", "Chats"], ["teacher", "Teacher answers"], ["rating", "Ratings"], ["correction", "Corrections"]] as const).map(([key, label]) => {
    const n = lab.examples[key];
    // Square root, so that a small source is still visible beside a large one.
    return { id: key, layer: 0, label, detail: `${n.toLocaleString("en-IN")} examples`, level: n > 0 ? Math.sqrt(n / most) : 0 };
  });
  const units = lab.curriculum.map((u) => ({ id: `unit:${u.unit}`, layer: 1, label: u.unit, detail: `${u.done} of ${u.total} taught`, level: u.total ? clamp(u.done / u.total) : 0 }));
  const newest = [...lab.scores].sort((a, b) => a.day.localeCompare(b.day)).slice(-6);
  const runs = newest.map((s) => ({ id: `run:${s.day}`, layer: 2, label: s.day, detail: s.score === null ? "no score" : `score ${s.score.toFixed(3)}`, level: s.score === null ? 0 : clamp(s.score) }));
  const best = lab.scores.reduce<number | null>((m, s) => (s.score !== null && (m === null || s.score > m) ? s.score : m), null);
  const model = { id: "model", layer: 3, label: "Logic model", detail: best === null ? "no score yet" : `best score ${best.toFixed(3)}`, level: best === null ? 0 : clamp(best) };

  const neurons: NetNeuron[] = [...sources, ...units, ...runs, model];
  const at = (id: string) => neurons.findIndex((n) => n.id === id);
  const links: NetLink[] = [];
  const link = (from: string, to: string, strength: number) => links.push({ from: at(from), to: at(to), strength });
  const src = (id: string) => sources.find((s) => s.id === id)!.level;
  for (const u of units) link("teacher", u.id, Math.min(src("teacher"), u.level));
  for (const r of runs) {
    const ran = r.detail !== "no score";
    for (const u of units) link(u.id, r.id, ran ? u.level : 0);
    for (const s of ["conversation", "rating", "correction"]) link(s, r.id, ran ? src(s) : 0);
    link(r.id, "model", r.level);
  }
  return { layers: ["Training examples", "Skills taught", "Training runs", "Model"], neurons, links };
}
