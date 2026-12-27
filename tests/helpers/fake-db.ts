/** A small database in memory with the calls that our server code uses. Enough to play a whole story without a network. */
import { randomUUID } from "node:crypto";

type Row = Record<string, unknown>;
export type Tables = Record<string, Row[]>;
/** Returns the name of a broken rule, for example a second open order for the same business. */
export type Rule = (table: string, row: Row, rows: Row[]) => string | null;

const copy = <T>(v: T): T => (v === undefined ? v : (structuredClone(v) as T));
export function fakeDb(tables: Tables, defaults: Record<string, () => Row> = {}, rule: Rule = () => null) {
  const from = (table: string) => {
    const rows = (tables[table] ??= []), tests: Array<(r: Row) => boolean> = [];
    let action: "select" | "insert" | "update" | "delete" = "select", change: Row | Row[] = {}, one: "" | "maybe" | "must" = "", max = Infinity, sort: { key: string; up: boolean } | null = null;
    const run = () => {
      if (action === "insert") {
        const made: Row[] = [];
        for (const x of Array.isArray(change) ? change : [change]) {
          const row = { id: randomUUID(), created_at: new Date().toISOString(), ...defaults[table]?.(), ...copy(x) };
          const broken = rule(table, row, rows);
          if (broken) return { data: null, error: { code: "23505", message: broken } };
          rows.push(row); made.push(row);
        }
        return { data: one ? copy(made[0]) : copy(made), error: null };
      }
      let hit = rows.filter((r) => tests.every((t) => t(r)));
      if (action === "update") for (const r of hit) Object.assign(r, copy(change));
      if (action === "delete") tables[table] = rows.filter((r) => !hit.includes(r));
      if (sort) hit = [...hit].sort((a, b) => String(a[sort!.key]).localeCompare(String(b[sort!.key])) * (sort!.up ? 1 : -1));
      hit = hit.slice(0, max);
      if (one === "must" && hit.length !== 1) return { data: null, error: { code: "PGRST116", message: "not one row" } };
      return { data: one ? copy(hit[0]) ?? null : copy(hit), error: null, count: hit.length };
    };
    /** "status", or a value inside a JSON column: "change->>answer". */
    const at = (r: Row, k: string) => { const [column, key] = k.split("->>"); return (key ? (r[column] as Row | null | undefined)?.[key] : r[column]) ?? null; };
    const q = {
      select: () => q, insert: (x: Row | Row[]) => { action = "insert"; change = x; return q; }, update: (x: Row) => { action = "update"; change = x; return q; }, delete: () => { action = "delete"; return q; },
      eq: (k: string, v: unknown) => { tests.push((r) => at(r, k) === v); return q; }, neq: (k: string, v: unknown) => { tests.push((r) => at(r, k) !== v); return q; },
      in: (k: string, v: unknown[]) => { tests.push((r) => v.includes(at(r, k))); return q; }, is: (k: string, v: unknown) => { tests.push((r) => at(r, k) === v); return q; },
      not: (k: string, op: string, v: unknown) => { const list = String(v).replace(/[()]/g, "").split(","); tests.push((r) => (op === "is" ? at(r, k) !== null : !list.includes(String(at(r, k))))); return q; },
      lte: (k: string, v: string) => { tests.push((r) => at(r, k) !== null && String(r[k]) <= v); return q; }, gte: (k: string, v: string) => { tests.push((r) => at(r, k) !== null && String(r[k]) >= v); return q; },
      ilike: () => q, contains: () => q, range: () => q,
      order: (key: string, o?: { ascending?: boolean }) => { sort = { key, up: o?.ascending !== false }; return q; }, limit: (n: number) => { max = n; return q; },
      maybeSingle: () => { one = "maybe"; return q; }, single: () => { one = "must"; return q; },
      then: (ok: (v: unknown) => unknown, no?: (e: unknown) => unknown) => Promise.resolve().then(run).then(ok, no),
    };
    return q;
  };
  return { from, storage: { from: () => ({ download: async () => ({ data: null }), upload: async () => ({ error: null }), getPublicUrl: () => ({ data: { publicUrl: "https://example.test/x.jpg" } }) }) }, auth: { admin: { listUsers: async () => ({ data: { users: [] } }) } } };
}
