#!/usr/bin/env node
/**
 * Weekly copy of the company database on this Mac. The free database plan has no backups of its own.
 *
 *   node scripts/backup-database.mjs          makes a copy when the last one is at least a week old
 *   node scripts/backup-database.mjs --now    makes a copy in any case
 *
 * It only reads the database. The copies hold private data: they stay in a folder that only this user can open, outside
 * of the project, and are never committed. The newest four are kept, because account deletion promises 30 days.
 */
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const TARGET = process.env.LIT_BACKUP_DIR || join(homedir(), "LIT-Database-Backups");
const KEEP = 4;
const EVERY_DAYS = 6.5; // The computer may be off at the usual hour; the job asks every day and works once a week.
const PAGE = 1000;
const DONE = "backup-report.json";

const root = resolve(fileURLToPath(import.meta.url), "../..");
const settings = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8")
    .split("\n")
    .map((line) => /^([A-Z0-9_]+)=(.*)$/.exec(line))
    .filter(Boolean)
    .map((match) => [match[1], match[2].trim().replace(/^["']|["']$/g, "")]),
);
const base = settings.NEXT_PUBLIC_SUPABASE_URL;
const key = settings.SUPABASE_SERVICE_ROLE_KEY;
if (!base || !key) throw new Error("The database address or key is missing in .env.local.");
const headers = { apikey: key, authorization: `Bearer ${key}` };

async function read(path, extra = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(`${base}${path}`, { headers: { ...headers, ...extra }, signal: AbortSignal.timeout(60_000) });
      if (res.ok || res.status === 416) return res;
      throw new Error(`${path.split("?")[0]} answered with ${res.status}`);
    } catch (error) {
      if (attempt === 4) throw error;
      await new Promise((done) => setTimeout(done, attempt * 5_000));
    }
  }
}

/** Finished copies, oldest first. Folders that this script did not finish itself are never touched. */
const copies = () => (existsSync(TARGET) ? readdirSync(TARGET).filter((name) => /^\d{4}-\d{2}-\d{2}$/.test(name) && existsSync(join(TARGET, name, DONE))).sort() : []);

async function tableRows(table, order) {
  const rows = [];
  let total = null;
  while (total === null || rows.length < total) {
    const res = await read(`/rest/v1/${table}?select=*&order=${order}&limit=${PAGE}&offset=${rows.length}`, { prefer: "count=exact" });
    total = Number(res.headers.get("content-range")?.split("/")[1] ?? 0);
    const page = res.status === 416 ? [] : await res.json();
    if (!page.length) break;
    rows.push(...page);
  }
  if (rows.length < total) throw new Error(`${table}: only ${rows.length} of ${total} rows were read`);
  return rows;
}

async function main() {
  const last = copies().at(-1);
  if (last && !process.argv.includes("--now")) {
    const made = new Date(JSON.parse(readFileSync(join(TARGET, last, DONE), "utf8")).made).getTime();
    if (Date.now() - made < EVERY_DAYS * 86_400_000) return console.log(`The last copy is from ${last}. The next one follows after a week.`);
  }

  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  mkdirSync(TARGET, { recursive: true, mode: 0o700 });
  chmodSync(TARGET, 0o700);
  const draft = join(TARGET, `${day}.unfinished`);
  rmSync(draft, { recursive: true, force: true });
  mkdirSync(draft, { mode: 0o700 });
  const save = (name, value) => writeFileSync(join(draft, name), JSON.stringify(value), { mode: 0o600 });

  // "definitions" also lists views; only real tables have a primary key.
  const { definitions } = await (await read("/rest/v1/")).json();
  const counts = {};
  for (const [table, { properties = {} }] of Object.entries(definitions)) {
    const keys = Object.entries(properties).filter(([, column]) => column.description?.includes("<pk/>")).map(([name]) => name);
    if (!keys.length) continue;
    const rows = await tableRows(table, keys.join(","));
    counts[table] = rows.length;
    if (rows.length) save(`${table}.json`, rows);
  }

  const accounts = [];
  for (let page = 1; ; page++) {
    const { users } = await (await read(`/auth/v1/admin/users?page=${page}&per_page=${PAGE}`)).json();
    accounts.push(...users);
    if (users.length < PAGE) break;
  }
  counts["sign-in accounts"] = accounts.length;
  save("sign-in accounts.json", accounts);

  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  if (!counts.profiles) throw new Error("The profiles table was empty or missing; the copy is not used.");
  save(DONE, { made: new Date().toISOString(), tables: Object.keys(counts).length, rows: total, counts });
  const finished = join(TARGET, day);
  rmSync(finished, { recursive: true, force: true });
  renameSync(draft, finished);

  for (const old of copies().slice(0, -KEEP)) rmSync(join(TARGET, old), { recursive: true, force: true });
  console.log(`${new Date().toISOString()} ${total} rows from ${Object.keys(counts).length} tables saved in ${finished}. Copies kept: ${copies().join(", ")}`);
}

main().catch((error) => {
  console.error(new Date().toISOString(), "Backup failed:", error instanceof Error ? error.message : error);
  if (process.platform === "darwin") {
    execFile("osascript", ["-e", 'display notification "The weekly copy of the company database could not be made. It is tried again tomorrow." with title "LIT database backup"'], () => process.exit(1));
  } else process.exit(1);
});
