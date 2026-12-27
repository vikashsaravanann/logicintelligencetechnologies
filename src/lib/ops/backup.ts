import "server-only";
import { gzipSync } from "node:zlib";
import { saveBackup } from "@/lib/google/drive";
import { indiaToday } from "@/lib/leads-sheet/logic";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Tables with keys and codes stay out of the copy: they are worthless in a backup and dangerous in a file. */
const SKIP = /^(google_connections|user_provider_keys|email_verification_codes|user_push_tokens|user_public_keys|cli_|oauth_|mcp_oauth)/;
const PAGE = 1000;

/** The names of all tables, from the description that the database itself gives. */
async function tableNames(): Promise<string[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, ""), key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) throw new Error("The database is not configured.");
  const res = await fetch(`${url}/rest/v1/`, { headers: { apikey: key, authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`The list of tables could not be read (${res.status}).`);
  const spec = (await res.json()) as { definitions?: Record<string, unknown> };
  return Object.keys(spec.definitions ?? {}).filter((t) => !SKIP.test(t)).sort();
}

/** Once a week a full copy of the database goes into the founder's Google Drive, folder "LIT Records / Backups". */
export async function backupDatabase(): Promise<string> {
  const names = await tableNames(), lines: string[] = [], failed: string[] = [];
  let rows = 0;
  for (const table of names) {
    const all: unknown[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabaseAdmin.from(table).select("*").range(from, from + PAGE - 1);
      if (error) { failed.push(table); break; }
      all.push(...(data ?? []));
      if (!data || data.length < PAGE) break;
    }
    rows += all.length;
    lines.push(JSON.stringify({ table, rows: all }));
  }
  if (failed.length > names.length / 10) throw new Error(`Too many tables could not be read: ${failed.slice(0, 6).join(", ")}`);
  const file = gzipSync(Buffer.from(lines.join("\n"), "utf8"));
  if (!(await saveBackup(`LIT-database-${indiaToday()}.json.gz`, file))) throw new Error("The copy of the database could not be saved in Google Drive. Please connect Google again in Admin, Integrations.");
  return `${names.length - failed.length} tables, ${rows} rows, ${(file.length / 1_048_576).toFixed(1)} MB${failed.length ? `; not read: ${failed.join(", ")}` : ""}`;
}
