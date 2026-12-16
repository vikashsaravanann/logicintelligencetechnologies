// Stub server-only for standalone Node.js test runner
require.cache[require.resolve("server-only")] = {
  id: require.resolve("server-only"),
  filename: require.resolve("server-only"),
  loaded: true,
  exports: {},
} as unknown as NodeModule;

import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const ROOT = process.cwd();

const { apiKeyLimit, VALID_KEY_SCOPES } = require("../../src/lib/logic/api-keys") as typeof import("../../src/lib/logic/api-keys");
const { pkceChallengeS256, unauthorizedMcpHeaders, MCP_SCOPES } = require("../../src/lib/mcp/auth") as typeof import("../../src/lib/mcp/auth");
const { BETA_CONFIRM_TEXT } = require("../../src/components/shared/BetaRequestModal") as typeof import("../../src/components/shared/BetaRequestModal");
const { LogicClient } = require("../../packages/sdk-ts/dist/index.js") as typeof import("../../packages/sdk-ts/dist/index.js");

test("API key plan limits and scopes follow approved developer ecosystem tiers", () => {
  assert.equal(apiKeyLimit("included"), 2);
  assert.equal(apiKeyLimit("plus"), 2);
  assert.equal(apiKeyLimit("pro"), 10);
  assert.equal(apiKeyLimit("max"), 25);
  assert.equal(apiKeyLimit("enterprise"), 25);
  assert.ok(VALID_KEY_SCOPES.includes("messages"));
  assert.ok(VALID_KEY_SCOPES.includes("mcp:ask"));
  assert.ok(MCP_SCOPES.includes("mcp:read"));
});

test("OAuth 2.1 PKCE S256 challenge and MCP 401 discovery headers conform to RFC 9728", () => {
  // RFC 7636 Appendix B test vector
  const challenge = pkceChallengeS256("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk");
  assert.equal(challenge, "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");

  const headers = unauthorizedMcpHeaders();
  assert.match(headers["WWW-Authenticate"], /resource_metadata="https:\/\/.*\/\.well-known\/oauth-protected-resource"/);
});

test("Beta copy invariant removes 'Coming soon' and preserves exact confirmation message", () => {
  assert.equal(BETA_CONFIRM_TEXT, "You have been requested for beta. Our team will contact you shortly");
  const files = [
    "src/config/plugins.ts",
    "src/app/(portal)/settings/components/plugins-tab.tsx",
    "src/config/logic-capabilities.ts",
    "src/app/(marketing)/downloads/DownloadsClient.tsx",
    "src/app/(marketing)/docs/api/page.tsx",
  ];
  for (const rel of files) {
    const src = readFileSync(join(ROOT, rel), "utf8");
    assert.doesNotMatch(src, /coming soon/i, `Found deprecated "Coming soon" in ${rel}`);
  }
});

test("API docs contain truthful verifiable claims without fabricated infrastructure specs", () => {
  const apiDocs = readFileSync(join(ROOT, "src/app/(marketing)/docs/api/page.tsx"), "utf8");
  assert.doesNotMatch(apiDocs, /Sub-50ms Roundtrip SLA|dedicated GPU clusters|AWS DirectConnect|GCP Cloud Interconnect/i);
  assert.match(apiDocs, /\/api\/v1\/messages/);
  assert.match(apiDocs, /BetaTriggerButton/);
});

test("Logic CLI harness rules, 13 starter skills, and slash commands operate cleanly", async () => {
  const { evaluateCommandPermission, runBoundedAttempts } = await import("../../packages/logic-cli/dist/permissions.js");
  const { discoverSkills, loadSkillBody } = await import("../../packages/logic-cli/dist/skills.js");
  const { createInitialSession, runSlashCommand, SLASH_COMMAND_LIST } = await import("../../packages/logic-cli/dist/commands.js");

  assert.equal(evaluateCommandPermission("rm -rf /").decision, "deny");
  assert.equal(evaluateCommandPermission("cat ~/.ssh/id_rsa").decision, "deny");
  assert.equal(evaluateCommandPermission("git push --force").decision, "ask");
  assert.equal(evaluateCommandPermission("npm run typecheck").decision, "allow");
  assert.equal(evaluateCommandPermission("npm run typecheck", "plan").decision, "ask");

  let attempts = 0;
  const bounded = await runBoundedAttempts(async (n) => {
    attempts = n;
    throw new Error("fail");
  }, 5);
  assert.equal(bounded.ok, false);
  assert.equal(attempts, 3);

  const skills = discoverSkills(ROOT);
  assert.ok(skills.length >= 13, `Expected at least 13 starter skills, got ${skills.length}`);
  const rlsSkill = skills.find((s: { slug: string }) => s.slug === "supabase-rls-security");
  assert.ok(rlsSkill, "supabase-rls-security skill missing");
  const body = loadSkillBody(rlsSkill!.path);
  assert.match(body, /ENABLE ROW LEVEL SECURITY/i);

  assert.ok(SLASH_COMMAND_LIST.length >= 35);
  const sess = createInitialSession();
  const m = await runSlashCommand("/model cadence", sess, ROOT);
  assert.equal(m.handled, true);
  assert.equal(sess.model, "logic-cadence-0.1");

  const sCmd = await runSlashCommand("/skills load supabase-rls-security", sess, ROOT);
  assert.equal(sCmd.handled, true);
  assert.ok(sess.activeSkillPrompt && sess.activeSkillPrompt.includes("ROW LEVEL SECURITY"));
});

test("packages/logic-mcp emits strict single-line JSON-RPC on stdout without banner pollution", () => {
  const payload = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }) + "\n";
  const stdout = execFileSync(process.execPath, [join(ROOT, "packages/logic-mcp/dist/index.js")], {
    input: payload,
    encoding: "utf8",
    env: { ...process.env, LOGIC_API_KEY: "", LOGIC_OAUTH_TOKEN: "", HOME: "/tmp/logic-mcp-empty-home" },
  });
  const lines = stdout.trim().split(/\r?\n/);
  assert.equal(lines.length, 1);
  const parsed = JSON.parse(lines[0]) as { jsonrpc: string; id: number; error: { code: number } };
  assert.equal(parsed.jsonrpc, "2.0");
  assert.equal(parsed.id, 1);
  assert.equal(parsed.error.code, -32001);
});

test("@logic-intelligence/sdk instantiates cleanly", () => {
  const client = new LogicClient({ apiKey: "lit_sk_test_0000" });
  assert.equal(typeof client.messages.create, "function");
  assert.equal(typeof client.messages.countTokens, "function");
  assert.equal(typeof client.models.list, "function");
  assert.equal(typeof client.files.list, "function");
  assert.equal(typeof client.sessions.list, "function");
});

test("Refined /login header, videos, purple plan buttons, FAQs, /docs Groundline, /downloads, and /console satisfy all invariants", () => {
  const loginPage = readFileSync(join(ROOT, "src/app/(auth)/login/page.tsx"), "utf8");
  assert.doesNotMatch(loginPage, /Smartphone/);
  assert.match(loginPage, /aspect-\[9\/16\]/);
  assert.match(loginPage, /Beta/);
  assert.match(loginPage, /Pushing what&apos;s next|Pushing what's next/);
  assert.match(loginPage, /Engineered by/);

  const showcase = readFileSync(join(ROOT, "src/app/(auth)/login/components/LoginShowcase.tsx"), "utf8");
  assert.match(showcase, /\/videos\/landscape\/lit-rebrand-720\.mp4/);
  assert.match(showcase, /\/videos\/landscape\/brand-720\.mp4/);
  assert.match(showcase, /\/videos\/landscape\/scale-720\.mp4/);
  assert.match(showcase, /aspect-video/);

  const plans = readFileSync(join(ROOT, "src/app/(auth)/login/components/LoginPlans.tsx"), "utf8");
  assert.match(plans, /#6D4AFF/);
  assert.doesNotMatch(plans, /10th\/12th|exam papers/i);

  const docsLayout = readFileSync(join(ROOT, "src/app/(marketing)/docs/layout.tsx"), "utf8");
  assert.match(docsLayout, /gl-root/);
  assert.match(docsLayout, /app-canvas/);

  const docsShell = readFileSync(join(ROOT, "src/app/(marketing)/docs/components/DocsShell.tsx"), "utf8");
  assert.match(docsShell, /minmax\(0,1fr\)/);
  assert.match(docsShell, /min-w-0/);

  const consoleLanding = readFileSync(join(ROOT, "src/app/console/ConsoleLanding.tsx"), "utf8");
  assert.match(consoleLanding, /Build on the Logic Platform/);
  assert.doesNotMatch(consoleLanding, /PagerDuty|Rakuten|StubHub|Notion|Shopify/);

  const downloadsClient = readFileSync(join(ROOT, "src/app/(marketing)/downloads/DownloadsClient.tsx"), "utf8");
  assert.match(downloadsClient, /Download Logic Super Intelligence/);
  assert.match(downloadsClient, /\/api\/downloads\/desktop/);
});
