import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// The admin URL inspector must sample real pages for all four sites.
const src = readFileSync("src/app/admin/seo/url-inspection/page.tsx", "utf8");

test("URL inspection samples cover all four sites", () => {
  for (const code of ["LIT-CORP", "LIT-HC", "LIT-LV", "LIT-GL"]) assert.match(src, new RegExp(`"${code}": \\[`));
});

test("Logic Voice and Groundline are sampled on the main site, where their canonical pages live", () => {
  assert.doesNotMatch(src, /https:\/\/logicvoice\.logicintelligencetechnologies\.in\//);
  assert.match(src, /www\.logicintelligencetechnologies\.in\/groundline/);
  // Pages that returned 404 when checked on 23 Dec 2026 must not come back.
  for (const dead of ["/features\"", "/compliance\"", "/abdm\"", "/platform\",\n    \"https://logicvoice", "/agents\"", "/demo\""]) {
    assert.ok(!src.includes(`healthcare.logicintelligencetechnologies.in${dead}`) && !src.includes(`logicvoice.logicintelligencetechnologies.in${dead}`), dead);
  }
});
