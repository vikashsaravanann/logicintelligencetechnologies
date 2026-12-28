import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MobileMenuGroups, groupIdOfPath } from "../../src/components/layout/mobile-menu-groups.tsx";
import { MORE_NAV_GROUPS } from "../../src/config/navigation.ts";

const render = (openId: string | null) =>
  renderToStaticMarkup(
    React.createElement(MobileMenuGroups, { groups: MORE_NAV_GROUPS, openId, onToggle: () => {}, pathname: "/" }),
  );

const panel = (html: string, id: string) => {
  const match = html.match(new RegExp(`<div id="mobile-menu-group-${id}-pages"[^>]*>`));
  assert.ok(match, `no panel for ${id}`);
  return match[0];
};

test("the phone menu starts with every group closed: rows only, links kept but not reachable", () => {
  const html = render(null);
  assert.equal(html.match(/aria-expanded="false"/g)?.length, MORE_NAV_GROUPS.length);
  assert.ok(!html.includes('aria-expanded="true"'));
  for (const group of MORE_NAV_GROUPS) {
    const tag = panel(html, group.id);
    assert.match(tag, /role="region"/);
    assert.match(tag, /aria-labelledby="mobile-menu-group-/);
    assert.match(tag, /\sinert=""/);
    assert.match(tag, /visibility:hidden/);
    assert.ok(html.includes(`aria-controls="mobile-menu-group-${group.id}-pages"`));
    for (const item of group.items) assert.ok(html.includes(`href="${item.href}"`), `link missing: ${item.href}`);
  }
});

test("only the chosen group is open", () => {
  const html = render("legal");
  assert.equal(html.match(/aria-expanded="true"/g)?.length, 1);
  assert.doesNotMatch(panel(html, "legal"), /inert/);
  assert.match(panel(html, "company"), /inert/);
});

test("the group of the present page is found", () => {
  assert.equal(groupIdOfPath(MORE_NAV_GROUPS, "/privacy"), "legal");
  assert.equal(groupIdOfPath(MORE_NAV_GROUPS, "/about/founder"), "company");
  assert.equal(groupIdOfPath(MORE_NAV_GROUPS, "/services/website-repair/casino-links"), "services");
  assert.equal(groupIdOfPath(MORE_NAV_GROUPS, "/blog/some-article"), "insights");
  assert.equal(groupIdOfPath(MORE_NAV_GROUPS, "/"), null);
});
