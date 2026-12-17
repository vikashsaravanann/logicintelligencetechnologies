#!/usr/bin/env node
/**
 * Builds @logic-intelligence/cli and @logic-intelligence/mcp, normalizes entrypoints
 * (LF endings + 0755 executable permissions), packs zero-dependency tarballs into
 * public/downloads/, verifies archive integrity, and writes SHA-256 + manifest JSON.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = process.cwd();
const OUT_DIR = join(ROOT, "public", "downloads");
const TSC_BIN = join(ROOT, "node_modules", ".bin", process.platform === "win32" ? "tsc.cmd" : "tsc");
const SITE_ORIGIN = "https://www.logicintelligencetechnologies.in";

function normalizeExecutable(filePath) {
  let content = readFileSync(filePath, "utf8").replace(/\r\n/g, "\n");
  if (!content.startsWith("#!/usr/bin/env node\n")) {
    content = `#!/usr/bin/env node\n${content.replace(/^#!.*\n/, "")}`;
  }
  writeFileSync(filePath, content, "utf8");
  chmodSync(filePath, 0o755);
}

function sha256File(filePath) {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

function buildAndPack(opts) {
  const pkgDir = join(ROOT, "packages", opts.dir);
  const pkgJson = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));

  // Check zero external/unpublished dependencies cleanly
  for (const field of ["dependencies", "optionalDependencies", "peerDependencies"]) {
    const deps = pkgJson[field] || {};
    for (const [depName, spec] of Object.entries(deps)) {
      if (String(spec).startsWith("workspace:") || depName.startsWith("@logic-intelligence/")) {
        throw new Error(`${pkgJson.name} references unpublished/workspace dependency "${depName}": "${spec}"`);
      }
    }
  }

  // Compile TypeScript using root workspace tsc cleanly
  execFileSync(TSC_BIN, ["-p", join(pkgDir, "tsconfig.json")], {
    cwd: pkgDir,
    stdio: "inherit",
  });

  const entryAbs = join(pkgDir, opts.entryRelative);
  normalizeExecutable(entryAbs);

  mkdirSync(OUT_DIR, { recursive: true });
  const stageDir = join(OUT_DIR, `.stage-${opts.outBase}`);
  rmSync(stageDir, { recursive: true, force: true });
  mkdirSync(stageDir, { recursive: true });

  const packedRaw = execFileSync("npm", ["pack", "--json", "--pack-destination", stageDir], {
    cwd: pkgDir,
    encoding: "utf8",
  });
  const packedMeta = JSON.parse(packedRaw);
  const packedName = packedMeta?.[0]?.filename;
  if (!packedName) {
    throw new Error(`npm pack did not report filename for ${pkgJson.name}`);
  }

  const stagedTgz = join(stageDir, packedName);
  const finalTgz = join(OUT_DIR, `${opts.outBase}.tgz`);
  rmSync(finalTgz, { force: true });
  renameSync(stagedTgz, finalTgz);
  rmSync(stageDir, { recursive: true, force: true });

  // Verify tarball contents via tar -tzf
  const entries = execFileSync("tar", ["-tzf", finalTgz], { encoding: "utf8" })
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (!entries.includes(`package/${opts.entryRelative.replace(/^\.\//, "")}`)) {
    throw new Error(`Packed tarball ${finalTgz} is missing entrypoint package/${opts.entryRelative}`);
  }
  for (const entry of entries) {
    if (/\.env(?:\.|$)/i.test(entry) || /\.pem$|\.key$|node_modules\//i.test(entry)) {
      throw new Error(`Unsafe or unexpected file packed inside ${finalTgz}: ${entry}`);
    }
  }

  const digest = sha256File(finalTgz);
  writeFileSync(join(OUT_DIR, `${opts.outBase}.tgz.sha256`), `${digest}  ${opts.outBase}.tgz\n`, "utf8");

  return {
    name: pkgJson.name,
    version: pkgJson.version,
    tarball: `${opts.outBase}.tgz`,
    url: `${SITE_ORIGIN}/downloads/${opts.outBase}.tgz`,
    sha256: digest,
    files: entries.length,
    minNodeVersion: pkgJson.engines?.node || ">=20",
  };
}

function main() {
  if (!existsSync(TSC_BIN)) {
    throw new Error(`TypeScript binary not found at ${resolve(TSC_BIN)}. Run npm ci first.`);
  }

  const cli = buildAndPack({
    dir: "logic-cli",
    entryRelative: "dist/bin/logic.js",
    outBase: "logic-cli",
  });
  const mcp = buildAndPack({
    dir: "logic-mcp",
    entryRelative: "dist/index.js",
    outBase: "logic-mcp",
  });

  const manifest = {
    version: cli.version,
    minNodeVersion: cli.minNodeVersion,
    updatedAt: new Date().toISOString(),
    packages: {
      cli,
      mcp,
    },
  };
  writeFileSync(join(OUT_DIR, "cli-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  // Keep Homebrew formula sha256 & version cleanly in sync when formula exists
  const formulaPath = join(ROOT, "homebrew", "logic.rb");
  if (existsSync(formulaPath)) {
    const updatedFormula = [
      "class Logic < Formula",
      '  desc "Official CLI and local MCP bridge for Logic Super Intelligence (Logic Intelligence Technologies)"',
      '  homepage "https://www.logicintelligencetechnologies.in/downloads"',
      `  url "${cli.url}"`,
      `  version "${cli.version}"`,
      `  sha256 "${cli.sha256}"`,
      '  license "MIT"',
      "",
      '  depends_on "node"',
      "",
      "  def install",
      '    system "npm", "install", *std_npm_args, "."',
      '    bin.install_symlink Dir["#{libexec}/bin/*"]',
      "  end",
      "",
      "  test do",
      '    assert_match "Logic CLI", shell_output("#{bin}/logic --help")',
      "  end",
      "end",
      "",
    ].join("\n");
    writeFileSync(formulaPath, updatedFormula, "utf8");
  }

  console.log(`Packed ${cli.tarball} (v${cli.version}, ${cli.files} files, sha256=${cli.sha256})`);
  console.log(`Packed ${mcp.tarball} (v${mcp.version}, ${mcp.files} files, sha256=${mcp.sha256})`);
}

main();
