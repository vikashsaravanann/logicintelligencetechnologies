import assert from "node:assert/strict";
import test from "node:test";
import { adminHints, placeCandidates, tamilToLatin } from "../../src/lib/logic/place-names";

test("Tamil script village names become English spellings", () => {
  assert.equal(tamilToLatin("கரூர்"), "karur");
  const t = tamilToLatin("பழையஜெயங்கொண்ட சோழபுரம்");
  assert.match(t, /^pazhay/);
  assert.match(t, /chozhapuram$/);
  assert.ok(placeCandidates("பழையஜெயங்கொண்ட சோழபுரம்", "", 12).some((x) => x.startsWith("P. J. Cholapuram")));
});

test("candidates include the OSM-style spelling and the district", () => {
  const q = "Where is Pazhayajeyankondacholapuram, Krishnarayapuram taluk, Karur District?";
  const c = placeCandidates("Pazhayajeyankondacholapuram", q, 12);
  assert.equal(adminHints(q).join("|"), "Karur|Krishnarayapuram");
  assert.ok(c[0].endsWith(", Karur"), c[0]);
  assert.ok(c.some((x) => /^Palaya Jayankondam Cholapuram/.test(x)), c.join(" / "));
  assert.ok(c.some((x) => x.startsWith("P. J. Cholapuram")), c.join(" / "));
  assert.ok(c.some((x) => /^Jeyankonda Cholapuram/.test(x) || /^Jayankondam Cholapuram/.test(x)), c.join(" / "));
});

test("tamil question gives candidates without Tamil script left in", () => {
  const c = placeCandidates("பழையஜெயங்கொண்ட சோழபுரம்", "பழையஜெயங்கொண்ட சோழபுரம் கரூர் மாவட்டம்", 8);
  assert.ok(c.length > 0);
  assert.ok(c.every((x) => !/[\u0B80-\u0BFF]/.test(x)), c.join(" / "));
  assert.ok(c.some((x) => x.includes("Karur")), c.join(" / "));
});
