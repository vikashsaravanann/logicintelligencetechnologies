import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { hasCompanyName, oneLineText } from "../../src/lib/brand-name";
import { COMPANY } from "../../src/config/company";

const files: string[] = [];
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const file = path.join(dir, name);
    if (statSync(file).isDirectory()) walk(file);
    // Agreements and share pictures have their own layout and are not web page text.
    else if (name.endsWith(".tsx") && !/components\/agreements|src\/lib\/|opengraph-image|twitter-image|\/og\//.test(file)) files.push(file);
  }
};
walk("src");

test("texts from data get the company name with spaces that never break", () => {
  assert.equal(oneLineText("Pay Logic Intelligence Technologies online"), "Pay Logic\u00a0Intelligence\u00a0Technologies online");
  assert.equal(oneLineText("LOGIC INTELLIGENCE TECHNOLOGIES"), "LOGIC\u00a0INTELLIGENCE\u00a0TECHNOLOGIES");
  assert.equal(oneLineText("Logic Super Intelligence"), "Logic Super Intelligence");
  const element = { type: "span" };
  assert.equal(oneLineText(element), element);
  assert.equal(COMPANY.nameOnOneLine, oneLineText(COMPANY.displayName));
  // Search data, links and documents keep the normal name.
  assert.equal(COMPANY.legalName, "Logic Intelligence Technologies");
  assert.ok(hasCompanyName(COMPANY.nameOnOneLine));
});

test("no page writes the company name so that it can break into two lines", () => {
  const wrong: string[] = [];
  for (const file of files) {
    const source = readFileSync(file, "utf8");
    if (!/Logic\s+Intelligence\s+Technologies|COMPANY\.(legalName|displayName)/i.test(source) || /ImageResponse/.test(source)) continue;
    const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const visit = (node: ts.Node) => {
      const inCode = ts.isJsxElement(node.parent ?? node) && /^(pre|code)$/.test((node.parent as ts.JsxElement).openingElement?.tagName.getText() ?? "");
      const line = () => `${file}:${tree.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
      if (ts.isJsxText(node) && !inCode && /Logic\s+Intelligence\s+Technologies/i.test(source.slice(node.pos, node.end))) wrong.push(line());
      if (ts.isJsxExpression(node) && node.expression && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent)) && /^COMPANY\.(legalName|displayName)$/.test(node.expression.getText())) wrong.push(line());
      ts.forEachChild(node, visit);
    };
    visit(tree);
  }
  assert.deepEqual(wrong, [], "Write Logic&nbsp;Intelligence&nbsp;Technologies, {COMPANY.nameOnOneLine} or oneLineText(...)");
});
