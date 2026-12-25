/** A link in an email or a redirect after a form must never end on "page not found". */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { isPublicPath } from "../../src/lib/routing/public-paths";

const APP = "src/app";
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });

/** Every address of the website as a pattern: "[token]" stands for any text and "(marketing)" is not part of the address. */
const addresses = files(APP)
  .filter((file) => /\/(page\.tsx|route\.tsx?)$/.test(file))
  // The catch-all at the root is the "page not found" page itself.
  .filter((file) => !/^src\/app\/(\([^)]+\)\/|@[^/]+\/)*\[/.test(file))
  .map((file) => file.slice(APP.length).replace(/\/(page\.tsx|route\.tsx?)$/, "").replace(/\/(\([^)]+\)|@[^/]+)/g, ""))
  .map((path) => new RegExp(`^${path.replace(/\/\[\[?\.\.\.[^\]]+\]\]?/g, "(/.+)?").replace(/\[[^\]]+\]/g, "[^/]+")}/?$`));

test("every fixed address that a server route redirects to exists", () => {
  const missing: string[] = [];
  for (const file of files(APP).filter((path) => /route\.tsx?$/.test(path))) {
    const source = readFileSync(file, "utf8");
    for (const [, target] of source.matchAll(/new URL\(\s*["'](\/[^"'`]*)["']/g)) {
      const path = target.split(/[?#]/)[0];
      if (path !== "/" && !existsSync(join("public", path)) && !addresses.some((address) => address.test(path))) missing.push(`${file} -> ${target}`);
    }
  }
  assert.deepEqual(missing, []);
});

test("every fixed link in the pages, menus, notifications and emails exists", () => {
  const redirects = [...readFileSync("next.config.ts", "utf8").matchAll(/source:\s*["'](\/[^"':(]*)/g)].map((match) => match[1]);
  const missing = new Set<string>();
  for (const file of [...files("src"), ...files("emails")].filter((path) => /\.tsx?$/.test(path) && !/\.test\./.test(path))) {
    const source = readFileSync(file, "utf8");
    for (const [, target] of source.matchAll(/(?:href|action_url|actionUrl|fallbackHref|url|redirectTo)\s*[=:]\s*\{?\s*["'](\/[a-zA-Z][^"'`$]*)["']/g)) {
      const path = target.split(/[?#]/)[0];
      if (!existsSync(join("public", path)) && !addresses.some((address) => address.test(path)) && !redirects.includes(path)) missing.add(`${file} -> ${target}`);
    }
  }
  assert.deepEqual([...missing], []);
});

test("the pages behind the newsletter confirmation link open without signing in", () => {
  for (const path of ["/newsletter/confirmed", "/newsletter/confirm-error"]) assert.equal(isPublicPath(path), true, path);
});
