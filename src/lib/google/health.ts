import "server-only";
import { google } from "googleapis";
import { connectedClient, getConnection } from "./account";

export type GoogleServiceState = "OK" | "MISSING_PERMISSION" | "FAILED" | "NOT_CONNECTED";
export type GoogleHealth = {
  connected: boolean;
  updatedAt: string | null;
  searchConsole: { state: GoogleServiceState; sites?: number; detail?: string };
  calendarMeet: { state: GoogleServiceState; detail?: string };
  drive: { state: GoogleServiceState; detail?: string };
};

const short = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 160);

/**
 * Read-only check that the connected Google account still works for each
 * service LIT uses. Lists only; never creates, edits or sends anything.
 */
export async function getGoogleHealth(): Promise<GoogleHealth> {
  const conn = await getConnection().catch(() => null);
  const auth = conn ? await connectedClient().catch(() => null) : null;
  const none = { state: "NOT_CONNECTED" as const };
  if (!conn || !auth) return { connected: false, updatedAt: conn?.updatedAt ?? null, searchConsole: none, calendarMeet: none, drive: none };

  const has = (s: string) => conn.scopes.includes(s);
  const missing = { state: "MISSING_PERMISSION" as const };

  const [searchConsole, calendarMeet, drive] = await Promise.all([
    has("webmasters")
      ? google.searchconsole({ version: "v1", auth }).sites.list()
          .then((r) => ({ state: "OK" as const, sites: r.data.siteEntry?.length ?? 0 }))
          .catch((e) => ({ state: "FAILED" as const, detail: short(e) }))
      : Promise.resolve(missing),
    has("calendar.events")
      ? google.calendar({ version: "v3", auth }).events.list({ calendarId: "primary", maxResults: 1, timeMin: new Date().toISOString() })
          .then(() => ({ state: "OK" as const }))
          .catch((e) => ({ state: "FAILED" as const, detail: short(e) }))
      : Promise.resolve(missing),
    has("drive.file")
      ? google.drive({ version: "v3", auth }).files.list({ pageSize: 1, fields: "files(id)", spaces: "drive" })
          .then(() => ({ state: "OK" as const }))
          .catch((e) => ({ state: "FAILED" as const, detail: short(e) }))
      : Promise.resolve(missing),
  ]);
  return { connected: true, updatedAt: conn.updatedAt, searchConsole, calendarMeet, drive };
}
