import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const ROOT = process.cwd();

function sha256(filePath: string): string {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

test("CLI & MCP self-hosted tarballs exist, match SHA-256 manifests, and contain zero workspace/secret files", () => {
  const cliTgz = join(ROOT, "public/downloads/logic-cli.tgz");
  const mcpTgz = join(ROOT, "public/downloads/logic-mcp.tgz");
  const cliShaFile = readFileSync(join(ROOT, "public/downloads/logic-cli.tgz.sha256"), "utf8").trim();
  const mcpShaFile = readFileSync(join(ROOT, "public/downloads/logic-mcp.tgz.sha256"), "utf8").trim();
  const manifest = JSON.parse(readFileSync(join(ROOT, "public/downloads/cli-manifest.json"), "utf8")) as {
    version: string;
    packages: {
      cli: { sha256: string; url: string };
      mcp: { sha256: string; url: string };
    };
  };

  assert.equal(sha256(cliTgz), cliShaFile.split(/\s+/)[0]);
  assert.equal(sha256(mcpTgz), mcpShaFile.split(/\s+/)[0]);
  assert.equal(manifest.packages.cli.sha256, cliShaFile.split(/\s+/)[0]);
  assert.equal(manifest.packages.mcp.sha256, mcpShaFile.split(/\s+/)[0]);

  for (const tgz of [cliTgz, mcpTgz]) {
    const entries = execFileSync("tar", ["-tzf", tgz], { encoding: "utf8" }).split(/\r?\n/).filter(Boolean);
    for (const entry of entries) {
      assert.doesNotMatch(entry, /\.env(?:\.|$)|\.pem$|\.key$|node_modules\//i);
    }
    const pkgRaw = execFileSync("tar", ["-xOf", tgz, "package/package.json"], { encoding: "utf8" });
    const pkg = JSON.parse(pkgRaw) as { dependencies?: Record<string, string>; bin?: Record<string, string> };
    assert.ok(pkg.bin && Object.keys(pkg.bin).length >= 1);
    for (const [dep, spec] of Object.entries(pkg.dependencies ?? {})) {
      assert.ok(!spec.startsWith("workspace:"), `Unexpected workspace dep ${dep}`);
      assert.ok(!dep.startsWith("@logic-intelligence/"), `Unexpected unpublished internal dep ${dep}`);
    }
  }

  const formula = readFileSync(join(ROOT, "homebrew/logic.rb"), "utf8");
  assert.match(formula, /https:\/\/www\.logicintelligencetechnologies\.in\/downloads\/logic-cli\.tgz/);
  assert.ok(formula.includes(manifest.packages.cli.sha256), "Homebrew formula sha256 must match cli-manifest.json");
});

test("Packed CLI installs into isolated prefix cleanly and runs --version, --help, and mcp serve", () => {
  const cliEntry = join(ROOT, "packages/logic-cli/dist/bin/logic.js");
  const entryMode = statSync(cliEntry).mode;
  assert.ok((entryMode & 0o111) !== 0, "dist/bin/logic.js must be executable (0755)");

  const firstLine = readFileSync(cliEntry, "utf8").split(/\r?\n/)[0];
  assert.equal(firstLine, "#!/usr/bin/env node");
  assert.ok(!readFileSync(cliEntry, "utf8").includes("\r\n"), "dist/bin/logic.js must use LF line endings");

  const tmp = mkdtempSync(join(tmpdir(), "logic-cli-install-"));
  try {
    execFileSync("npm", ["install", "--no-save", "--prefix", tmp, join(ROOT, "public/downloads/logic-cli.tgz")], {
      stdio: "pipe",
    });
    const installedBin = join(tmp, "node_modules", ".bin", process.platform === "win32" ? "logic.cmd" : "logic");
    const versionOut = execFileSync(installedBin, ["--version"], { encoding: "utf8" }).trim();
    assert.match(versionOut, /@logic-intelligence\/cli 1\.0\.0/);

    const helpOut = execFileSync(installedBin, ["--help"], { encoding: "utf8" });
    assert.match(helpOut, /Logic CLI/);
    assert.match(helpOut, /logic mcp serve/);

    const loginHelpOut = execFileSync(installedBin, ["login", "--help"], { encoding: "utf8" });
    assert.match(loginHelpOut, /Usage: logic login/);

    const mcpOut = execFileSync(installedBin, ["mcp", "serve"], {
      input: `${JSON.stringify({ jsonrpc: "2.0", id: 7, method: "initialize", params: {} })}\n`,
      encoding: "utf8",
      env: { ...process.env, HOME: tmp, LOGIC_API_KEY: "", LOGIC_OAUTH_TOKEN: "" },
    });
    const parsed = JSON.parse(mcpOut.trim()) as { jsonrpc: string; id: number; error?: { code: number } };
    assert.equal(parsed.jsonrpc, "2.0");
    assert.equal(parsed.id, 7);
    assert.equal(parsed.error?.code, -32001);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("install.sh, install.ps1, and public pages have zero broken @logic-intelligence/cli or @logic-intelligence/mcp commands", () => {
  const sh = readFileSync(join(ROOT, "public/install.sh"), "utf8");
  assert.ok(!sh.includes("\r\n"), "install.sh must use Unix LF line endings");
  assert.match(sh, /downloads\/logic-cli\.tgz/);
  assert.match(sh, /logic-cli\.tgz\.sha256/);
  assert.doesNotMatch(sh, /npm install -g @logic-intelligence\/cli|npx -y @logic-intelligence\/cli/);

  const ps1 = readFileSync(join(ROOT, "public/install.ps1"), "utf8");
  assert.match(ps1, /downloads\/logic-cli\.tgz/);
  assert.match(ps1, /Get-FileHash/);

  for (const rel of [
    "src/app/(marketing)/downloads/DownloadsClient.tsx",
    "src/app/docs/cli/page.tsx",
    "src/app/docs/quickstart/QuickstartSwitcher.tsx",
    "src/app/docs/mcp/McpConfigCopy.tsx",
    "src/app/(portal)/settings/components/preference-tabs.tsx",
    "src/app/(auth)/login/components/LoginPlans.tsx",
    "src/lib/logic/knowledge.ts",
    "src/lib/seo/llms.ts",
  ]) {
    const src = readFileSync(join(ROOT, rel), "utf8");
    assert.doesNotMatch(src, /npm install -g @logic-intelligence\/cli/, `Found dead npm install command in ${rel}`);
    assert.doesNotMatch(src, /npx (?:-y )?@logic-intelligence\/cli/, `Found dead npx CLI command in ${rel}`);
    assert.doesNotMatch(src, /npx (?:-y )?@logic-intelligence\/mcp|"-y",\s*"@logic-intelligence\/mcp"/, `Found dead MCP command in ${rel}`);
  }
});
