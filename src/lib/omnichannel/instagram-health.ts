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

/** Starter questions shown before someone's first Instagram DM (Meta allows up to 4). */
export const ICE_BREAKERS: ReadonlyArray<{ question: string; payload: string }> = [
  { question: "What services do you offer?", payload: "SERVICES" },
  { question: "How much does a website cost?", payload: "PRICE_WEBSITE" },
  { question: "How do I book a ₹49 consultation?", payload: "BOOK_CONSULTATION" },
  { question: "Can I talk to a person?", payload: "HUMAN" },
];

export type IceBreakerResult = { state: "OK" | "UPDATED" | "FAILED" | "NOT_CONNECTED"; detail?: string };

const sameQuestions = (live: unknown): boolean => {
  const set = (live as { data?: Array<{ ice_breakers?: Array<{ call_to_actions?: Array<{ question?: string; payload?: string }> }> }> })?.data?.[0]?.ice_breakers?.[0]?.call_to_actions ?? [];
  return set.length === ICE_BREAKERS.length && set.every((q, i) => q.question === ICE_BREAKERS[i].question && q.payload === ICE_BREAKERS[i].payload);
};

/**
 * Keep LIT's Instagram ice breakers set. Reads first and writes only when the
 * live set differs, so running it daily is safe and repeatable.
 */
export async function ensureIceBreakers(
  cfg: { token?: string; accountId?: string } = { token: process.env.INSTAGRAM_ACCESS_TOKEN, accountId: process.env.INSTAGRAM_ACCOUNT_ID },
  fetcher: Fetcher = fetch,
): Promise<IceBreakerResult> {
  const token = cfg.token?.trim();
  const accountId = cfg.accountId?.trim();
  if (!token || !accountId || !/^\d{5,25}$/.test(accountId)) return { state: "NOT_CONNECTED" };
  const url = `https://graph.facebook.com/v23.0/${accountId}/messenger_profile`;
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  try {
    const res = await fetcher(`${url}?fields=ice_breakers&platform=instagram`, { headers, signal: AbortSignal.timeout(10_000) });
    const live = await res.json().catch(() => ({}));
    if (res.ok && sameQuestions(live)) return { state: "OK" };
    const put = await fetcher(url, {
      method: "POST",
      headers,
      body: JSON.stringify({ platform: "instagram", ice_breakers: [{ call_to_actions: ICE_BREAKERS, locale: "default" }] }),
      signal: AbortSignal.timeout(10_000),
    });
    const out = (await put.json().catch(() => ({}))) as { error?: { code?: number; message?: string } };
    if (put.ok && !out.error) return { state: "UPDATED" };
    return { state: "FAILED", detail: `HTTP ${put.status}${out.error?.code ? ` · code ${out.error.code}` : ""}` };
  } catch (e) {
    return { state: "FAILED", detail: (e instanceof Error ? e.message : String(e)).slice(0, 120) };
  }
}
