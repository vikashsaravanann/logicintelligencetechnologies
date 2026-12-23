import "server-only";

export type InstagramState = "OK" | "TOKEN_INVALID" | "FAILED" | "NOT_CONNECTED";
export type InstagramHealth = { state: InstagramState; username?: string; detail?: string };

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

/**
 * Read-only check that the Instagram Direct token still works: reads the
 * business account's id and username (instagram_basic). Sends nothing.
 * An expired token (Graph error 190) would otherwise silently stop DM replies.
 */
export async function getInstagramHealth(
  cfg: { token?: string; accountId?: string } = { token: process.env.INSTAGRAM_ACCESS_TOKEN, accountId: process.env.INSTAGRAM_ACCOUNT_ID },
  fetcher: Fetcher = fetch,
): Promise<InstagramHealth> {
  const token = cfg.token?.trim();
  const accountId = cfg.accountId?.trim();
  if (!token || !accountId || !/^\d{5,25}$/.test(accountId)) return { state: "NOT_CONNECTED" };
  try {
    const res = await fetcher(`https://graph.facebook.com/v23.0/${accountId}?fields=id,username`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => ({}))) as { username?: string; error?: { code?: number; message?: string } };
    if (res.ok && !body.error) return { state: "OK", username: body.username };
    if (body.error?.code === 190) return { state: "TOKEN_INVALID", detail: "Instagram token expired or revoked" };
    return { state: "FAILED", detail: `HTTP ${res.status}${body.error?.code ? ` · code ${body.error.code}` : ""}` };
  } catch (e) {
    return { state: "FAILED", detail: (e instanceof Error ? e.message : String(e)).slice(0, 120) };
  }
}
