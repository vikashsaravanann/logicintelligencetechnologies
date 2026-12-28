import "server-only";
import { DOCUMENTS_BUCKET } from "@/lib/documents/storage";
import { PROJECT_FILES } from "@/lib/projects/files";
import { recordFailure } from "@/lib/ops/failure";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { binError, mayDelete, mustStay, resumeOf, type BinCheck, type BinKind } from "./bin-rules";

/** A sentence that the founder may read. Everything else is a technical failure. */
export class BinRefused extends Error {}
export interface BinEntry { id: string; kind: BinKind; ref: string; title: string; deleted_by: string; deleted_at: string; expires_at: string }

// The generated types do not know the new table and functions yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;
const LIST = "id, kind, ref, title, deleted_by, deleted_at, expires_at";

async function call<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(name, args);
  if (!error) return data as T;
  const said = binError(error);
  if (said) throw new BinRefused(said);
  throw new Error(`${name}: ${error.message}`);
}

/** Reads only: what is it, and must it be kept? Without a clear answer nothing is deleted. */
export async function binCheck(kind: BinKind, id: string): Promise<BinCheck> {
  const check = await call<BinCheck | null>("bin_check", { p_kind: kind, p_id: id });
  if (!check || typeof check.test !== "boolean" || !("keep" in check)) throw new Error("bin_check gave no clear answer");
  return check;
}

/** Into the bin for 30 days. A test goes away completely, with its invoices. The database checks everything once more. */
export async function binDelete(kind: BinKind, id: string, by: string, test: boolean): Promise<{ bin: string | null; ref: string; title: string; filesLeft: number }> {
  const check = await binCheck(kind, id), allowed = mayDelete(check, test);
  if (!allowed.ok) throw new BinRefused(allowed.error);
  if (!test) return { bin: await call<string>("bin_put", { p_kind: kind, p_id: id, p_by: by }), ref: check.ref, title: check.title, filesLeft: 0 };
  const gone = await call<{ files: string[]; projects: string[] }>("bin_erase_test", { p_kind: kind, p_id: id });
  let filesLeft = gone.files.length ? await removeFiles(DOCUMENTS_BUCKET, gone.files) : 0;
  for (const project of gone.projects) filesLeft += await removeProjectFiles(project);
  return { bin: null, ref: check.ref, title: check.title, filesLeft };
}

/** Removes exactly these files and returns how many are still there. Only the number is written down: a name can carry the words of a client. */
async function removeFiles(bucket: string, paths: ReadonlyArray<string>): Promise<number> {
  let left = 0;
  for (let i = 0; i < paths.length; i += 100) {
    const part = paths.slice(i, i + 100), { data, error } = await supabaseAdmin.storage.from(bucket).remove(part);
    left += error ? part.length : Math.max(0, part.length - (data?.length ?? 0));
  }
  if (left) await recordFailure(`bin: files in ${bucket}`, new Error(`${left} of ${paths.length} files could not be removed`));
  return left;
}

const LIST_PAGE = 1000;
/** The texts, pictures and documents of a project lie in a folder with its id. First the whole list, then exactly these. Not readable counts as one that is left. */
async function removeProjectFiles(projectId: string): Promise<number> {
  const names: string[] = [];
  for (let offset = 0; ; offset += LIST_PAGE) {
    const { data, error } = await supabaseAdmin.storage.from(PROJECT_FILES).list(projectId, { limit: LIST_PAGE, offset, sortBy: { column: "name", order: "asc" } });
    if (error || !data) {
      await recordFailure(`bin: files in ${PROJECT_FILES}`, new Error("The list of files could not be read, so none was removed"));
      return 1;
    }
    names.push(...data.map((f) => `${projectId}/${f.name}`));
    if (data.length < LIST_PAGE) break;
  }
  return names.length ? removeFiles(PROJECT_FILES, names) : 0;
}

export const binCancel = (kind: BinKind, id: string) => call<{ ref: string; title: string; money: boolean }>("bin_cancel", { p_kind: kind, p_id: id });
export const binRestore = (bin: string) => call<string>("bin_restore", { p_id: bin });

export async function binList(): Promise<BinEntry[]> {
  return ((await must(db.from("admin_bin").select(LIST).order("deleted_at", { ascending: false }).limit(500))) ?? []) as BinEntry[];
}

interface Lying { id: string; kind: string; data: { rows?: Record<string, Array<Record<string, unknown>>> } | null }

/** The files that belong to an entry go first. If one stays, the entry stays too, and the next night tries again. */
async function filesLeftOf(row: Lying): Promise<number> {
  let left = 0;
  if (row.kind === "project") for (const p of row.data?.rows?.client_engagements ?? []) left += await removeProjectFiles(String(p.id));
  if (row.kind === "enquiry") {
    const resumes = (row.data?.rows?.contact_leads ?? []).map((l) => resumeOf(l.message)).filter((p): p is string => !!p);
    if (resumes.length) {
      // A résumé that is gone already gives no error, and nothing is left then.
      const { error } = await supabaseAdmin.storage.from("careers-resumes").remove(resumes);
      if (error) { left += resumes.length; await recordFailure("bin: files in careers-resumes", new Error(`${resumes.length} files could not be removed`)); }
    }
  }
  return left;
}

/** Removes exactly these entries with their files. `before`: only if they are still too old. */
async function removeForEver(rows: ReadonlyArray<Lying>, before?: string): Promise<{ removed: number; waiting: number }> {
  const clean: string[] = [];
  for (const r of rows) if (!(await filesLeftOf(r))) clean.push(r.id);
  const waiting = rows.length - clean.length;
  if (!clean.length) return { removed: 0, waiting };
  let query = db.from("admin_bin").delete().in("id", clean);
  if (before) query = query.lt("expires_at", before);
  return { removed: ((await must(query.select("id"))) as unknown[] | null)?.length ?? 0, waiting };
}

export async function binForEver(bin: string): Promise<{ kind: string; ref: string }> {
  const row = await must(db.from("admin_bin").select("id, kind, ref, data").eq("id", bin).maybeSingle());
  if (!row) throw new BinRefused("This is not in the bin any more. Please load the page again.");
  if (mustStay(row.data?.rows)) throw new BinRefused("This is paid or signed and must be kept by law. Please restore it.");
  const done = await removeForEver([row]);
  if (done.waiting) throw new BinRefused("Its files could not be removed just now, so it stays in the bin. Please try again later.");
  if (!done.removed) throw new BinRefused("This is not in the bin any more. Please load the page again.");
  return { kind: row.kind, ref: row.ref };
}

const PAGE = 100;
/**
 * The nightly job, as the Data Retention page promises: what lies in the bin for more than 30 days goes for ever. It looks
 * first, then deletes with the same condition. Paid and signed things stay. Only the numbers are written down.
 */
export async function emptyOldBin(now = new Date()): Promise<string> {
  const before = now.toISOString(), go: Lying[] = [];
  let old = 0;
  for (let from = 0; ; from += PAGE) {
    const page = ((await must(db.from("admin_bin").select("id, kind, data").lt("expires_at", before).order("id").range(from, from + PAGE - 1))) ?? []) as Lying[];
    old += page.length;
    go.push(...page.filter((r) => !mustStay(r.data?.rows)));
    if (page.length < PAGE) break;
  }
  let removed = 0, waiting = 0;
  for (let i = 0; i < go.length; i += PAGE) {
    const done = await removeForEver(go.slice(i, i + PAGE), before);
    removed += done.removed;
    waiting += done.waiting;
  }
  const kept = old - go.length;
  if (kept) await recordFailure("bin: paid or signed", new Error(`${kept} paid or signed entries lie in the bin. Please restore them in Admin › Bin.`));
  return `${old} older than 30 days, ${removed} removed, ${kept} kept${waiting ? `, ${waiting} wait because of their files` : ""}`;
}
