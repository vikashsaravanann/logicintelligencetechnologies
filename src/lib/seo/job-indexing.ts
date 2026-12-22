import "server-only";
import { google } from "googleapis";
import { connectedClient, getConnection } from "@/lib/google/account";
import { isJobPostingPage } from "@/lib/google/meet-pure";

/**
 * Ask Google to (re)index LIT job pages through the Indexing API. Google allows
 * this API only for pages with JobPosting markup, so each page is fetched and
 * checked first; anything else is skipped. Returns how many were sent.
 */
export async function requestJobIndexing(candidates: ReadonlyArray<string>, max = 40): Promise<{ sent: number; skipped: number }> {
  const conn = await getConnection().catch(() => null);
  if (!conn || !conn.scopes.includes("indexing")) return { sent: 0, skipped: candidates.length };
  const auth = await connectedClient();
  if (!auth) return { sent: 0, skipped: candidates.length };
  const indexing = google.indexing({ version: "v3", auth });
  let sent = 0;
  let skipped = 0;
  for (const url of candidates.slice(0, max)) {
    try {
      const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
      const html = res.ok ? await res.text() : "";
      if (!isJobPostingPage(url, html)) {
        skipped++;
        continue;
      }
      await indexing.urlNotifications.publish({ requestBody: { url, type: "URL_UPDATED" } });
      sent++;
    } catch {
      skipped++;
    }
  }
  return { sent, skipped };
}
