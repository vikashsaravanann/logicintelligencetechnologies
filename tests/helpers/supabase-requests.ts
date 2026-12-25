/**
 * Records the requests to the database during `run` and answers them with `rows`, so that a test can look at the filters
 * that are really sent. Nothing leaves the computer.
 */
export async function recordRequests<T>(rows: Record<string, unknown>[], run: () => Promise<T>): Promise<{ result: T; urls: URL[] }> {
  const real = globalThis.fetch;
  const urls: URL[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    urls.push(new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url));
    return new Response(JSON.stringify(rows), { status: 200, headers: { "content-type": "application/json", "content-range": `0-${Math.max(rows.length - 1, 0)}/${rows.length}` } });
  }) as typeof fetch;
  try {
    return { result: await run(), urls };
  } finally {
    globalThis.fetch = real;
  }
}
