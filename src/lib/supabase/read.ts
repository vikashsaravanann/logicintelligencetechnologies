/**
 * Database reads and writes that cannot hide a failure. Supabase answers a failed call with empty data and an error next to
 * it. Whoever looks at the data only sees "there is nothing": a paid order then looks unknown and a project looks missing.
 */
type Answer = { data: unknown; error: { message: string } | null };
// Calls to tables that the generated types do not know yet are "any" and stay "any".
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DataOf<A> = Answer extends A ? any : A extends { error: null; data: infer D } ? D : never;

export class DatabaseError extends Error {
  constructor(message: string) {
    super(`The database did not answer correctly: ${message}`);
    this.name = "DatabaseError";
  }
}

/** The data of an answer. Throws when the call failed. */
export async function must<A extends Answer>(call: PromiseLike<A>): Promise<DataOf<A>> {
  const { data, error } = await call;
  if (error) throw new DatabaseError(error.message);
  return data as DataOf<A>;
}

/** Supabase returns at most this many rows for one read, whatever limit is asked for. */
const PAGE = 1000;

/** Every row of a list, read page by page. The query needs a fixed order, so that no row is missed between two pages. */
export async function everyRow<Row>(page: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: { message: string } | null }>): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE - 1);
    if (error || !data) throw new DatabaseError(error?.message ?? "no rows");
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}
