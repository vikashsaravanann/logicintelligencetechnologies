import { test } from "node:test";
import assert from "node:assert/strict";
import { createThemeOwners } from "../../src/features/logic-ai/theme-owners";

test("the page follows the most recent open owner, then falls back to the site theme", () => {
  const owners = createThemeOwners();
  assert.equal(owners.current("light"), "light");
  const logic = owners.add("dark");
  assert.equal(owners.current("light"), "dark");
  const settings = owners.add("dark");
  owners.remove(logic); // Logic app closes first (client navigation)
  assert.equal(owners.current("light"), "dark");
  owners.remove(settings); // then the Settings modal
  assert.equal(owners.current("light"), "light", "must not stay stuck in dark");
});

test("updating an owner changes the page only while it is the newest", () => {
  const owners = createThemeOwners();
  const a = owners.add("dark");
  const b = owners.add("light");
  owners.update(a, "light");
  assert.equal(owners.current("dark"), "light");
  owners.update(b, "dark");
  assert.equal(owners.current("light"), "dark");
  owners.remove(b);
  owners.remove(a);
  assert.equal(owners.current("dark"), "dark");
});
