import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

/** Runs the real send code in test mode, with no database and no mail server in reach. */
test("compose refuses what is wrong and never claims that a test-mode email was sent", () => {
  // "server-only" refuses every import outside Next, so this script replaces it with nothing.
  const script = `
    const only = require.resolve("server-only");
    require.cache[only] = { id: only, filename: only, loaded: true, exports: {} };
    require("tsx/cjs");
    const { deliverCompose, renderComposePreview } = require("./src/lib/email/compose-send.ts");
    (async () => {
    const actor = { userId: "u1", email: "admin@invented.in", ip: "test" };
    const base = { action: "send", from: "vikash", to: ["ravi@invented.in"], cc: [], bcc: ["meena@invented.in"], subject: "Plan", html: "<p>Hi</p><script>alert(1)</script>", design: "two", signature: true, draftId: "draft-0001", attempt: 0 };
    const pdf = new File(["not a pdf"], "a.pdf");
    console.log(JSON.stringify({
      sent: await deliverCompose(base, [], actor),
      empty: await deliverCompose({ ...base, html: "<p><br></p>" }, [], actor),
      nobody: await deliverCompose({ ...base, to: [] }, [], actor),
      fake: await deliverCompose(base, [pdf], actor),
      later: await deliverCompose({ ...base, action: "later", sendAt: new Date(Date.now() + 3600000).toISOString() }, [], actor),
      preview: await renderComposePreview(base),
    }));
    })();
  `;
  const run = spawnSync(process.execPath, ["--import", "tsx", "-e", script], {
    cwd: process.cwd(),
    encoding: "utf8",
    timeout: 60_000,
    env: { PATH: process.env.PATH, NODE_ENV: "test", EMAIL_DRY_RUN: "true", NEXT_PUBLIC_SUPABASE_URL: "https://placeholder.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "placeholder", SUPABASE_SERVICE_ROLE_KEY: "placeholder" },
  });
  assert.equal(run.status, 0, run.stderr);
  const out = JSON.parse(run.stdout.trim().split("\n").at(-1)!);
  assert.match(out.sent.message, /Test mode/);
  assert.equal(out.sent.done, false);
  assert.equal(out.empty.message, "Write your message.");
  assert.match(out.nobody.message, /To/);
  assert.match(out.fake.message, /PDF/);
  assert.equal(out.later.ok, false);
  assert.match(out.preview, /data-look="two"/);
  assert.match(out.preview, /Vikash Saravanan/);
  assert.doesNotMatch(out.preview, /<script|alert\(1\)/);
});
