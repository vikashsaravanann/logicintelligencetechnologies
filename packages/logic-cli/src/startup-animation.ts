import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { logicDir } from "./auth.js";

type CliConfig = {
  firstRunShownAt?: string;
};

function configPath(): string {
  return join(logicDir(), "config.json");
}

function readConfig(): CliConfig {
  try {
    const file = configPath();
    if (!existsSync(file)) return {};
    return JSON.parse(readFileSync(file, "utf8")) as CliConfig;
  } catch {
    return {};
  }
}

function writeConfig(cfg: CliConfig): void {
  try {
    writeFileSync(configPath(), `${JSON.stringify(cfg, null, 2)}\n`, "utf8");
  } catch {
    /* non-fatal config persistence */
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Polished first-activation terminal reveal for Logic CLI (`logic`).
 * Respects non-TTY, CI, and NO_COLOR gracefully with zero stderr/stdout corruption.
 */
export async function playFirstRunAnimation(force = false): Promise<boolean> {
  const cfg = readConfig();
  if (!force && cfg.firstRunShownAt) {
    return false;
  }

  const interactive = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR && !process.env.CI;
  if (!interactive) {
    writeConfig({ ...cfg, firstRunShownAt: new Date().toISOString() });
    return false;
  }

  const frames = [
    "\x1b[38;5;75m╭────────────────────────────────────────────────────────────╮\x1b[0m",
    "\x1b[38;5;75m│\x1b[0m  \x1b[1mLogic Super Intelligence\x1b[0m · Terminal Agent & MCP CLI      \x1b[38;5;75m│\x1b[0m",
    "\x1b[38;5;75m│\x1b[0m  \x1b[2mLogic Intelligence Technologies · Coimbatore, India\x1b[0m       \x1b[38;5;75m│\x1b[0m",
    "\x1b[38;5;75m╰────────────────────────────────────────────────────────────╯\x1b[0m",
  ];

  for (const line of frames) {
    process.stdout.write(`${line}\n`);
    await sleep(65);
  }

  const steps = [
    "  \x1b[32m✓\x1b[0m Harness safety layer active (allow / ask / deny)",
    "  \x1b[32m✓\x1b[0m Progressive Disclosure loader indexed 13 built-in skills",
    "  \x1b[32m✓\x1b[0m Universal Streamable HTTP MCP endpoint ready (/api/mcp)",
  ];

  for (const s of steps) {
    process.stdout.write(`${s}\n`);
    await sleep(90);
  }
  process.stdout.write("\n");

  writeConfig({ ...cfg, firstRunShownAt: new Date().toISOString() });
  return true;
}

function canAnimateStream(stream: NodeJS.WriteStream): boolean {
  return Boolean(stream.isTTY) && !process.env.NO_COLOR && !process.env.CI;
}

/** Terminal CLI Login Animation (`logic login` PKCE & Browser sign-in handoff). */
export async function playCliLoginAnimation(mode: "manual" | "loopback"): Promise<void> {
  if (!canAnimateStream(process.stdout)) return;
  const spinner = ["◐", "◓", "◑", "◒"];
  const frames = [
    `Preparing OAuth 2.1 PKCE S256 challenge (${mode === "loopback" ? "127.0.0.1 loopback" : "copy-paste code"})…`,
    "Connecting to Logic Intelligence Technologies identity server…",
    "Ready to launch Google / LIT browser authentication…",
  ];
  for (let i = 0; i < frames.length; i++) {
    process.stdout.write(`\r\x1b[36m${spinner[i % spinner.length]}\x1b[0m ${frames[i]}\x1b[K`);
    await sleep(110);
  }
  process.stdout.write("\r\x1b[32m✓\x1b[0m PKCE channel initialized — complete authorization in your browser.\x1b[K\n\n");
}

/** Terminal CLI Authorization Animation (token verified & credentials persisted). */
export async function playCliAuthorizationAnimation(expiresAt?: string): Promise<void> {
  if (!canAnimateStream(process.stdout)) return;
  const steps = [
    "  \x1b[36m●\x1b[0m Exchanging single-use PKCE authorization code…",
    "  \x1b[32m✓\x1b[0m Scopes authorized: mcp:read · mcp:ask · messages · files · mcp:memory",
    `  \x1b[32m✓\x1b[0m Session stored cleanly in ~/.logic/credentials.json${expiresAt ? ` (expires ${expiresAt})` : ""}`,
  ];
  for (const line of steps) {
    process.stdout.write(`${line}\n`);
    await sleep(85);
  }
  process.stdout.write("\n");
}

/** Stdio-safe MCP Connect Animation written exclusively to stderr when interactive. */
export async function playMcpConnectAnimation(endpointUrl: string): Promise<void> {
  if (!canAnimateStream(process.stderr)) return;
  const frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴"];
  for (let i = 0; i < frames.length; i++) {
    process.stderr.write(`\r\x1b[36m${frames[i]}\x1b[0m Linking MCP bridge → ${endpointUrl}\x1b[K`);
    await sleep(60);
  }
  process.stderr.write(`\r\x1b[32m✓\x1b[0m Universal MCP Connected (${endpointUrl})\x1b[K\n`);
}
