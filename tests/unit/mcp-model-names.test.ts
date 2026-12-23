import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("logic_ask describes all five Logic models it accepts", () => {
  const src = readFileSync("src/lib/mcp/server.ts", "utf8");
  const start = src.indexOf('"logic_ask"');
  const block = src.slice(start, src.indexOf("inputSchema", start));
  for (const name of ["Logic Swift 1.0", "Logic Core 1.0", "Logic Prism 1.0", "Logic Forge 1.0", "Logic Apex 1.0"]) {
    assert.ok(block.includes(name), `description is missing ${name}`);
  }
});
