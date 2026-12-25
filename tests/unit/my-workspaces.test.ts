import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { workspacesFor } from "../../src/lib/auth/my-workspaces";
import { isProtectedPath } from "../../src/lib/routing/public-paths";

const read = (file: string) => readFileSync(file, "utf8");
const labels = (isSuperAdmin: boolean, hasActiveWorkspace: boolean) => workspacesFor({ isSuperAdmin, hasActiveWorkspace }).map((w) => w.label);

describe("the workspace button beside the profile picture", () => {
  it("gives every signed-in account its own workspace", () => {
    assert.deepEqual(labels(false, false), ["Client Workspace"]);
    assert.deepEqual(labels(false, true), ["Staff Workspace", "Client Workspace"]);
    assert.deepEqual(labels(true, false), ["Admin Dashboard"]);
    assert.deepEqual(labels(true, true), ["Admin Dashboard", "Staff Workspace"]);
  });

  it("leads to pages that exist and that need a sign-in", () => {
    for (const { href } of [...workspacesFor({ isSuperAdmin: true, hasActiveWorkspace: true }), ...workspacesFor({ isSuperAdmin: false, hasActiveWorkspace: false })]) {
      assert.ok(existsSync(`src/app${href}/page.tsx`), href);
      assert.ok(isProtectedPath(href), href);
    }
  });

  it("is shown on every screen width, in the phone menu and in the profile menu", () => {
    const header = read("src/components/layout/navbar.tsx");
    const button = header.slice(header.indexOf("Every signed-in account sees its own workspace"), header.indexOf("<AuthNavControl />"));
    assert.match(button, /href=\{mainWorkspace\.href\}/);
    assert.doesNotMatch(button, /className="[^"]*(?<!-)\bhidden\b/);
    assert.match(header, /workspaces\.map\(/);
    assert.match(read("src/components/layout/auth-nav-control.tsx"), /workspaces\.map\(/);
  });

  it("asks the server once for a page view and does not take a failed answer for a real one", () => {
    const account = read("src/lib/auth/use-account.ts");
    assert.equal(account.match(/fetch\(/g)?.length, 1);
    assert.match(account, /KEEP_MS/);
    assert.match(read("src/app/api/me/staff-workspace/route.ts"), /status: 503/);
    for (const file of ["src/components/layout/navbar.tsx", "src/components/layout/auth-nav-control.tsx"]) assert.doesNotMatch(read(file), /staff-workspace/);
  });
});

describe("the client workspace", () => {
  it("opens the settings and leads back from them", () => {
    assert.match(read("src/app/client/components/ClientPortalShell.tsx"), /label: "Settings", href: "\/settings"/);
    const shell = read("src/components/portal-shell/PortalFullScreenShell.tsx");
    assert.match(shell, /if \(href === "\/settings"\) rememberSettingsReturn\(\)/);
    assert.equal(shell.match(/openItem\(item\.href\)/g)?.length, 2, "in the side menu and in the phone menu");
  });

  it("shows the milestone journey before and after a project was opened", () => {
    const dashboard = read("src/app/client/dashboard/page.tsx");
    assert.equal(dashboard.match(/id="milestones"/g)?.length, 2);
    assert.match(dashboard, /listClientEngagements\(portal\.user\)/);
    assert.match(read("src/lib/client-portal/documents.ts"), /known \?\? \(await listClientEngagements\(user\)\)/);
  });

  it("never shows a failed read as an empty list", () => {
    for (const file of ["actions", "notifications"]) assert.match(read(`src/app/client/${file}/page.tsx`), /could not be loaded/);
    assert.match(read("src/app/client/meetings/page.tsx"), /must\(supabaseAdmin/);
    assert.ok(existsSync("src/app/client/error.tsx"));
    assert.doesNotMatch(read("src/lib/client-portal/v4-actions.ts"), /if \(error \|\| !rows\) return \[\]/);
  });

  it("opens a conversation with the first message, not with a visit", () => {
    const messages = read("src/lib/client-portal/messages.ts");
    const list = messages.slice(messages.indexOf("export async function listClientMessages"), messages.indexOf("export async function postClientMessage"));
    assert.match(list, /findThread\(/);
    assert.doesNotMatch(list, /getOrCreateThread|insert\(/);
  });
});

describe("a project and the workspace of its client", () => {
  it("lead to each other, and never into the admin area", () => {
    const shell = read("src/app/engagement/[engagementRef]/components/EngagementPortalShell.tsx");
    assert.match(shell, /isSuperAdmin \? \[\] : \[\{ label: "Client Workspace"/);
    assert.match(read("src/app/engagement/page.tsx"), /redirect\('\/client\/projects'\)/);
    assert.doesNotMatch(read("src/app/client/actions/page.tsx"), /href="\/engagement"/);
  });

  it("is not created without its steps", () => {
    const create = read("src/lib/engagements/db.ts");
    const failed = create.slice(create.indexOf("if (stagesError)"), create.indexOf("// Seed standard document master links"));
    assert.match(failed, /delete\(\)\.eq\('id', createdEngagement\.id\)/);
    assert.match(failed, /success: false/);
  });
});

describe("what search engines read", () => {
  it("is the slogan and the founding date of the company", () => {
    const { COMPANY } = require("../../src/config/company") as typeof import("../../src/config/company");
    assert.equal(COMPANY.tagline, "Where logic meets human ingenuity.");
    assert.match(read("src/features/home/components/reference-hero.tsx"), /Where logic meets<br \/><em>human ingenuity\.<\/em>/);
    assert.match(read("src/lib/seo/schema.ts"), /slogan: COMPANY\.tagline/);
    assert.match(read("src/lib/seo/schema.ts"), /foundingDate: COMPANY\.foundedOn/);
    assert.equal(COMPANY.foundedOn, "2026-05-07");
  });
});
