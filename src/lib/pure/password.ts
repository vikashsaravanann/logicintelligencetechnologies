/** A temporary password from the browser's secure random source: 16 characters, every character class present. */
const CLASSES = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnopqrstuvwxyz", "23456789", "!@#$%^&*()_+"] as const;

/** A whole number from 0 to max - 1 without the small bias of a plain remainder. */
function below(max: number): number {
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const box = new Uint32Array(1);
  do crypto.getRandomValues(box);
  while (box[0] >= limit);
  return box[0] % max;
}

export function generatePassword(length = 16): string {
  const all = CLASSES.join("");
  const out = CLASSES.map((set) => set[below(set.length)]);
  while (out.length < length) out.push(all[below(all.length)]);
  for (let i = out.length - 1; i > 0; i--) {
    const j = below(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.join("");
}
