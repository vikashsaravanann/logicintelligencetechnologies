import "server-only";

/** Until Meta approves instagram_manage_messages, Instagram delivers Logic's replies only to people with a role on the app. */
export type InstagramReview = Readonly<{ state: "approved" | "pending" | "unknown"; text: string }>;

const NEEDED = "instagram_manage_messages";

/** What the permission list of the Meta app says. */
export function reviewFromPermissions(list: ReadonlyArray<{ permission?: string; status?: string }>): InstagramReview {
  const live = list.some((p) => p.permission === NEEDED && p.status === "live");
  return live
    ? { state: "approved", text: "Connected · App Review approved · AI replying" }
    : { state: "pending", text: "Connected · App Review pending: only app testers get replies" };
}

export async function getInstagramReview(env: Readonly<Record<string, string | undefined>> = process.env, fetcher: typeof fetch = fetch): Promise<InstagramReview> {
  const unknown: InstagramReview = { state: "unknown", text: "Connected · App Review status not available" };
  const token = env.INSTAGRAM_ACCESS_TOKEN?.trim();
  const secret = env.META_APP_SECRET?.trim();
  if (!token || !secret) return unknown;
  const read = async (path: string, auth: string) => {
    const res = await fetcher(`https://graph.facebook.com/v23.0/${path}`, { headers: { Authorization: `Bearer ${auth}` }, signal: AbortSignal.timeout(6_000), next: { revalidate: 3600 } } as RequestInit);
    return (await res.json().catch(() => ({}))) as { data?: unknown };
  };
  try {
    const appId = env.META_APP_ID?.trim() || String(((await read(`debug_token?input_token=${encodeURIComponent(token)}`, token)).data as { app_id?: string } | undefined)?.app_id ?? "");
    if (!/^\d{5,25}$/.test(appId)) return unknown;
    const list = (await read(`${appId}/permissions`, `${appId}|${secret}`)).data;
    return Array.isArray(list) ? reviewFromPermissions(list) : unknown;
  } catch {
    return unknown;
  }
}
